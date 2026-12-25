"""Finished work that a client checks through a link."""
import pytest
from fastapi.testclient import TestClient

from app.main import app

c = TestClient(app)
WORK = {"delivery": {"items": ["Home page", "Contact form"]}, "project": "Shop", "from": "Ali", "lang": "en"}


def link(payload=WORK):
    return c.post("/approvals", json=payload).json()


def say(token, status, parts=(), note="", name="Ramesh"):
    return c.post(f"/approvals/{token}/answer", json={"status": status, "name": name, "note": note, "parts": list(parts)})


def test_everything_accepted():
    t = link()["token"]
    r = say(t, "yes").json()
    assert (r["status"], r["name"], r["parts"]) == ("yes", "Ramesh", None)
    assert say(t, "change", ["fix:0", "fix:1"], "too late").json()["status"] == "yes"  # the first answer counts


def test_a_part_and_nothing_keep_every_answer():
    assert say(link()["token"], "partial", ["ok:0", "none:1"], "No form").json()["parts"] == ["none:1", "ok:0"]
    r = say(link()["token"], "change", ["fix:0", "none:1"], "Wrong colours").json()
    assert (r["status"], r["note"], r["parts"]) == ("change", "Wrong colours", ["fix:0", "none:1"])


@pytest.mark.parametrize("status,parts,note", [
    ("partial", [], "x y z"), ("partial", ["ok:0"], "one is missing"), ("partial", ["ok:0", "ok:1"], "all are fine"), ("partial", ["fix:0", "none:1"], "none is fine"),
    ("change", ["ok:0", "fix:1"], "one is fine"), ("partial", ["ok:0", "fix:0"], "same item twice"), ("partial", ["ok:0", "fix:2"], "no such item"), ("partial", ["ok:0", "bad:1"], "no such answer"),
    ("partial", ["ok:0", "fix:1"], ""), ("change", [], "nothing chosen"), ("no", [], "not a change offer"), ("partial", ["ok:0", "fix:1", "none:1"], "two answers"),
])
def test_answers_that_do_not_fit_are_refused(status, parts, note):
    t = link()["token"]
    assert say(t, status, parts, note).status_code == 400
    assert c.get("/approvals/" + t).json()["status"] == "pending"


def test_an_agreement_does_not_take_answers_about_finished_work():
    t = link({"project": "Shop", "confirmed": ["Home page"]})["token"]
    assert say(t, "partial", ["ok:0"], "hm").status_code == 400
    assert say(t, "change", ["ok:0"], "another page").json()["parts"] is None


def test_a_cancelled_link_shows_nothing_and_takes_no_answer():
    a = link()
    c.post(f"/approvals/{a['token']}/withdraw", json={"key": a["key"]})
    assert say(a["token"], "yes").json() == {"payload": None, "status": "withdrawn", "name": None, "note": None, "parts": None, "answered_at": None}


@pytest.mark.parametrize("bad", [{"delivery": None}, {"delivery": {"items": "x"}}, {"delivery": []}, {"delivery": {}}])
def test_a_broken_page_does_not_break_the_server(bad):
    assert say(link(bad)["token"], "partial", ["ok:0"], "note").status_code == 400
