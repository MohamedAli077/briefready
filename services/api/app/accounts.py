"""Web addresses for accounts, saved projects and client approval links."""
import json
import time
from collections import defaultdict, deque
from datetime import datetime, timezone
from typing import Any, Literal

from fastapi import APIRouter, Depends, Header, HTTPException, Request
from pydantic import BaseModel, Field

from . import db

router = APIRouter()
_hits: dict[str, deque] = defaultdict(deque)
MAX_PROJECT, MAX_AGREEMENT = 1_000_000, 20_000


def _limit(key: str, most: int) -> None:
    """At most this many calls a minute for one key."""
    now = time.monotonic()
    if len(_hits) > 5000:
        for k in [k for k, v in _hits.items() if not v or now - v[-1] > 60]:
            del _hits[k]
    q = _hits[key]
    while q and now - q[0] > 60:
        q.popleft()
    if len(q) >= most:
        raise HTTPException(429, "Too many tries. Wait a minute and try again.")
    q.append(now)


def _ip(r: Request) -> str:
    return (r.headers.get("x-forwarded-for") or (r.client.host if r.client else "?")).split(",")[0].strip()


class Login(BaseModel):
    email: str = Field(max_length=200)
    password: str = Field(max_length=200)


class Answer(BaseModel):
    status: Literal["yes", "change"]
    name: str = Field(max_length=200)
    note: str = Field(default="", max_length=5000)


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
def put_project(pid: str, body: dict[str, Any], u: dict = Depends(_user)):
    data = json.dumps(body, ensure_ascii=False)
    if len(data) > MAX_PROJECT or len(pid) > 60:
        raise HTTPException(413, "This project is too large to save.")
    at = body.get("updated")
    db.save_project(u["id"], pid, data, at if isinstance(at, (int, float)) else time.time() * 1000)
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
        "status": a["status"], "name": a["name"], "note": a["note"],
        "answered_at": datetime.fromtimestamp(a["answered"], timezone.utc).isoformat() if a["answered"] else None,
    }


@router.post("/approvals")
def new_link(body: dict[str, Any], r: Request):
    _limit("link:" + _ip(r), 30)
    payload = json.dumps(body, ensure_ascii=False)
    if len(payload.encode()) > MAX_AGREEMENT:
        raise HTTPException(413, "This agreement is too long for a link.")
    return db.create_link(payload)


@router.get("/approvals/{token}")
def get_link(token: str, r: Request):
    _limit("read:" + _ip(r), 120)
    return _shown(token)


@router.post("/approvals/{token}/answer")
def answer(token: str, b: Answer, r: Request):
    _limit("answer:" + _ip(r), 20)
    name, note = b.name.strip()[:80], b.note.strip()[:1000]
    if len(name) < 2:
        raise HTTPException(400, "Type your name first.")
    if b.status == "change" and len(note) < 3:
        raise HTTPException(400, "Say what should change.")
    db.answer_link(token, b.status, name, note)
    return _shown(token)


@router.post("/approvals/{token}/withdraw")
def withdraw(token: str, b: Key):
    return {"ok": db.withdraw_link(token, b.key)}
