import io

import httpx
import pytest
from fastapi.testclient import TestClient
from pypdf import PdfWriter

from app.main import app
from app.providers import GroqProvider, get_provider

c = TestClient(app)
PNG = b"\x89PNG\r\n\x1a\n" + b"0" * 50


def pdf(text=""):
    """A very small PDF, written by hand, with real text in it."""
    stream = f"BT /F1 12 Tf 50 700 Td ({text}) Tj ET".encode()
    objs = [b"<</Type/Catalog/Pages 2 0 R>>", b"<</Type/Pages/Kids[3 0 R]/Count 1>>",
            b"<</Type/Page/Parent 2 0 R/MediaBox[0 0 600 800]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>",
            b"<</Length %d>>stream\n%s\nendstream" % (len(stream), stream), b"<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>"]
    out, at = b"%PDF-1.4\n", []
    for i, o in enumerate(objs, 1):
        at.append(len(out)); out += b"%d 0 obj" % i + o + b"endobj\n"
    x = len(out)
    out += b"xref\n0 6\n0000000000 65535 f \n" + b"".join(b"%010d 00000 n \n" % a for a in at)
    return out + b"trailer<</Size 6/Root 1 0 R>>\nstartxref\n%d\n%%%%EOF" % x


class Eyes:
    name = "eyes"
    said, calls = "Client: I need a website\nMe: What budget?", 0

    def read(self, data, mime):
        Eyes.calls += 1
        return self.said


@pytest.fixture
def ai():
    Eyes.calls = 0
    app.dependency_overrides[get_provider] = Eyes
    yield
    app.dependency_overrides.clear()


def send(data, name="a.pdf", ai=False):
    return c.post("/read" + ("?ai=1" if ai else ""), files={"file": (name, data)})


def test_a_normal_pdf_is_read_without_ai(ai):
    r = send(pdf("I need a website with five pages. Budget 40000 rupees."), ai=True).json()
    assert "Budget 40000 rupees" in r["text"] and r["scan"] is False and Eyes.calls == 0


def test_a_picture_goes_to_the_ai_only_after_a_yes(ai):
    r = send(PNG, "a.png").json()
    assert r["scan"] is True and r["text"] == "" and Eyes.calls == 0
    assert send(PNG, "a.png", True).json()["text"].startswith("Client: I need") and Eyes.calls == 1
    assert send(pdf(), ai=True).json()["text"] and Eyes.calls == 2  # a page without text


def test_files_that_cannot_be_read(ai):
    assert send(b"MZ program", "a.pdf").status_code == 415 and send(b"").status_code == 415
    assert send(b"%PDF-1.4 broken").status_code == 422
    assert send(PNG + b"0" * (10 * 1024 * 1024)).status_code == 413
    w = PdfWriter()
    for _ in range(31):
        w.add_blank_page(100, 100)
    b = io.BytesIO(); w.write(b)
    assert "31 pages" in send(b.getvalue()).json()["detail"]


def test_without_ai_a_picture_gets_a_clear_answer(monkeypatch):
    for k in ("GEMINI_API_KEY", "GROQ_API_KEY", "ANTHROPIC_API_KEY"):
        monkeypatch.delenv(k, raising=False)
    assert send(PNG, "a.png", True).status_code == 503


def test_an_ai_failure_shows_no_details(ai, monkeypatch):
    monkeypatch.setattr(Eyes, "read", lambda *a: 1 / 0)
    r = send(PNG, "a.png", True)
    assert r.status_code == 502 and "division" not in r.text


def test_groq_reads_pictures(monkeypatch):
    monkeypatch.setenv("GROQ_API_KEY", "k")
    seen = []

    def answer(q):
        seen.append(q.read())
        return httpx.Response(200, json={"choices": [{"message": {"content": "<think>hm</think>Hello"}}]})
    g = GroqProvider(httpx.Client(transport=httpx.MockTransport(answer)))
    assert g.read(PNG, "image/png") == "Hello" and b"data:image/png;base64," in seen[0]
    with pytest.raises(ValueError):
        g.read(b"%PDF", "application/pdf")


def test_heavy_pdfs_are_stopped(monkeypatch):
    from app import reading
    big = pdf("A" * (reading.MAX_PAGE + 10))
    assert "too heavy" in send(big).json()["detail"]
    monkeypatch.setattr(reading, "SECONDS", 0.001)
    assert "too heavy" in send(pdf("hello")).json()["detail"]


def test_a_long_pdf_is_cut():
    r = send(pdf("word " * 6000)).json()
    assert r["cut"] is True and len(r["text"]) == 20_000


def _with_pages(text, *more):
    """The small PDF with extra pages: "" is an empty page, "image" is a page that shows a picture."""
    from pypdf import PdfReader
    from pypdf.generic import DictionaryObject, NameObject, StreamObject

    w = PdfWriter(clone_from=PdfReader(io.BytesIO(pdf(text))))
    for m in more:
        page = w.add_blank_page(600, 800)
        if m == "image":
            img = StreamObject()
            img.update({NameObject("/Type"): NameObject("/XObject"), NameObject("/Subtype"): NameObject("/Image")})
            page[NameObject("/Resources")] = DictionaryObject({NameObject("/XObject"): DictionaryObject({NameObject("/I"): w._add_object(img)})})
    out = io.BytesIO()
    w.write(out)
    return out.getvalue()


def test_a_short_or_empty_page_is_not_a_scan(ai):
    assert send(pdf("Budget 45000")).json()["scan"] is False
    r = send(_with_pages("Please build a website with a budget of 45000", ""), ai=True).json()
    assert "45000" in r["text"] and r["scan"] is False and Eyes.calls == 0


def test_a_page_with_a_picture_still_needs_the_ai(ai):
    assert send(_with_pages("Please build a website with a budget of 45000", "image")).json()["scan"] is True
