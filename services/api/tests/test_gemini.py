import json

import httpx

from app.providers import GeminiProvider


def test_gemini_request_and_parse(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "k")
    seen = {}

    def handler(req: httpx.Request):
        seen["url"], seen["key"], seen["body"] = str(req.url), req.headers["x-goog-api-key"], json.loads(req.content)
        out = [{"category": "constraint", "text": "Budget", "status": "Confirmed", "quote": "Budget is 5", "why": "x", "key": "budget"}]
        return httpx.Response(200, json={"candidates": [{"content": {"parts": [{"text": json.dumps(out)}]}}]})

    p = GeminiProvider(httpx.Client(transport=httpx.MockTransport(handler)))
    items = p.extract("Budget is 5", "website")
    assert items[0].key == "budget" and seen["key"] == "k"
    assert ":generateContent" in seen["url"]
    assert seen["body"]["generationConfig"]["responseMimeType"] == "application/json"
    assert "<client>" in seen["body"]["contents"][0]["parts"][0]["text"]


def test_falls_back_when_model_is_retired():
    import httpx as hx
    from app.providers import GeminiProvider
    calls = []
    def handler(req: hx.Request) -> hx.Response:
        calls.append(req.url.path)
        if "gemini-old" in req.url.path:
            return hx.Response(404, json={"error": {"message": "models/gemini-old is not found for API version v1beta"}})
        return hx.Response(200, json={"candidates": [{"content": {"parts": [{"text": "[]"}]}}]})
    import os
    os.environ["GEMINI_API_KEY"] = "k"; os.environ["GEMINI_MODEL"] = "gemini-old"
    GeminiProvider._working = None
    p = GeminiProvider(client=hx.Client(transport=hx.MockTransport(handler)))
    assert p.extract("I need a website", None) == []
    assert "gemini-old" in calls[0] and "gemini-flash-latest" in calls[1] and p.model == "gemini-flash-latest"
    GeminiProvider._working = None; del os.environ["GEMINI_MODEL"]


def test_parse_is_tolerant():
    from app.providers import _parse
    raw = '```json\n{"items": [{"category": "feature", "text": "Online payments", "status": "confirmed", "quote": "pay online"}, {"text": "bad", "status": "maybe"}]}\n```'
    items = _parse(raw)
    assert len(items) == 1 and items[0].status == "Confirmed"


def test_retries_without_thinking_level_when_model_rejects_it():
    import os
    import httpx as hx
    from app.providers import GeminiProvider
    bodies = []
    def handler(req: hx.Request) -> hx.Response:
        import json
        b = json.loads(req.content); bodies.append(b)
        if "thinkingConfig" in b.get("generationConfig", {}):
            return hx.Response(400, json={"error": {"message": "Thinking level is not supported for this model."}})
        return hx.Response(200, json={"candidates": [{"content": {"parts": [{"text": "[]"}]}}]})
    os.environ["GEMINI_API_KEY"] = "k"; GeminiProvider._working = None
    p = GeminiProvider(client=hx.Client(transport=hx.MockTransport(handler)))
    assert p.extract("I need a website", None) == [] and len(bodies) == 2
    GeminiProvider._working = None


def test_backup_answers_when_gemini_is_busy():
    import os
    import httpx as hx
    from app.providers import ChainProvider, GeminiProvider, GroqProvider
    def gem(req: hx.Request) -> hx.Response:
        return hx.Response(503, json={"error": {"message": "This model is currently experiencing high demand."}})
    def groq(req: hx.Request) -> hx.Response:
        if req.url.path.endswith("/models"):
            return hx.Response(200, json={"data": [{"id": "llama-3.3-70b-versatile"}]})
        return hx.Response(200, json={"choices": [{"message": {"content": '{"items": [{"category": "feature", "text": "Online payments", "status": "Confirmed", "quote": "pay online"}]}'}}]})
    os.environ["GEMINI_API_KEY"] = "g"; os.environ["GROQ_API_KEY"] = "q"
    GeminiProvider._working = None; GroqProvider._picked = None
    import app.providers as pr
    pr.time.sleep = lambda s: None
    chain = ChainProvider(GeminiProvider(client=hx.Client(transport=hx.MockTransport(gem))), GroqProvider(client=hx.Client(transport=hx.MockTransport(groq))))
    items = chain.extract("Customers should pay online.", None)
    assert items[0].text == "Online payments" and chain.name == "groq"
    del os.environ["GROQ_API_KEY"]; GroqProvider._picked = None


def test_failed_primary_is_skipped_for_a_while():
    from app.providers import ChainProvider, MockProvider

    class Down:
        name, calls = "down", 0

        def extract(self, *_):
            Down.calls += 1
            raise TimeoutError

    for _ in range(3):
        ChainProvider(Down(), MockProvider([])).extract("hello", None)
    assert Down.calls == 1
