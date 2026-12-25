import httpx
from fastapi.testclient import TestClient

from app.main import app
from app.providers import GeminiProvider, MockProvider, get_provider
from app.sanitize import redact


def test_redacts_names_addresses_pin_gstin():
    t = ("Hi, my name is Ramesh Kumar from Vizag. Shop at 12-4 MVP Colony, Visakhapatnam 530017. "
         "GSTIN 37ABCDE1234F1Z5. Contact Mrs. Lakshmi Rao. Mera naam Suresh hai. Budget is ₹30,000.")
    out, n = redact(t)
    for leak in ["Ramesh", "MVP Colony", "530017", "37ABCDE1234F1Z5", "Lakshmi", "Suresh"]:
        assert leak not in out, leak
    assert "₹30,000" in out and n >= 5


def test_secrets_never_reach_the_ai():
    out, n = redact("Password: Shop@123, OTP is 482913, card 4111 1111 1111 1111 cvv 123, a/c no 123456789012, key rzp_test_abcdefgh1234. Budget ₹30,000.")
    for leak in ["Shop@123", "482913", "4111", "123456789012", "rzp_test"]:
        assert leak not in out, leak
    assert "₹30,000" in out and n >= 5


def test_ordinary_talk_about_logins_stays():
    t = "Users can reset their password by email. Add OTP login. Budget is ₹1,50,000 by 25/01/2027."
    assert redact(t)[0] == t


def test_keeps_ordinary_words():
    out, _ = redact("I am looking for a website. I am ready to pay online. Budget 25k hai.")
    assert out.startswith("I am looking") and "Budget 25k" in out


def test_transcribe_needs_real_provider():
    app.dependency_overrides[get_provider] = lambda: MockProvider()
    r = TestClient(app).post("/transcribe", files={"file": ("a.opus", b"x", "audio/ogg")})
    app.dependency_overrides.clear()
    assert r.status_code == 503


def test_transcribe_rejects_non_audio(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "k")
    app.dependency_overrides[get_provider] = lambda: GeminiProvider()
    r = TestClient(app).post("/transcribe", files={"file": ("a.pdf", b"x", "application/pdf")})
    app.dependency_overrides.clear()
    assert r.status_code == 415


def test_transcribe_with_gemini(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "k")
    seen = {}

    def handler(req: httpx.Request):
        seen["body"] = req.content
        return httpx.Response(200, json={"candidates": [{"content": {"parts": [{"text": "Budget 25k hai, jaldi chahiye"}]}}]})

    prov = GeminiProvider(client=httpx.Client(transport=httpx.MockTransport(handler)))
    app.dependency_overrides[get_provider] = lambda: prov
    r = TestClient(app).post("/transcribe", files={"file": ("PTT-20270112-WA0003.opus", b"OggS....", "application/octet-stream")})
    app.dependency_overrides.clear()
    assert r.status_code == 200 and r.json()["text"] == "Budget 25k hai, jaldi chahiye"
    assert b"audio/ogg" in seen["body"] and b"inline_data" in seen["body"]
