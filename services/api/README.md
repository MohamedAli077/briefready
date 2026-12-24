# BriefReady API

FastAPI service. An LLM extracts requirements; `validate.py` (EvidenceGuard) checks every item against the client's text before it is returned. Failed Confirmed items are downgraded to Unclear.

```bash
pip install -r requirements.txt
GEMINI_API_KEY=... uvicorn app.main:app --reload   # without a key a mock provider is used
pytest
```

Privacy: emails and phone numbers are redacted before text goes to the model provider. Env: `GEMINI_API_KEY`, `GEMINI_MODEL` (default gemini-2.5-flash), `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL`, `CORS_ORIGINS`.
