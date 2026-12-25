from fastapi.testclient import TestClient

from app import storage
from app.main import app
from test_accounts import PW, join

c = TestClient(app)
NEW = "another-long-password"


def put(h, pid, **more):
    return c.put("/projects/" + pid, json={"id": pid, "name": pid, "updated": 1, **more}, headers=h)


def test_a_new_password_signs_out_the_other_devices():
    h = join()
    other = {"Authorization": "Bearer " + c.post("/auth/signin", json={"email": "ravi@example.com", "password": PW}).json()["token"]}
    assert c.post("/auth/password", json={"old": "wrong", "password": NEW}, headers=h).status_code == 400
    assert c.post("/auth/password", json={"old": PW, "password": "short"}, headers=h).status_code == 400
    assert c.post("/auth/password", json={"old": PW, "password": NEW}, headers=h).status_code == 200
    assert c.get("/auth/me", headers=h).status_code == 200 and c.get("/auth/me", headers=other).status_code == 401
    assert c.post("/auth/signin", json={"email": "ravi@example.com", "password": PW}).status_code == 401
    assert c.post("/auth/signin", json={"email": "ravi@example.com", "password": NEW}).status_code == 200


def test_deleting_an_account_takes_its_things_and_nothing_else():
    a, b = join(), join("sita@example.com")
    mine, hers = c.post("/approvals", json={"x": 1}).json(), c.post("/approvals", json={"x": 2}).json()
    put(a, "p1", approval=mine, note={"token": hers["token"], "key": "not-the-key"})
    put(a, "p2")
    c.delete("/projects/p2", headers=a)
    put(b, "p1", approval=hers)
    assert c.post("/auth/delete", json={"password": "wrong"}, headers=a).status_code == 400
    assert len(c.get("/projects", headers=a).json()) == 1
    assert c.post("/auth/delete", json={"password": PW}, headers=a).status_code == 200
    assert c.get("/projects", headers=a).status_code == 401
    assert c.post("/auth/signin", json={"email": "ravi@example.com", "password": PW}).status_code == 401
    assert c.get("/approvals/" + mine["token"]).status_code == 404 and c.get("/approvals/" + hers["token"]).status_code == 200
    assert len(c.get("/projects", headers=b).json()) == 1
    with storage.connect() as con:
        for t in ("projects", "copies", "gone", "sessions", "codes"):
            assert con.execute(f"select count(*) as n from {t} where user_id not in (select id from users)").fetchone()["n"] == 0
        assert con.execute("select count(*) as n from users").fetchone()["n"] == 1


def test_a_backup_can_be_deleted_for_ever():
    h, other = join(), join("sita@example.com")
    put(h, "p1")
    put(h, "p1", n=2)
    put(h, "p2")
    put(h, "p2", n=2)
    c.delete("/projects/p2", headers=h)
    ks = c.get("/copies", headers=h).json()
    old, dead = next(k for k in ks if k["project"] == "p1"), next(k for k in ks if k["project"] == "p2")
    assert c.delete("/copies/" + old["id"], headers=other).status_code == 404
    assert c.delete("/copies/" + dead["id"], headers=h).status_code == 200
    assert [k["id"] for k in c.get("/copies", headers=h).json()] == [old["id"]]
    assert c.delete("/copies/" + old["id"], headers=h).status_code == 200
    assert c.get("/copies", headers=h).json() == [] and [p["id"] for p in c.get("/projects", headers=h).json()] == ["p1"]
    assert c.get("/gone", headers=h).json() == ["p2"]
