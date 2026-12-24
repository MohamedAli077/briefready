import os

import httpx
import time
from collections import defaultdict, deque

from fastapi import Depends, FastAPI, File, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from .accounts import router as accounts_router
from .providers import AUDIO_TYPES, Provider, get_provider
from .sanitize import has_injection, redact
from .schemas import AnalyzeRequest, AnalyzeResponse
from .validate import validate

app = FastAPI(title="BriefReady API", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.environ.get("CORS_ORIGINS", "http://localhost:5173,http://localhost:4173").split(","),
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["*"],
)
app.include_router(accounts_router)


LOG = os.path.join(os.path.dirname(os.path.dirname(__file__)), "logs", "ai.log")


def log_ai(line: str) -> None:
    """Appends one line to logs/ai.log (git-ignored) so AI failures can be diagnosed after the fact."""
    print(line, flush=True)
    try:
        os.makedirs(os.path.dirname(LOG), exist_ok=True)
        with open(LOG, "a", encoding="utf-8") as f:
            f.write(time.strftime("%Y-%m-%d %H:%M:%S ") + line + "\n")
    except OSError:
        pass


def _reason(e: Exception) -> str:
    resp = getattr(e, "response", None)
    if resp is not None:
        try:
            return f"{resp.status_code} {resp.json().get('error', {}).get('message', '')}"[:300]
        except ValueError:
            return f"{resp.status_code} {resp.text[:200]}"
    return f"{type(e).__name__}: {e}"[:300]


RATE = int(os.environ.get("RATE_LIMIT_PER_MIN", "20"))
_hits: dict[str, deque] = defaultdict(deque)


def rate_limit(request: Request) -> None:
    """Simple per-IP sliding window so a public demo cannot drain the model quota."""
    ip = (request.headers.get("x-forwarded-for") or (request.client.host if request.client else "?")).split(",")[0].strip()
    now = time.monotonic()
    q = _hits[ip]
    while q and now - q[0] > 60:
        q.popleft()
    if len(q) >= RATE:
        raise HTTPException(status_code=429, detail="Too many requests. Wait a minute and try again.")
    q.append(now)


@app.get("/health")
def health(p: Provider = Depends(get_provider)):
    return {"ok": True, "provider": p.name}


@app.get("/health/ai")
def health_ai(p: Provider = Depends(get_provider), _: None = Depends(rate_limit)):
    """Live check of the AI key: open http://localhost:8787/health/ai to see whether Gemini answers."""
    if not hasattr(p, "check"):
        return {"ok": False, "provider": p.name, "reason": "No GEMINI_API_KEY on the server, so the built-in rules are used."}
    try:
        return {"ok": True, "provider": p.name, "model": p.check()}
    except httpx.HTTPStatusError as e:
        try:
            reason = e.response.json().get("error", {}).get("message", "")
        except ValueError:
            reason = e.response.text[:200]
        return {"ok": False, "provider": p.name, "status": e.response.status_code, "reason": reason}
    except Exception as e:  # network or unexpected
        return {"ok": False, "provider": p.name, "reason": f"{type(e).__name__}: {e}"[:200]}


@app.post("/analyze", response_model=AnalyzeResponse)
def analyze(req: AnalyzeRequest, p: Provider = Depends(get_provider), _: None = Depends(rate_limit)):
    safe, n = redact(req.text)
    try:
        items = p.extract(safe, req.project_type)
    except Exception as e:  # provider failure must never produce unvalidated output
        log_ai(f"[analyze] AI failed: {_reason(e)}")
        raise HTTPException(status_code=502, detail="AI failed: " + _reason(e))
    return AnalyzeResponse(
        items=[validate(i, req.text) for i in items],
        injection=has_injection(req.text),
        redactions=n,
        provider=p.name,
    )


MAX_AUDIO = 15 * 1024 * 1024
EXT_MIME = {".opus": "audio/ogg", ".ogg": "audio/ogg", ".mp3": "audio/mpeg", ".m4a": "audio/mp4", ".aac": "audio/aac", ".wav": "audio/wav", ".webm": "audio/webm", ".flac": "audio/flac"}


@app.post("/transcribe")
async def transcribe(file: UploadFile = File(...), p: Provider = Depends(get_provider), _: None = Depends(rate_limit)):
    """Voice note to text. The audio goes to the model provider; nothing is stored."""
    if not hasattr(p, "transcribe"):  # noqa: SIM102
        raise HTTPException(status_code=503, detail="Voice notes need GEMINI_API_KEY on the server.")
    name = (file.filename or "").lower()
    mime = EXT_MIME.get(name[name.rfind("."):], "") if "." in name else ""
    mime = mime or (file.content_type or "").split(";")[0]
    if mime not in AUDIO_TYPES:
        raise HTTPException(status_code=415, detail="Send an audio file: opus, ogg, mp3, m4a, aac, wav or webm.")
    data = await file.read(MAX_AUDIO + 1)
    if len(data) > MAX_AUDIO:
        raise HTTPException(status_code=413, detail="Voice note is over 15 MB.")
    if not data:
        raise HTTPException(status_code=400, detail="The file is empty.")
    try:
        text = p.transcribe(data, mime)
    except Exception as e:
        log_ai(f"[transcribe] AI failed: {_reason(e)}")
        raise HTTPException(status_code=502, detail="AI failed: " + _reason(e))
    return {"text": text, "provider": p.name}


# Online, one service does both jobs: when WEB_DIR holds the built website, it is served from the same address.
WEB_DIR = os.environ.get("WEB_DIR", "")
if WEB_DIR and os.path.isdir(WEB_DIR):
    app.mount("/", StaticFiles(directory=WEB_DIR, html=True), name="web")
