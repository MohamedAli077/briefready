import subprocess
import sys

import httpx
from fastapi.testclient import TestClient

from app.main import app
from app.meaning import MeaningRequest, Point, check_meaning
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


def test_awkward_text_cannot_freeze_the_server():
    """Rules that try every split of a long run of spaces or letters took minutes on one message."""
    n, code = 40000, "import sys; from app.sanitize import redact, has_injection; t = eval(sys.argv[1]); redact(t); has_injection(t)"
    for t in ("'ac' + ' ' * N + 'x'", "'a' * N", "'a.' * (N // 2)", "'1' + '-' * N", "'1-' * (N // 2)", "'1' * N", "'a/c no ' * (N // 7)", "'password ' * (N // 9)", "'a@' * (N // 2)", "'1 a ' * (N // 4)"):
        subprocess.run([sys.executable, "-c", code, t.replace("N", str(n))], timeout=5, check=True)  # its own process, so a freeze is a failure and not a hang


def test_account_numbers_are_still_found():
    for t in ("a/c no 123456789012", "account number: 123456789012", "acct. 123456789012", "A/C   No.  is   123456789012", "acc 123456789012", "account - 123456789012"):
        assert "123456789012" not in redact(t)[0], t
    assert "@" not in redact("mail " + "a" * 60 + "@shop.co.in please")[0]


def test_meaning_check_hides_before_it_cuts():
    """A detail that is cut in half, or parted from the word before it, no longer looks like one."""
    class Fake:
        def ask_json(self, prompt, data, second=False):
            self.sent = data
            return '{"checks": [{"id": "1", "says": "yes"}]}'

    for secret, lead in (("Zebra@7788", "Admin password: "), ("4111 1111 1111 1111", "card "), ("ravi.kumar@shopmail.com", "mail "), ("98765 43210", "call ")):
        for gap in range(140, 172):  # the piece that is sent starts 160 letters before the quote
            text = "Hello. " + lead + secret + " " + "x" * gap + " five pages"
            at, fake = text.index("five pages"), Fake()
            check_meaning(MeaningRequest(text=text, points=[Point(id="1", text="Five pages", quote="five pages", start=at)]), fake)
            assert not any(part in fake.sent for part in (secret, secret[3:], secret[-6:])), (secret, gap)
        text, fake = lead + secret + " and five pages", Fake()
        check_meaning(MeaningRequest(text=text, points=[Point(id="1", text="Login is " + secret, quote=secret, start=len(lead))]), fake)
        assert secret not in fake.sent and secret[-6:] not in fake.sent, secret
