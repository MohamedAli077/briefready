"""Helper for the chat test: answers one JSON question per line with the same AI steps the app uses.

Started by apps/web/scripts/chats.mjs with --live. It never prints keys, and nothing is stored here.
EVAL_READER and EVAL_CHECKER hold the test to one model for reading and one for the meaning check. Then no other
model may step in, and a failed question stays a failed question. Without them the app's own order is used."""
import json
import os
import re
import sys
import time

import httpx

from run import HERE, load_env

load_env(HERE / ".env")

from app.validate import validate  # noqa: E402
from app.main import _reason  # noqa: E402
from app.meaning import MeaningRequest, check_meaning  # noqa: E402
from app.providers import ChainProvider, GeminiProvider, get_provider  # noqa: E402
from app.sanitize import redact  # noqa: E402

READER, CHECKER = os.environ.get("EVAL_READER", ""), os.environ.get("EVAL_CHECKER", "")
calls: list[dict] = []  # every request of the question that is being answered, also the ones that failed


def _sent(r: httpx.Request) -> None:
    m = re.search(r"/models/([^/:]+):", r.url.path)
    calls.append({"service": r.url.host.split(".")[-2], "model": m.group(1) if m else (json.loads(r.content).get("model") if r.content else "list of models"), "at": time.monotonic()})


def _came(r: httpx.Response) -> None:
    r.read()
    c = calls[-1]
    if r.headers.get("x-ratelimit-remaining-requests"):  # only Groq says how many questions are left
        c["left"] = r.headers["x-ratelimit-remaining-requests"] + " of " + r.headers.get("x-ratelimit-limit-requests", "?")
    c.update(status=r.status_code, ms=round((time.monotonic() - c.pop("at")) * 1000))
    try:
        d = r.json()
    except ValueError:
        return
    if r.status_code >= 400:
        t = json.dumps(d)
        g, q = re.search(r'"retryDelay": "([\d.]+)', t), re.search(r"try again in (?:(\d+)m)?([\d.]+)s", t)
        c["retryAfter"] = float(r.headers.get("retry-after") or 0) or (float(g[1]) if g else float(q[1] or 0) * 60 + float(q[2]) if q else 0)
        c["day"] = bool(re.search(r"PerDay|per day", t))
        return
    u = d.get("usageMetadata") or d.get("usage") or {}
    c["in"] = u.get("promptTokenCount", u.get("prompt_tokens"))
    c["out"] = (u.get("candidatesTokenCount") or 0) + (u.get("thoughtsTokenCount") or 0) or u.get("completion_tokens")
    if "total_time" in u:  # only Groq says how long the model itself worked
        c["modelMs"], c["queueMs"] = round(u["total_time"] * 1000), round((u.get("queue_time") or 0) * 1000)
    if d.get("modelVersion"):
        c["version"] = d["modelVersion"]


def who(p) -> str:
    """The service and the model that really gave the last answer, also when the backup had to."""
    used = p if not hasattr(p, "primary") else p.primary if p.name == p.primary.name else p.backup
    return f"{used.name} {getattr(used, 'model', '')}".strip()


def pick(op: str, p):
    """The one model this step is held to, or the app's own order."""
    if not isinstance(p, ChainProvider):
        return p
    if op == "read" and READER:
        g = p.primary
        g.models, g.wait, GeminiProvider._working = [READER], 90, None
        return g
    if op == "meaning" and CHECKER:
        q = p.backup
        q.model, q._models = CHECKER, lambda: [CHECKER]
        return q
    return p


def answer(q: dict, p) -> dict:
    if p.name == "mock":
        return {"error": "No AI key in services/api/.env", "final": True}
    p = pick(q["op"], p)
    if q["op"] == "meaning":
        return {"checks": [v.model_dump() for v in check_meaning(MeaningRequest(text=q["text"], points=q["points"]), p)], "by": who(p)}
    items = p.extract(re.sub(r"<\s*/?\s*client\s*>", " ", redact(q["text"])[0], flags=re.I), None)
    t = time.perf_counter()
    checked = [validate(i, q["text"]).model_dump() for i in items]
    return {"raw": [i.model_dump() for i in items], "checked": checked, "checkMs": round((time.perf_counter() - t) * 1000, 2), "by": who(p)}


def main() -> None:
    p = get_provider()
    for x in {getattr(p, "primary", p), getattr(p, "backup", p)}:
        if hasattr(x, "client"):
            x.client.event_hooks = {"request": [_sent], "response": [_came]}
    real, sys.stdout = sys.stdout, sys.stderr  # progress lines must not mix with the answers
    for line in sys.stdin:
        calls.clear()
        t = time.monotonic()
        try:
            out = answer(json.loads(line), p)
        except Exception as e:
            out = {"error": _reason(e)}
        out["ms"] = round((time.monotonic() - t) * 1000)
        for c in calls:  # no answer at all: a timeout or a broken line
            if "at" in c:
                c.update(status=0, ms=round((time.monotonic() - c.pop("at")) * 1000))
        out["calls"] = calls
        real.write(json.dumps(out, ensure_ascii=False) + "\n")
        real.flush()


if __name__ == "__main__":
    main()
