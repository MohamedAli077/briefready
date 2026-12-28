"""Cancelling and answering at the same moment. The server's word is the only one that counts."""
import threading

import pytest
from fastapi.testclient import TestClient

from app.main import app

c = TestClient(app)


def link(group="", **payload):
    r = c.post("/approvals", json={"project": "Shop", **payload}, headers={"X-Group": group} if group else {})
    assert r.status_code == 200
    return r.json()


def say(token, status="yes", name="Ramesh", **more):
    return c.post(f"/approvals/{token}/answer", json={"status": status, "name": name, **more}).json()


def stop(kind, a, key=None):
    return c.post(f"/{kind}/{a['token']}/withdraw", json={"key": key or a["key"]}).json()


def test_cancelling_says_what_the_link_is_now():
    a = link()
    assert stop("approvals", a) == {"ok": True, "status": "withdrawn"}
    assert stop("approvals", a) == {"ok": True, "status": "withdrawn"}  # asking again after a lost answer is safe
    b = link()
    say(b["token"])
    assert stop("approvals", b) == {"ok": False, "status": "yes"}
    assert c.get("/approvals/" + b["token"]).json()["status"] == "yes"
    assert stop("approvals", {"token": "0" * 32, "key": "x"}) == {"ok": False, "status": "gone"}
    assert stop("approvals", link(), "guess") == {"ok": False, "status": "refused"}


def test_cancelling_questions_says_the_same():
    q = c.post("/asks", json={"questions": [{"id": "Q1", "text": "Which pages?"}]}).json()
    assert stop("asks", q, "guess")["status"] == "refused"
    assert stop("asks", q) == {"ok": True, "status": "withdrawn"} == stop("asks", q)
    d = c.post("/asks", json={"questions": [{"id": "Q1", "text": "Which pages?"}]}).json()
    c.post(f"/asks/{d['token']}/answer", json={"name": "Ramesh", "answers": [{"id": "Q1", "text": "Home"}]})
    assert stop("asks", d) == {"ok": False, "status": "done"}
    assert stop("asks", {"token": "0" * 32, "key": "x"})["status"] == "gone"


def test_two_offers_for_one_version_get_one_yes():
    a, b, other = link("p1.v1"), link("p1.v1"), link("p2.v1")
    assert say(a["token"])["status"] == "yes"
    late = say(b["token"])
    assert late["status"] == "withdrawn" and late["payload"] is None and late["name"] is None
    assert say(other["token"])["status"] == "yes"  # another project is not touched
    assert say(link("p1.v2")["token"])["status"] == "yes"  # nor is the next version


def test_only_a_yes_closes_the_others():
    a, b = link("p1.v1", change={"cost": "₹1"}), link("p1.v1")
    assert say(a["token"], "no")["status"] == "no"
    assert say(b["token"])["status"] == "yes"


def test_links_without_a_group_do_not_know_each_other():
    a, b = link(), link()
    assert say(a["token"])["status"] == say(b["token"])["status"] == "yes"


@pytest.mark.parametrize("round_", range(8))
def test_many_answers_at_once_leave_one_yes(round_):
    links = [link(f"p{round_}.v1") for _ in range(4)]
    go, seen, wrong = threading.Barrier(12), [], []

    def tap(token, n):
        go.wait()
        try:
            seen.append((token, say(token, name=f"Tap {n}")["status"]))
        except Exception as e:  # noqa: BLE001
            wrong.append(repr(e))

    ts = [threading.Thread(target=tap, args=(links[n % 4]["token"], n)) for n in range(12)]
    [t.start() for t in ts]
    [t.join() for t in ts]
    assert not wrong
    final = [c.get("/approvals/" + x["token"]).json()["status"] for x in links]
    assert final.count("yes") == 1 and set(final) == {"yes", "withdrawn"}
    winner = links[final.index("yes")]["token"]
    assert {s for t, s in seen if t == winner} == {"yes"} and {s for t, s in seen if t != winner} <= {"withdrawn"}


@pytest.mark.parametrize("round_", range(8))
def test_a_cancel_and_a_yes_at_once_agree(round_):
    a, go, out = link(), threading.Barrier(2), {}

    def run(name, f):
        go.wait()
        out[name] = f()["status"]

    ts = [threading.Thread(target=run, args=("yes", lambda: say(a["token"]))), threading.Thread(target=run, args=("stop", lambda: stop("approvals", a)))]
    [t.start() for t in ts]
    [t.join() for t in ts]
    assert out["yes"] == out["stop"] == c.get("/approvals/" + a["token"]).json()["status"]


def test_a_part_must_be_in_the_agreement():
    body = {"confirmed": ["Five pages", "Dashboard"], "costs": [{"what": "Hosting"}], "from": "Asha"}
    for bad in ("confirmed:2", "confirmed:-1", "confirmed:x", "confirmed:", "from:0", "pays:0", "confirmed:²", "nothing", "price", "date"):
        assert c.post(f"/approvals/{link(**body)['token']}/answer", json={"status": "partial", "name": "Ramesh", "parts": [bad]}).status_code == 400, bad
    a = link(**body, price="₹20,000")
    r = say(a["token"], "partial", parts=["confirmed:0", "costs:0", "price"], note="Dashboard later")
    assert r["status"] == "partial" and r["parts"] == ["confirmed:0", "costs:0", "price"]
    assert say(a["token"])["status"] == "partial"  # a part never becomes a yes later


def test_an_approved_agreement_stays_readable_after_the_other_links_are_cleaned_up(monkeypatch):
    from app import db
    yes, part, open_, no = link(), link(), link(), link()
    say(yes["token"]); say(no["token"], "no")
    with db.connect() as con:
        con.execute("update approvals set status = 'partial' where token = ?", (part["token"],))
    now = db.time.time()
    monkeypatch.setattr(db.time, "time", lambda: now + 61 * 86400)
    link()  # making a new link cleans up the old ones
    assert [c.get(f"/approvals/{x['token']}").status_code for x in (yes, part, open_, no)] == [200, 200, 404, 404]
    assert c.get(f"/approvals/{yes['token']}").json()["status"] == "yes"
    monkeypatch.setattr(db.time, "time", lambda: now + 731 * 86400)
    link()  # nothing is kept for ever
    assert [c.get(f"/approvals/{x['token']}").status_code for x in (yes, part)] == [404, 404]
