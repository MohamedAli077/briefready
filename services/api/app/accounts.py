"""Web addresses for accounts, saved projects and client approval links."""
import json
import time
from datetime import datetime, timezone
from typing import Annotated, Any, Literal

from fastapi import APIRouter, Depends, Header, HTTPException, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

from . import db
from .guard import client_ip as _ip, limit as _limit

router = APIRouter()
MAX_PROJECT, MAX_AGREEMENT = 1_000_000, 60_000


class Login(BaseModel):
    email: str = Field(max_length=200)
    password: str = Field(max_length=200)


class Answer(BaseModel):
    status: Literal["yes", "change", "no", "partial"]
    name: str = Field(max_length=200)
    note: str = Field(default="", max_length=5000)
    parts: list[Annotated[str, Field(max_length=40)]] = Field(default=[], max_length=300)  # what the client approves, for "partial"


class Key(BaseModel):
    key: str = Field(max_length=100)


def _token(authorization: str = Header(default="")) -> str:
    return authorization.removeprefix("Bearer ").strip()


def _user(token: str = Depends(_token)) -> dict:
    u = db.user_of(token) if token else None
    if not u:
        raise HTTPException(401, "Sign in again.")
    return u


@router.post("/auth/signup")
def signup(b: Login, r: Request):
    _limit("in:" + _ip(r), 20)
    if not db.EMAIL.match(b.email.strip()):
        raise HTTPException(400, "That does not look like an email address.")
    if len(b.password) < 8:
        raise HTTPException(400, "Use at least 8 characters for the password.")
    s = db.sign_up(b.email, b.password)
    if not s:
        raise HTTPException(409, "An account with this email already exists. Sign in instead.")
    return s


@router.post("/auth/signin")
def signin(b: Login, r: Request):
    _limit("in:" + _ip(r), 20)
    _limit("mail:" + b.email.strip().lower(), 10)  # slows guessing one account's password from many places
    s = db.sign_in(b.email, b.password)
    if not s:
        raise HTTPException(401, "Wrong email or password.")
    return s


@router.get("/auth/me")
def me(u: dict = Depends(_user)):
    return u


@router.post("/auth/signout")
def signout(token: str = Depends(_token)):
    db.sign_out(token)
    return {"ok": True}


@router.get("/projects")
def projects(u: dict = Depends(_user)):
    return [json.loads(d) for d in db.list_projects(u["id"])]


@router.put("/projects/{pid}")
def put_project(pid: str, body: dict[str, Any], u: dict = Depends(_user), x_base: str = Header(default="", max_length=30)):
    data = json.dumps(body, ensure_ascii=False)
    if len(data) > MAX_PROJECT or len(pid) > 60:
        raise HTTPException(413, "This project is too large to save.")
    at = body.get("updated")
    try:
        base = float(x_base) if x_base else None
    except ValueError:
        base = None
    other = db.save_project(u["id"], pid, data, at if isinstance(at, (int, float)) else time.time() * 1000, base)
    if other is not None:
        return JSONResponse({"detail": "This project was changed on another device.", "current": json.loads(other)}, 409)
    return {"ok": True}


@router.delete("/projects/{pid}")
def drop_project(pid: str, u: dict = Depends(_user)):
    db.delete_project(u["id"], pid)
    return {"ok": True}


def _shown(token: str) -> dict:
    a = db.read_link(token)
    if not a:
        raise HTTPException(404, "This link does not exist or has expired.")
    return {
        "payload": None if a["status"] == "withdrawn" else json.loads(a["payload"]),
        "status": a["status"], "name": a["name"], "note": a["note"], "parts": json.loads(a["parts"]) if a["parts"] else None,
        "answered_at": datetime.fromtimestamp(a["answered"], timezone.utc).isoformat() if a["answered"] else None,
    }


@router.post("/approvals")
def new_link(body: dict[str, Any], r: Request, x_replaces: str = Header(default="", max_length=40), x_link_key: str = Header(default="", max_length=40), x_group: str = Header(default="", max_length=200)):
    _limit("link:" + _ip(r), 30)
    payload = json.dumps(body, ensure_ascii=False)
    if len(payload.encode()) > MAX_AGREEMENT:
        raise HTTPException(413, "This agreement is too long for a link.")
    try:
        return db.create_link(payload, (x_replaces, x_link_key) if x_replaces and x_link_key else None, x_group)
    except db.AlreadyAnswered:
        raise HTTPException(409, "The client has just answered the last link. Look at the answer first.") from None


@router.get("/approvals/{token}")
def get_link(token: str, r: Request):
    _limit("read:" + _ip(r), 120)
    return _shown(token)


def _point(shown: dict, part: str) -> bool:
    """True when this part is really in the agreement: "price", "date", or a list and a place in it, like "confirmed:2"."""
    if part in ("scope", "price", "date"):  # "scope" comes from pages that were opened before single points existed
        return True
    name, _, at = part.partition(":")
    xs = shown.get(name) if name in ("confirmed", "limits", "provides", "excluded", "pays", "costs", "terms", "assumed") else None
    return isinstance(xs, list) and at.isascii() and at.isdigit() and len(at) < 5 and int(at) < len(xs)


def _checked(shown: dict, b: Answer) -> None:
    """Finished work: every item gets exactly one answer, and the status has to fit them. It is never a yes to an agreement."""
    items = shown["delivery"].get("items") if isinstance(shown["delivery"], dict) else None
    n = len(items) if isinstance(items, list) else 0
    if b.status == "yes":
        return
    said = dict(p.split(":", 1)[::-1] for p in set(b.parts) if ":" in p)
    whole = len(set(b.parts)) == n == len(said) and all(said.get(str(i)) in ("ok", "fix", "none") for i in range(n))
    ok = sum(v == "ok" for v in said.values())
    if not whole or b.status not in ("partial", "change") or (b.status == "partial") != (0 < ok < n) or ok == n:
        raise HTTPException(400, "Choose an answer for every part.")
    if len(b.note.strip()) < 3:
        raise HTTPException(400, "Write in a few words what is missing or wrong.")


@router.post("/approvals/{token}/answer")
def answer(token: str, b: Answer, r: Request):
    _limit("answer:" + _ip(r), 20)
    name, note = b.name.strip()[:80], b.note.strip()[:1000]
    if len(name) < 2:
        raise HTTPException(400, "Type your name first.")
    if b.status == "change" and len(note) < 3:
        raise HTTPException(400, "Say what should change.")
    a = db.read_link(token)
    shown = json.loads(a["payload"]) if a else {}
    work = "delivery" in shown
    if work:
        _checked(shown, b)
    elif a and b.status in ("no", "partial"):
        # "Keep it as agreed" only makes sense for a change, and only listed parts can be approved.
        if b.status == "no" and not shown.get("change"):
            raise HTTPException(400, "Only a change can be declined. Say what should change instead.")
        if b.status == "partial" and (not b.parts or not all(_point(shown, p) for p in b.parts) or shown.get("change")):
            raise HTTPException(400, "Choose the parts you agree with.")
    db.answer_link(token, b.status, name, note, sorted(set(b.parts)) if b.status == "partial" or (work and b.status == "change") else None)
    return _shown(token)


@router.post("/approvals/{token}/withdraw")
def withdraw(token: str, b: Key):
    now = db.withdraw_link(token, b.key)
    return {"ok": now == "withdrawn", "status": now}
