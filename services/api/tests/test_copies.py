from fastapi.testclient import TestClient

from app import db, storage
from app.main import app
from test_accounts import join

c = TestClient(app)


def put(h, n, pid="p1", base=None, **more):
    return c.put(f"/projects/{pid}", json={"id": pid, "name": f"v{n}", "updated": n}, headers={**h, **({"X-Base": str(base)} if base is not None else {}), **more})


def older(seconds=3700):
    with storage.connect() as con:
        con.execute("update copies set at = at - ?", (seconds,))


def test_a_deleted_project_stays_deleted():
    h = join()
    put(h, 1)
    c.delete("/projects/p1", headers=h)
    assert put(h, 1, base=1).status_code == 410 and put(h, 2, base=0).status_code == 410 and put(h, 2).status_code == 410
    assert c.get("/projects", headers=h).json() == [] and c.get("/gone", headers=h).json() == ["p1"]


def test_a_deleted_project_can_be_restored():
    h = join()
    put(h, 1)
    c.delete("/projects/p1", headers=h)
    k = c.get("/copies", headers=h).json()
    assert len(k) == 1 and k[0]["deleted"] and k[0]["name"] == "v1"
    assert c.get("/copies/" + k[0]["id"], headers=h).json()["name"] == "v1"
    assert put(h, 3, base=0, **{"X-Restore": "1"}).status_code == 200
    assert c.get("/gone", headers=h).json() == [] and put(h, 4, base=3).status_code == 200


def test_copies_are_made_by_themselves_once_an_hour_and_the_last_ten_stay():
    h = join()
    put(h, 1); put(h, 2, base=1); put(h, 3, base=2)
    assert [k["name"] for k in c.get("/copies", headers=h).json()] == ["v1"]
    for n in range(4, 20):
        older()
        put(h, n, base=n - 1)
    names = [k["name"] for k in c.get("/copies", headers=h).json()]
    assert len(names) == db.COPIES and names[0] == "v18"


def test_saving_the_same_thing_or_losing_a_race_makes_no_copy():
    h = join()
    put(h, 1); put(h, 1, base=1)
    assert put(h, 5, base=0).status_code == 409
    assert c.get("/copies", headers=h).json() == []


def test_copies_belong_to_one_account():
    a, b = join(), join("sara@example.com")
    put(a, 1)
    c.delete("/projects/p1", headers=a)
    k = c.get("/copies", headers=a).json()[0]["id"]
    assert c.get("/copies", headers=b).json() == [] and c.get("/copies/" + k, headers=b).status_code == 404 and c.get("/copies").status_code == 401
    assert put(b, 1).status_code == 200  # the same id in another account is another project


def test_deleted_projects_go_for_good_after_a_month():
    h = join()
    put(h, 1)
    c.delete("/projects/p1", headers=h)
    older(db.KEEP_DELETED + 10)
    assert c.get("/copies", headers=h).json() == [] and c.get("/gone", headers=h).json() == ["p1"]


def test_every_copy_of_a_deleted_project_goes_also_when_nobody_opens_backups():
    h = join()
    put(h, 1); put(h, 2, base=1)  # one automatic copy
    put(h, 1, "p2"); put(h, 2, "p2", base=1)
    c.delete("/projects/p1", headers=h)
    kept = c.get("/copies", headers=h).json()
    assert len(kept) == 3
    with storage.connect() as con:
        con.execute("update gone set at = at - ?", (db.KEEP_DELETED + 10,))
    join("sara@example.com")  # any sign-in, in any account
    with storage.connect() as con:
        assert [r["project"] for r in con.execute("select project from copies").fetchall()] == ["p2"]
    old = next(k["id"] for k in kept if k["project"] == "p1")
    assert c.get("/copies/" + old, headers=h).status_code == 404
