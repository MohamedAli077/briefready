"""The demo answers client links by itself, in the browser. Both sides run the same list, so they can not drift apart."""
import json
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.main import app

c = TestClient(app)
RULES = json.loads((Path(__file__).parents[3] / "apps/web/tests/link-rules.json").read_text(encoding="utf-8"))


@pytest.mark.parametrize("r", RULES["approvals"], ids=lambda r: f"{r['on']}-{r['send']['status']}")
def test_approval_answers(r):
    token = c.post("/approvals", json=RULES[r["on"]]).json()["token"]
    got = c.post(f"/approvals/{token}/answer", json=r["send"])
    if isinstance(r["want"], int):
        assert got.status_code == r["want"]
        assert c.get(f"/approvals/{token}").json()["status"] == "pending"
    else:
        assert got.status_code == 200
        assert {k: got.json()[k] for k in r["want"]} == r["want"]


@pytest.mark.parametrize("r", RULES["asks"])
def test_question_answers(r):
    link = c.post("/asks", json={"sender": "", "project": "P", "lang": "en", "questions": [{"id": "q", "text": "How many pages?"}], "own": []}).json()
    got = c.post(f"/asks/{link['token']}/answer", json={"name": "Priya", "answers": r["send"]} | ({"lang": r.get("lang", "en")} if r.get("lang", "en") else {}))
    if isinstance(r["want"], int):
        assert got.status_code == r["want"]
        assert c.get(f"/asks/{link['token']}").json()["status"] == "pending"
    else:
        assert got.status_code == 200
        saved = c.get(f"/asks/{link['token']}", headers={"X-Link-Key": link["key"]}).json()
        assert (saved["answers"], saved["lang"]) == (r["want"], r.get("wantLang", "en"))


def test_a_typed_no_is_never_hidden_as_a_name():
    from app.sanitize import redact
    for word in ("nahi", "nahin", "nhi", "nhin", "nahii"):
        assert word in str(redact(f"Login main {word}, blog chahiye."))
