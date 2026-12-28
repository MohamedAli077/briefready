"""Data must survive restarts, upgrades and two devices saving at once."""
import os
import sqlite3
import threading

import pytest
from conftest import PG
from fastapi.testclient import TestClient

import backup
from app import db, storage
from app.main import app

c = TestClient(app)
file_only = pytest.mark.skipif(bool(PG), reason="about the SQLite file")
PW = "a-long-test-password"


def restart():
    """What a restart does to the app: nothing it remembers in memory is left."""
    storage._ready.clear()
    while storage._idle:
        storage._idle.pop()[1].close()


def join(email="ravi@example.com"):
    return {"Authorization": "Bearer " + c.post("/auth/signup", json={"email": email, "password": PW}).json()["token"]}


def test_everything_survives_a_restart():
    h = join()
    c.put("/projects/p1", json={"id": "p1", "name": "दुकान", "updated": 5}, headers=h)
    a = c.post("/approvals", json={"project": "Shop"}).json()
    c.post(f"/approvals/{a['token']}/answer", json={"status": "yes", "name": "Ramesh"})
    q = c.post("/asks", json={"questions": [{"id": "Q1", "text": "Which pages?"}]}).json()
    c.post(f"/asks/{q['token']}/answer", json={"name": "Ramesh", "answers": [{"id": "Q1", "text": "Home, Shop"}]})
    restart()
    assert [p["name"] for p in c.get("/projects", headers=h).json()] == ["दुकान"]
    assert c.get("/approvals/" + a["token"]).json()["status"] == "yes"
    assert c.get("/asks/" + q["token"], headers={"X-Link-Key": q["key"]}).json()["answers"][0]["text"] == "Home, Shop"
    assert c.post("/auth/signin", json={"email": "ravi@example.com", "password": PW}).status_code == 200


OLD = """
create table users (id text primary key, email text not null unique, pw text not null, created real not null);
create table sessions (token_hash text primary key, user_id text not null references users(id) on delete cascade, expires real not null);
create table projects (user_id text not null references users(id) on delete cascade, id text not null, data text not null, updated real not null, primary key (user_id, id));
create table approvals (token text primary key, key_hash text not null, payload text not null,
  status text not null default 'pending' check (status in ('pending', 'yes', 'change', 'withdrawn')), name text, note text, created real not null, answered real);
create index approvals_created on approvals (created);
insert into users values ('u1', 'old@example.com', 'x:y', 1);
insert into projects values ('u1', 'p1', '{"id":"p1","name":"Old"}', 7);
insert into approvals values ('aaaabbbbccccddddaaaabbbbccccdddd', 'k', '{"v":1,"project":"Old shop"}', 'yes', 'Ramesh', null, 99999999999, 5);
"""


@file_only
def test_a_round_2_database_is_upgraded_and_copied_first(tmp_path):
    con = sqlite3.connect(tmp_path / "test.db")
    con.executescript(OLD)
    con.close()
    old = c.get("/approvals/aaaabbbbccccddddaaaabbbbccccdddd").json()
    assert old["status"] == "yes" and old["name"] is None and db.read_link("aaaabbbbccccddddaaaabbbbccccdddd")["name"] == "Ramesh" and old["payload"]["project"] == "Old shop" and old["parts"] is None
    assert db.list_projects("u1") == ['{"id":"p1","name":"Old"}']
    copies = list(tmp_path.glob("test.db.before-step-*"))
    assert len(copies) == 1
    kept = sqlite3.connect(copies[0])
    assert kept.execute("select name from approvals").fetchone()[0] == "Ramesh"
    kept.close()
    restart()
    assert c.get("/approvals/aaaabbbbccccddddaaaabbbbccccdddd").json()["status"] == "yes"  # the step does not run twice


@file_only
def test_a_failed_upgrade_changes_nothing(tmp_path, monkeypatch):
    con = sqlite3.connect(tmp_path / "test.db")
    con.executescript(OLD)
    con.close()
    monkeypatch.setattr(storage, "STEPS", [storage.FIRST, "drop table approvals; this is not sql"])
    with pytest.raises(sqlite3.Error):
        db.read_link("x")
    con = sqlite3.connect(tmp_path / "test.db")
    assert con.execute("select count(*) from approvals").fetchone()[0] == 1
    con.close()


def test_a_newer_database_is_refused(monkeypatch):
    db.read_link("x")
    restart()
    monkeypatch.setattr(storage, "STEPS", [storage.FIRST])
    r = TestClient(app).get("/approvals/" + "0" * 32)
    assert r.status_code == 503 and "database" in r.json()["detail"]
    restart()


@file_only
def test_temporary_storage_is_never_used_silently(monkeypatch):
    monkeypatch.setattr(storage, "_in_container", lambda: True)
    monkeypatch.setattr(storage, "_own_disk", lambda p: False)
    assert c.get("/health").json()["storage"] == {"kind": "file", "permanent": False}
    storage.check()  # allowed, with a warning in the log
    monkeypatch.setenv("REQUIRE_PERSISTENT", "1")
    with pytest.raises(storage.StorageError, match="DATABASE_URL"):
        storage.check()
    monkeypatch.setattr(storage, "_own_disk", lambda p: True)
    storage.check()


def test_two_devices_cannot_overwrite_each_other():
    h = join()
    put = lambda name, at, base=None: c.put("/projects/p1", json={"id": "p1", "name": name, "updated": at}, headers=h | ({"X-Base": str(base)} if base is not None else {}))  # noqa: E731
    assert put("first", 1_790_000_000_001).status_code == 200
    assert put("phone", 1_790_000_000_002, 1_790_000_000_001).status_code == 200
    late = put("laptop", 1_790_000_000_003, 1_790_000_000_001)
    assert late.status_code == 409 and late.json()["current"]["name"] == "phone"
    assert c.get("/projects", headers=h).json()[0]["name"] == "phone"
    assert put("laptop", 1_790_000_000_003, 1_790_000_000_002).status_code == 200
    assert put("laptop", 1_790_000_000_003, 1_790_000_000_002).status_code == 200  # the same save sent twice is fine


def test_many_saves_at_once_keep_every_project():
    uid = db.sign_up("a@b.co", PW)["user"]["id"]
    errors = []

    def work(n):
        try:
            for i in range(5):
                db.save_project(uid, f"p{n}-{i}", "{}", i)
        except Exception as e:  # noqa: BLE001
            errors.append(e)

    ts = [threading.Thread(target=work, args=(n,)) for n in range(8)]
    [t.start() for t in ts]
    [t.join() for t in ts]
    assert not errors and len(db.list_projects(uid)) == 40


def test_only_one_of_many_answers_counts():
    t = db.create_link('{"v":1}')["token"]
    ts = [threading.Thread(target=db.answer_link, args=(t, "yes" if n % 2 else "change", f"P{n}", "note")) for n in range(8)]
    [x.start() for x in ts]
    [x.join() for x in ts]
    first = db.read_link(t)
    db.answer_link(t, "change", "Late", "note")
    assert db.read_link(t) == first and first["status"] in ("yes", "change")


def test_replacing_a_link():
    old = c.post("/approvals", json={"project": "Shop"}).json()
    new = c.post("/approvals", json={"project": "Shop 2"}, headers={"X-Replaces": old["token"], "X-Link-Key": old["key"]})
    assert new.status_code == 200 and c.get("/approvals/" + old["token"]).json()["status"] == "withdrawn"
    # A stale link cannot be answered any more.
    assert c.post(f"/approvals/{old['token']}/answer", json={"status": "yes", "name": "Ramesh"}).json()["status"] == "withdrawn"
    # Somebody else's key replaces nothing.
    n = new.json()
    c.post("/approvals", json={}, headers={"X-Replaces": n["token"], "X-Link-Key": "guess"})
    assert c.get("/approvals/" + n["token"]).json()["status"] == "pending"
    # The client was faster: their yes is not thrown away.
    c.post(f"/approvals/{n['token']}/answer", json={"status": "yes", "name": "Ramesh"})
    late = c.post("/approvals", json={}, headers={"X-Replaces": n["token"], "X-Link-Key": n["key"]})
    assert late.status_code == 409 and c.get("/approvals/" + n["token"]).json()["status"] == "yes"


def test_declining_and_approving_a_part():
    def link(p):
        return "/approvals/" + c.post("/approvals", json=p).json()["token"]

    a = link({"project": "Shop"})
    assert c.post(a + "/answer", json={"status": "no", "name": "Ramesh"}).status_code == 400  # only a change can be declined
    assert c.post(a + "/answer", json={"status": "partial", "name": "Ramesh"}).status_code == 400
    assert c.post(a + "/answer", json={"status": "partial", "name": "Ramesh", "parts": ["everything"]}).status_code == 400
    r = c.post(a + "/answer", json={"status": "partial", "name": "Ramesh", "parts": ["scope"], "note": "Price later"}).json()
    assert r["status"] == "partial" and r["parts"] == ["scope"] and r["note"] == "Price later"
    b = link({"project": "Shop", "change": {"base": 1}})
    assert c.post(b + "/answer", json={"status": "no", "name": "Ramesh"}).json()["status"] == "no"


def test_backup_and_restore(tmp_path, monkeypatch):
    h = join()
    c.put("/projects/p1", json={"id": "p1", "name": "తెలుగు", "updated": 5}, headers=h)
    a = c.post("/approvals", json={"project": "Shop"}).json()["token"]
    f = tmp_path / "b.json"
    assert backup.save(f) == 4
    if os.name != "nt":  # Windows has no owner-only bits
        assert f.stat().st_mode & 0o077 == 0
    before = f.read_bytes()
    with pytest.raises(SystemExit):
        backup.save(f)  # never over an older backup
    assert f.read_bytes() == before
    with pytest.raises(SystemExit):
        backup.load(f)  # never on top of existing data
    monkeypatch.delenv("DATABASE_URL", raising=False)
    monkeypatch.setenv("DATABASE_PATH", str(tmp_path / "new.db"))
    assert backup.load(f) == 4
    assert c.get("/projects", headers=h).json()[0]["name"] == "తెలుగు"
    assert c.get("/approvals/" + a).json()["status"] == "pending"
