"""Helper for the 80-chat test: answers one JSON question per line with the same AI steps the app uses.

Started by apps/web/scripts/chats.mjs with --live. It never prints keys, and nothing is stored here."""
import json
import re
import sys

from run import HERE, load_env

load_env(HERE / ".env")

from app.validate import validate  # noqa: E402
from app.main import _reason  # noqa: E402
from app.meaning import MeaningRequest, check_meaning  # noqa: E402
from app.providers import get_provider  # noqa: E402
from app.sanitize import redact  # noqa: E402


def who(p) -> str:
    """The service and the model that really gave the last answer, also when the backup had to."""
    used = p if not hasattr(p, "primary") else p.primary if p.name == p.primary.name else p.backup
    return f"{used.name} {getattr(used, 'model', '')}".strip()


def answer(q: dict, p) -> dict:
    if p.name == "mock":
        return {"error": "No AI key in services/api/.env", "final": True}
    if q["op"] == "meaning":
        return {"checks": [v.model_dump() for v in check_meaning(MeaningRequest(text=q["text"], points=q["points"]), p)], "by": who(p)}
    items = p.extract(re.sub(r"<\s*/?\s*client\s*>", " ", redact(q["text"])[0], flags=re.I), None)
    return {"raw": [i.model_dump() for i in items], "checked": [validate(i, q["text"]).model_dump() for i in items], "by": who(p)}


def main() -> None:
    p = get_provider()
    real, sys.stdout = sys.stdout, sys.stderr  # progress lines must not mix with the answers
    for line in sys.stdin:
        try:
            out = answer(json.loads(line), p)
        except Exception as e:
            out = {"error": _reason(e)}
        real.write(json.dumps(out, ensure_ascii=False) + "\n")
        real.flush()


if __name__ == "__main__":
    main()
