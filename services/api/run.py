"""Starts the BriefReady API for local use: loads .env, checks the AI key once, then serves on port 8787.

Run with:  .venv\\Scripts\\python.exe run.py   (start.bat does this for you)
"""
import os
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
PORT = 8787  # its own port, so another project on 8000 cannot get in the way


def load_env(path: Path) -> None:
    """Reads KEY=VALUE lines (comments and blanks ignored). Real environment variables win."""
    if not path.exists():
        return
    for line in path.read_text(encoding="utf-8-sig").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        k, v = k.strip(), v.strip().strip('"').strip("'")
        if v.startswith("paste-your"):  # the example text is no key
            continue
        os.environ.setdefault(k, v)


def main() -> None:
    load_env(HERE / ".env")
    try:
        import uvicorn  # noqa: F401
        from app.main import app
        from app.providers import get_provider
        from app.main import log_ai
    except ImportError as e:
        print(f"\n[!] A Python package is missing ({e.name}). Close this window and run start.bat again.\n")
        sys.exit(1)

    def check_ai() -> None:
        key = os.environ.get("GEMINI_API_KEY", "") or os.environ.get("GROQ_API_KEY", "")
        if not key or key.startswith("paste-your"):
            print("[AI] No AI key in services/api/.env, so the built-in rules are used.")
            log_ai("[AI] No key set")
        else:
            p = get_provider()
            try:
                print(f"[AI] Checking the Gemini key...", flush=True)
                log_ai(f"[AI] Ready. {p.check()}")
            except Exception as e:  # show Google's own reason so the user can fix it
                reason = ""
                resp = getattr(e, "response", None)
                if resp is not None:
                    try:
                        reason = resp.json().get("error", {}).get("message", "")
                    except ValueError:
                        reason = resp.text[:200]
                log_ai(f"[AI] NOT working: {reason or type(e).__name__ + ': ' + str(e)[:200]}")
                print("[AI] The app still runs with built-in rules. Get a key at https://aistudio.google.com/apikey")


    import threading
    threading.Thread(target=check_ai, daemon=True).start()  # never delays the server start

    import uvicorn
    print("[API] Running at http://localhost:8787  (AI check: http://localhost:8787/health/ai)\n", flush=True)
    uvicorn.run(app, host="127.0.0.1", port=PORT, log_level="warning")


if __name__ == "__main__":
    sys.path.insert(0, str(HERE))
    main()
