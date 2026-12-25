"""Answer links: the freelancer sends the open questions as one link, and the client answers on a phone.

The client needs no account. Answers go only to the person who made the link: reading them needs the sender's key.
"""
import json
from typing import Annotated, Literal, Optional

from fastapi import APIRouter, Depends, Header, HTTPException, Request
from pydantic import BaseModel, Field

from . import db
from .guard import ai_limit, client_ip, limit
from .language import LANGS, texts_of, translate
from .providers import Provider, get_provider

router = APIRouter()


class Question(BaseModel):
    id: str = Field(min_length=1, max_length=60)
    key: Optional[str] = Field(default=None, max_length=30)
    kind: Literal["text", "money", "date", "choice", "many"] = "text"
    text: str = Field(min_length=3, max_length=500)
    options: list[Annotated[str, Field(max_length=80)]] = Field(default=[], max_length=15)


class NewAsk(BaseModel):
    sender: str = Field(default="", max_length=80)
    project: str = Field(default="", max_length=120)
    lang: Literal["en", "hi", "te"] = "en"
    questions: list[Question] = Field(min_length=1, max_length=40)
    own: list[Annotated[str, Field(max_length=500)]] = Field(default=[], max_length=60)  # lines the website has no ready translation for


class Given(BaseModel):
    id: str = Field(max_length=60)
    picks: list[str] = Field(default=[], max_length=15)
    text: str = Field(default="", max_length=1000)
    unsure: bool = False


class Answers(BaseModel):
    name: str = Field(max_length=200)
    lang: Literal["en", "hi", "te"] = "en"
    answers: list[Given] = Field(max_length=41)


class Key(BaseModel):
    key: str = Field(max_length=100)


@router.post("/asks")
def new_ask(b: NewAsk, r: Request):
    limit("link:" + client_ip(r), 30)
    if len({q.id for q in b.questions}) != len(b.questions):
        raise HTTPException(400, "Two questions have the same id.")
    return db.create_ask(b.model_dump_json())


def _get(token: str) -> dict:
    a = db.read_ask(token)
    if not a:
        raise HTTPException(404, "This link does not exist or has expired.")
    return a


@router.get("/asks/{token}")
def get_ask(token: str, r: Request, x_link_key: str = Header(default="")):
    limit("read:" + client_ip(r), 120)
    a = _get(token)
    out = {"payload": None if a["status"] == "withdrawn" else json.loads(a["payload"]), "status": a["status"]}
    if a["answers"] and x_link_key and db.owns(a["key_hash"], x_link_key):
        out |= json.loads(a["answers"])  # name, lang and answers
    return out


@router.post("/asks/{token}/answer")
def answer_ask(token: str, b: Answers, r: Request):
    limit("answer:" + client_ip(r), 20)
    a = _get(token)
    if a["status"] == "withdrawn":
        raise HTTPException(409, "This link was replaced. Ask the sender for the latest one.")
    if a["status"] == "done":
        raise HTTPException(409, "The answers were already sent.")
    if len(b.name.strip()) < 2:
        raise HTTPException(400, "Type your name first.")
    known = {q["id"] for q in json.loads(a["payload"])["questions"]} | {"extra"}  # "extra" is the box for anything else
    given: dict[str, dict] = {}
    for g in b.answers:
        picks = [p.strip()[:120] for p in g.picks if p.strip()]
        if g.id in known and (g.unsure or picks or g.text.strip()):
            given[g.id] = {"id": g.id, "picks": picks, "text": g.text.strip(), "unsure": g.unsure and not picks and not g.text.strip()}
    if not given:
        raise HTTPException(400, "Answer at least one question.")
    saved = db.answer_ask(token, json.dumps({"name": b.name.strip()[:80], "lang": b.lang, "answers": list(given.values())}, ensure_ascii=False))
    if not saved:
        raise HTTPException(409, "The answers were already sent.")
    return {"ok": True, "status": "done"}


@router.post("/asks/{token}/withdraw")
def withdraw_ask(token: str, b: Key):
    now = db.withdraw_ask(token, b.key)
    return {"ok": now == "withdrawn", "status": now}


def _translated(kind: str, token: str, payload: str, lang: str, p: Provider, r: Request) -> dict:
    """The sender's own words in the client's language. Made once for each link and language, then kept."""
    if lang not in LANGS:
        raise HTTPException(404, "That language is not available.")
    limit("read:" + client_ip(r), 120)
    kept = db.read_translation(kind + token, lang)
    if kept is not None:
        return {"texts": json.loads(kept)}
    lines = texts_of(json.loads(payload))
    if not lines:
        return {"texts": {}}
    ai_limit(r)
    try:
        texts = translate(lines, lang, p)
    except Exception as e:  # any provider failure: the page keeps the original wording
        raise HTTPException(502, "Could not translate right now.") from e
    if len(texts) == len(lines):  # a partly failed answer may work next time, so it is not kept
        db.save_translation(kind + token, lang, json.dumps(texts, ensure_ascii=False))
    return {"texts": texts}


@router.get("/asks/{token}/in/{lang}")
def ask_in(token: str, lang: str, r: Request, p: Provider = Depends(get_provider)):
    a = _get(token)
    if a["status"] == "withdrawn":
        raise HTTPException(404, "This link was replaced.")
    return _translated("q", token, a["payload"], lang, p, r)


@router.get("/approvals/{token}/in/{lang}")
def approval_in(token: str, lang: str, r: Request, p: Provider = Depends(get_provider)):
    a = db.read_link(token)
    if not a or a["status"] == "withdrawn":
        raise HTTPException(404, "This link does not exist or has expired.")
    return _translated("a", token, a["payload"], lang, p, r)
