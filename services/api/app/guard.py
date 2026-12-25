"""Limits for a public address: who is calling, how often, and how much they may send."""
import os
import time
from collections import defaultdict, deque

from fastapi import HTTPException, Request
from starlette.responses import JSONResponse

hits: dict[str, deque] = defaultdict(deque)
MAX_BODY, MAX_UPLOAD = 4 * 1024 * 1024, 16 * 1024 * 1024


def client_ip(r: Request) -> str:
    """The caller's address. X-Forwarded-For is never used, because anyone can write it.
    On Render every request passes Cloudflare, which sets CF-Connecting-IP itself."""
    if os.environ.get("RENDER") and r.headers.get("cf-connecting-ip"):
        return r.headers["cf-connecting-ip"].strip()
    return r.client.host if r.client else "?"


def limit(key: str, most: int, seconds: int = 60) -> None:
    """At most this many calls a minute, or in another number of seconds, for one key."""
    key = f"{seconds}|{key}"  # a short limit can never clear the list of a long one
    now = time.monotonic()
    if len(hits) > 5000:
        for k in [k for k, v in hits.items() if not v or now - v[-1] > 3600]:
            del hits[k]
    q = hits[key]
    while q and now - q[0] > seconds:
        q.popleft()
    if len(q) >= most:
        raise HTTPException(429, "Too many tries. Wait a minute and try again." if seconds <= 60 else "Too many tries. Wait an hour and try again.")
    q.append(now)


RATE = int(os.environ.get("RATE_LIMIT_PER_MIN", "20"))
AI_TOTAL = int(os.environ.get("AI_TOTAL_PER_MIN", "60"))


def ai_limit(request: Request) -> None:
    """A limit per visitor, and one for everybody together, so a public demo cannot drain the model quota."""
    limit("ai:" + client_ip(request), RATE)
    limit("ai:everyone", AI_TOTAL)


class BodyLimit:
    """Stops a request that is too large while it arrives, before it is stored or read."""

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            return await self.app(scope, receive, send)
        most = MAX_UPLOAD if scope["path"] in ("/transcribe", "/read") else MAX_BODY
        size = dict(scope["headers"]).get(b"content-length", b"0")
        if not size.isdigit() or int(size) > most:
            return await JSONResponse({"detail": "This is too large to send."}, 413)(scope, receive, send)
        got = 0

        async def counted():
            nonlocal got
            m = await receive()
            got += len(m.get("body", b""))
            if got > most:
                raise HTTPException(413, "This is too large to send.")
            return m

        await self.app(scope, counted, send)
