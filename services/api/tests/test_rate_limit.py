from fastapi.testclient import TestClient

from app import main


def test_rate_limit_blocks_after_quota(monkeypatch):
    monkeypatch.setattr(main, "RATE", 2)
    main._hits.clear()
    c = TestClient(main.app)
    body = {"text": "I need a website for my shop.", "original_length": 29}
    codes = [c.post("/analyze", json=body).status_code for _ in range(3)]
    assert codes[:2] != [429, 429] and codes[2] == 429
    main._hits.clear()
