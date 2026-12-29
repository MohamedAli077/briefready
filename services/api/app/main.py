import os
import re
import time
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, File, HTTPException, Request, UploadFile
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from . import mail, reading, storage
from .accounts import router as accounts_router
from .asks import router as asks_router
from .guard import BodyLimit, ai_limit, client_ip, limit
from .meaning import MeaningRequest, check_meaning
from .providers import AUDIO_TYPES, Provider, get_provider
from .recent import remember
from .sanitize import has_injection, redact
from .schemas import AnalyzeRequest, AnalyzeResponse
from .validate import validate


@asynccontextmanager
async def lifespan(_: FastAPI):
    storage.check()  # upgrades the tables, or stops here with a clear reason
    yield


app = FastAPI(title="BriefReady API", version="0.1.0", lifespan=lifespan)
app.add_middleware(BodyLimit)
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.environ.get("CORS_ORIGINS", "http://localhost:5173,http://localhost:4173").split(","),
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["*"],
)
app.include_router(accounts_router)
app.include_router(asks_router)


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


@app.get("/health")
def health(p: Provider = Depends(get_provider)):
    return {"ok": True, "provider": p.name, "storage": storage.about(), "mail": mail.ready()}


@app.exception_handler(storage.StorageError)
def storage_down(_, e: storage.StorageError):
    log_ai(f"[storage] {e}")
    return JSONResponse({"detail": "BriefReady cannot reach its database right now. Your work is still on this device. Try again in a minute."}, 503)


@app.get("/health/ai")
def health_ai(p: Provider = Depends(get_provider), _: None = Depends(ai_limit)):
    """Live check of the AI key: open http://localhost:8787/health/ai to see whether Gemini answers."""
    if not hasattr(p, "check"):
        return {"ok": False, "provider": p.name, "reason": "No GEMINI_API_KEY on the server, so the built-in rules are used."}
    try:
        return {"ok": True, "provider": p.name, "model": p.check()}
    except Exception as e:  # the reason goes to the log only: it can name accounts and quotas
        log_ai(f"[health] AI failed: {_reason(e)}")
        return {"ok": False, "provider": p.name, "reason": "The AI did not answer. The server log says why."}


@app.post("/analyze", response_model=AnalyzeResponse)
def analyze(req: AnalyzeRequest, p: Provider = Depends(get_provider), _: None = Depends(ai_limit)):
    safe, n = redact(req.text)
    safe = re.sub(r"<\s*/?\s*client\s*>", " ", safe, flags=re.I)  # nobody can close the data block early
    try:
        items, by = remember("analyze", (safe, req.project_type), lambda: (p.extract(safe, req.project_type), p.name))
    except Exception as e:  # provider failure must never produce unvalidated output
        log_ai(f"[analyze] AI failed: {_reason(e)}")
        raise HTTPException(status_code=502, detail="The AI could not answer. Try again in a minute.")
    return AnalyzeResponse(
        items=[validate(i, req.text) for i in items],
        injection=has_injection(req.text),
        redactions=n,
        provider=by,
    )


@app.post("/meaning")
def meaning(req: MeaningRequest, p: Provider = Depends(get_provider), _: None = Depends(ai_limit)):
    """Second look at the clear points: does each quote really say what the point claims?"""
    try:
        checks, by = remember("meaning", (req.model_dump_json(),), lambda: (check_meaning(req, p), p.name))
    except Exception as e:
        log_ai(f"[meaning] AI failed: {_reason(e)}")
        raise HTTPException(status_code=502, detail="The meaning check could not run.")
    return {"checks": checks, "provider": by}


MAX_AUDIO = 15 * 1024 * 1024
EXT_MIME = {".opus": "audio/ogg", ".ogg": "audio/ogg", ".mp3": "audio/mpeg", ".m4a": "audio/mp4", ".aac": "audio/aac", ".wav": "audio/wav", ".webm": "audio/webm", ".flac": "audio/flac"}


@app.post("/transcribe")
def transcribe(file: UploadFile = File(...), p: Provider = Depends(get_provider), _: None = Depends(ai_limit)):
    """Voice note to text. The audio goes to the model provider; nothing is stored."""
    if not hasattr(p, "transcribe"):  # noqa: SIM102
        raise HTTPException(status_code=503, detail="Voice notes need GEMINI_API_KEY on the server.")
    name = (file.filename or "").lower()
    mime = EXT_MIME.get(name[name.rfind("."):], "") if "." in name else ""
    mime = mime or (file.content_type or "").split(";")[0]
    if mime not in AUDIO_TYPES:
        raise HTTPException(status_code=415, detail="Send an audio file: opus, ogg, mp3, m4a, aac, wav or webm.")
    data = file.file.read(MAX_AUDIO + 1)
    if len(data) > MAX_AUDIO:
        raise HTTPException(status_code=413, detail="Voice note is over 15 MB.")
    if not data:
        raise HTTPException(status_code=400, detail="The file is empty.")
    try:
        text = p.transcribe(data, mime)
    except Exception as e:
        log_ai(f"[transcribe] AI failed: {_reason(e)}")
        raise HTTPException(status_code=502, detail="The AI could not answer. Try again in a minute.")
    return {"text": text, "provider": p.name}


@app.post("/read")
def read_file(request: Request, file: UploadFile = File(...), ai: bool = False, p: Provider = Depends(get_provider)):
    """PDF or picture to text. Nothing is stored. Only with ai=1, after the person said yes, does the file go to the model provider."""
    if ai:
        ai_limit(request)
    else:
        limit("read:file:" + client_ip(request), 20)
    data = file.file.read(reading.MAX_FILE + 1)
    if len(data) > reading.MAX_FILE:
        raise HTTPException(413, "This file is over 10 MB.")
    mime = reading.kind(data)
    if not mime:
        raise HTTPException(415, "Send a PDF, or a picture as PNG, JPG or WebP.")
    text, scan = "", True
    if mime == "application/pdf":
        try:
            text, scan = reading.pdf_text(data)
        except reading.Unreadable as e:
            raise HTTPException(422, str(e)) from None
    if not scan or not ai:
        return {"text": text[:reading.MAX_TEXT], "scan": scan, "cut": len(text) > reading.MAX_TEXT, "provider": ""}
    if not hasattr(p, "read"):
        raise HTTPException(503, "Reading pictures needs the AI, and this server has no key for it.")
    try:
        text = reading.tidy(p.read(data, mime))
    except Exception as e:
        log_ai(f"[read] AI failed: {_reason(e)}")
        raise HTTPException(502, "The AI could not read this file now. Try again in a minute, or type the text.") from None
    return {"text": text, "scan": False, "cut": len(text) >= reading.MAX_TEXT, "provider": p.name}


# Online, one service does both jobs: when WEB_DIR holds the built website, it is served from the same address.
class Website(StaticFiles):
    """The page itself is asked for again on every visit, so nobody keeps an old version. The files it names have a new name in every version."""

    async def get_response(self, path, scope):
        r = await super().get_response(path, scope)
        r.headers["Cache-Control"] = "public, max-age=31536000, immutable" if r.status_code == 200 and path.replace("\\", "/").startswith("assets/") else "no-cache"
        return r


WEB_DIR = os.environ.get("WEB_DIR", "")
if WEB_DIR and os.path.isdir(WEB_DIR):
    app.mount("/", Website(directory=WEB_DIR, html=True), name="web")
