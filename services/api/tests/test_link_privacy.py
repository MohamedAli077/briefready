"""A forwarded approval link shows the agreement and its state. Who answered, and what they wrote, stays between the client and the freelancer."""
import pytest
from fastapi.testclient import TestClient

from app.main import app

c = TestClient(app)
WORK = {"delivery": {"items": ["Home page", "Contact form"]}, "project": "Shop", "from": "Ali", "lang": "en"}
DEAL = {"project": "Shop", "confirmed": [{"text": "Website"}, {"text": "Blog"}], "price": "Rs 100"}


def link(payload):
    return c.post("/approvals", json=payload).json()


def answer(token, **b):
    return c.post(f"/approvals/{token}/answer", json={"name": "Ramesh", "note": "", **b}).json()


@pytest.mark.parametrize("payload,body", [
    (DEAL, {"status": "yes"}), (DEAL, {"status": "change", "note": "Call my wife first"}),
    (DEAL, {"status": "partial", "parts": ["confirmed:0"], "note": "No blog"}),
    ({**DEAL, "change": {"cost": "Rs 1"}}, {"status": "no"}),
    (WORK, {"status": "yes"}), (WORK, {"status": "partial", "parts": ["ok:0", "fix:1"], "note": "Form is broken"}),
])
def test_only_the_key_opens_the_name_and_the_note(payload, body):
    a = link(payload)
    first = answer(a["token"], **body)
    assert first["name"] == "Ramesh" and first["note"] == (body.get("note") or None)  # the client sees their own answer
    seen = c.get("/approvals/" + a["token"]).json()
    assert seen["name"] is None and seen["note"] is None
    assert seen["status"] == body["status"] and seen["payload"] == payload and seen["parts"] == first["parts"] and seen["answered_at"]
    assert c.get("/approvals/" + a["token"], headers={"X-Link-Key": "0" * 32}).json() == seen  # a wrong key changes nothing
    owner = c.get("/approvals/" + a["token"], headers={"X-Link-Key": a["key"]}).json()
    assert owner == first


def test_a_second_answer_does_not_bring_out_the_first_one():
    a = link(DEAL)
    answer(a["token"], status="change", note="Private words")
    late = answer(a["token"], status="yes", name="Somebody")
    assert late["status"] == "change" and late["name"] is None and late["note"] is None


def test_an_open_link_still_opens_without_a_key():
    a = link(DEAL)
    seen = c.get("/approvals/" + a["token"]).json()
    assert seen["status"] == "pending" and seen["payload"] == DEAL
