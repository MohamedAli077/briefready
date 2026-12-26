import json

import pytest
from fastapi.testclient import TestClient

from app.language import translate
from app.main import app
from app.meaning import MeaningRequest, check_meaning
from app.providers import get_provider

c = TestClient(app)
Q = [{"id": "Q-budget", "key": "budget", "kind": "money", "text": "What is your maximum budget?"},
     {"id": "Q-own", "kind": "choice", "text": "Do you have a logo?", "options": ["Yes", "No"]}]


def make(**more):
    r = c.post("/asks", json={"sender": "Asha", "project": "Shop", "lang": "hi", "questions": Q, "own": ["Do you have a logo?"], **more})
    assert r.status_code == 200, r.text
    return r.json()


def answer(token, **more):
    return c.post(f"/asks/{token}/answer", json={"name": "Ramesh", "lang": "hi", "answers": [{"id": "Q-budget", "picks": ["₹45,000"], "text": "", "unsure": False}], **more})


class Says:
    """Stands in for the AI and returns what the test tells it to."""
    name = "fake"

    def __init__(self, out):
        self.out, self.calls = out, 0

    def ask_json(self, system, user, second=False):
        self.calls += 1
        self.seen = user
        return json.dumps(self.out, ensure_ascii=False)


def test_questions_come_back_with_their_choices():
    a = make()
    p = c.get("/asks/" + a["token"]).json()
    assert p["status"] == "pending" and p["payload"]["questions"][1]["options"] == ["Yes", "No"]


def test_answers_are_only_for_the_sender():
    a = make()
    assert answer(a["token"]).status_code == 200
    seen = c.get("/asks/" + a["token"]).json()
    assert seen["status"] == "done" and "answers" not in seen and "name" not in seen
    assert "answers" not in c.get("/asks/" + a["token"], headers={"X-Link-Key": "0" * 32}).json()
    mine = c.get("/asks/" + a["token"], headers={"X-Link-Key": a["key"]}).json()
    assert mine["name"] == "Ramesh" and mine["answers"][0]["picks"] == ["₹45,000"]


def test_answers_can_be_sent_only_once():
    a = make()
    assert answer(a["token"]).status_code == 200
    assert answer(a["token"], name="Someone else").status_code == 409


def test_empty_answers_and_no_name_are_refused():
    a = make()
    assert answer(a["token"], name=" ").status_code == 400
    assert answer(a["token"], answers=[]).status_code == 400
    assert answer(a["token"], answers=[{"id": "Q-budget", "picks": [], "text": "  ", "unsure": False}]).status_code == 400
    assert c.get("/asks/" + a["token"]).json()["status"] == "pending"


def test_cancelled_and_unknown_links():
    a = make()
    c.post(f"/asks/{a['token']}/withdraw", json={"key": "0" * 32})
    assert c.get("/asks/" + a["token"]).json()["status"] == "pending"  # a wrong key changes nothing
    assert c.post(f"/asks/{a['token']}/withdraw", json={"key": a["key"]}).status_code == 200
    assert answer(a["token"]).status_code == 409
    assert c.get("/asks/" + "0" * 32).status_code == 404


def test_translation_is_checked_line_by_line():
    lines = ["Pay ₹500 now", "Two pages by 5 May", "Is there a parrot?", "Call 98765 43210"]
    p = Says({"0": "अभी ₹900 दें", "1": "5 मई तक दो पेज", "2": "you तोता है?"})
    assert translate(lines, "hi", p) == {"Two pages by 5 May": "5 मई तक दो पेज"}


def test_translation_is_asked_once_and_kept(monkeypatch):
    a, p = make(), Says({"0": "क्या आपके पास लोगो है?"})
    monkeypatch.setitem(app.dependency_overrides, get_provider, lambda: p)
    for _ in range(3):
        assert c.get(f"/asks/{a['token']}/in/hi").json()["texts"] == {"Do you have a logo?": "क्या आपके पास लोगो है?"}
    assert p.calls == 1


TEXT = "My cousin's site has a blog. Budget is ₹20,000."


def test_meaning_check_reads_real_quotes_only():
    p = Says({"checks": [{"id": "1", "says": "no", "reason": "It is about another site."}, {"id": "2", "says": "yes"}, {"id": "9", "says": "no"}]})
    out = check_meaning(MeaningRequest(text=TEXT, points=[{"id": "1", "text": "Blog", "quote": "a blog", "start": TEXT.index("a blog")},
                                                          {"id": "2", "text": "Budget", "quote": "₹20,000", "start": TEXT.index("₹20,000")},
                                                          {"id": "3", "text": "Gallery", "quote": "a gallery", "start": 0}]), p)
    assert [(v.id, v.says) for v in out] == [("1", "no"), ("2", "yes")]
    assert "a gallery" not in p.seen


def test_meaning_check_is_told_which_decision_a_point_settles():
    p = Says({"checks": [{"id": "1", "says": "yes", "fits": False, "reason": "Ad money."}, {"id": "2", "says": "yes", "fits": False}]})
    at = TEXT.index("₹20,000")
    out = check_meaning(MeaningRequest(text=TEXT, points=[{"id": "1", "text": "Money for ads", "quote": "₹20,000", "start": at, "key": "budget"},
                                                          {"id": "2", "text": "Blog", "quote": "a blog", "start": TEXT.index("a blog"), "key": "unknown"}]), p)
    assert "the price the client agrees to pay" in p.seen
    assert [v.fits for v in out] == [False, True]  # without a decision there is nothing that could not fit


def test_meaning_check_refuses_a_useless_answer():
    with pytest.raises(ValueError):
        check_meaning(MeaningRequest(text=TEXT, points=[{"id": "1", "text": "Blog", "quote": "a blog", "start": TEXT.index("a blog")}]), Says({"checks": "all good"}))


def test_the_same_message_is_asked_once(monkeypatch):
    class Counts(Says):
        def extract(self, text, project_type):
            self.calls += 1
            return []
    p = Counts({})
    monkeypatch.setitem(app.dependency_overrides, get_provider, lambda: p)
    for t in (TEXT, TEXT, TEXT + " Thanks."):
        assert c.post("/analyze", json={"text": t}).status_code == 200
    assert p.calls == 2


def test_a_busy_backup_model_hands_over_to_the_next(monkeypatch):
    import httpx
    from app.providers import GroqProvider
    monkeypatch.setenv("GROQ_API_KEY", "k")
    GroqProvider._picked, GroqProvider._active, used = None, [], []

    def handler(req):
        if req.url.path.endswith("/models"):
            return httpx.Response(200, json={"data": [{"id": "openai/gpt-oss-120b"}, {"id": "openai/gpt-oss-20b"}]})
        m = json.loads(req.content)["model"]
        used.append(m)
        if m.endswith("120b"):
            return httpx.Response(429, json={"error": {"message": "limit"}})
        return httpx.Response(200, json={"choices": [{"message": {"content": "{}"}}]})
    try:
        assert GroqProvider(httpx.Client(transport=httpx.MockTransport(handler))).ask_json("s", "u") == "{}"
    finally:
        GroqProvider._picked, GroqProvider._active = None, []
    assert used == ["openai/gpt-oss-120b", "openai/gpt-oss-20b"]
