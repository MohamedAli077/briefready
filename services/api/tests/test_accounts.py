from conftest import PG
from fastapi.testclient import TestClient

from app import db, storage
from app.main import app

c = TestClient(app)
PW = "a-long-test-password"


def join(email="ravi@example.com"):
    r = c.post("/auth/signup", json={"email": email, "password": PW})
    assert r.status_code == 200
    return {"Authorization": "Bearer " + r.json()["token"]}


def test_sign_up_in_and_out():
    h = join()
    assert c.get("/auth/me", headers=h).json()["email"] == "ravi@example.com"
    assert c.post("/auth/signup", json={"email": " RAVI@example.com ", "password": PW}).status_code == 409
    assert c.post("/auth/signin", json={"email": "ravi@example.com", "password": "wrong-password"}).status_code == 401
    assert c.post("/auth/signin", json={"email": "nobody@example.com", "password": PW}).status_code == 401
    assert c.post("/auth/signin", json={"email": "Ravi@example.com", "password": PW}).status_code == 200
    c.post("/auth/signout", headers=h)
    assert c.get("/auth/me", headers=h).status_code == 401


def test_bad_sign_up_is_refused():
    assert c.post("/auth/signup", json={"email": "no-at-sign", "password": PW}).status_code == 400
    assert c.post("/auth/signup", json={"email": "a@b.co", "password": "short"}).status_code == 400


def test_password_guessing_is_slowed():
    join()
    codes = [c.post("/auth/signin", json={"email": "ravi@example.com", "password": "guess"}).status_code for _ in range(11)]
    assert codes[0] == 401 and codes[-1] == 429


def test_secrets_are_not_stored(tmp_path):
    h = join()
    link = c.post("/approvals", json={"project": "Shop"}).json()
    if PG:
        with storage.connect() as con:
            raw = repr([dict(r) for t in ("users", "sessions", "approvals") for r in con.execute(f"select * from {t}").fetchall()]).encode()
    else:
        raw = (tmp_path / "test.db").read_bytes()
    for secret in (PW, h["Authorization"].split()[1], link["key"]):
        assert secret.encode() not in raw


def test_expired_session_is_refused():
    h = join()
    with storage.connect() as con:
        con.execute("update sessions set expires = 1")
    assert c.get("/projects", headers=h).status_code == 401


def test_projects_belong_to_one_account():
    a, b = join(), join("sara@example.com")
    assert c.put("/projects/p1", json={"id": "p1", "name": "दुकान", "updated": 5}, headers=a).status_code == 200
    c.put("/projects/p1", json={"id": "p1", "name": "Shop 2", "updated": 9}, headers=a)
    assert [p["name"] for p in c.get("/projects", headers=a).json()] == ["Shop 2"]
    assert c.get("/projects", headers=b).json() == []
    c.delete("/projects/p1", headers=b)
    assert len(c.get("/projects", headers=a).json()) == 1
    c.delete("/projects/p1", headers=a)
    assert c.get("/projects", headers=a).json() == []
    assert c.get("/projects").status_code == 401


def test_client_answers_once():
    d = c.post("/approvals", json={"project": "Shop"}).json()
    t = d["token"]
    assert c.get("/approvals/" + t).json()["status"] == "pending"
    assert c.post(f"/approvals/{t}/answer", json={"status": "yes", "name": " "}).status_code == 400
    assert c.post(f"/approvals/{t}/answer", json={"status": "change", "name": "Ramesh"}).status_code == 400
    assert c.post(f"/approvals/{t}/answer", json={"status": "yes", "name": "Ramesh"}).json()["status"] == "yes"
    again = c.post(f"/approvals/{t}/answer", json={"status": "change", "name": "Other", "note": "no wait"}).json()
    assert again["status"] == "yes" and again["name"] is None and again["answered_at"]  # it does not tell who answered first
    kept = c.get("/approvals/" + t, headers={"X-Link-Key": d["key"]}).json()
    assert kept["status"] == "yes" and kept["name"] == "Ramesh" and kept["note"] is None and kept["answered_at"] == again["answered_at"]


def test_only_the_sender_can_withdraw():
    d = c.post("/approvals", json={"project": "Shop"}).json()
    assert c.post(f"/approvals/{d['token']}/withdraw", json={"key": "guess"}).json()["ok"] is False
    assert c.post(f"/approvals/{d['token']}/withdraw", json={"key": d["key"]}).json()["ok"] is True
    a = c.post(f"/approvals/{d['token']}/answer", json={"status": "yes", "name": "Ramesh"}).json()
    assert a["status"] == "withdrawn" and a["payload"] is None
    assert c.get("/approvals/" + "0" * 32).status_code == 404


def test_password_hash_is_salted():
    assert db.hash_password(PW) != db.hash_password(PW)
