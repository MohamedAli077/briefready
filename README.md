# BriefReady

Live app: <https://briefready-yzpl.onrender.com> (free hosting, so the first visit can take about a minute)

**From a messy client message to a scope the client said yes to.**

Freelancers paste a client's message or WhatsApp chat. BriefReady:

1. **Reads the request** – marks every point as clear, vague or missing, quoting the client's own words.
2. **Asks the client** – ready-to-send questions, ranked by how much they affect price and time.
3. **Gets approval** – one agreement card the client says yes to (by approval link, WhatsApp, Gmail or PDF).
4. **Catches extra work** – compares any new request with the approved scope and drafts the reply.

## Run it on Windows (one click)

Needs [Node.js 20+](https://nodejs.org) and [Python 3.10+](https://python.org) (tick **Add to PATH** when installing).

1. Unzip the folder (or `git clone` it).
2. Double-click **`start.bat`**.
3. First run only: Notepad opens `services\api\.env`. Paste a free Gemini key from
   <https://aistudio.google.com/apikey> after `GEMINI_API_KEY=`, save and close Notepad.
   No key? Just close Notepad – the app still works with its built-in rules.
4. The browser opens <http://localhost:5173>. Click **Take the 60-second tour**.

To stop, close the two black windows.

### Mac / Linux

```bash
cd services/api && python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
cp .env.example .env            # add your key
.venv/bin/python run.py &       # API on :8787
cd ../../apps/web && npm install
echo "VITE_API_URL=http://localhost:8787" > .env && npm run dev
```

## Project layout

```
apps/web/          React + TypeScript (Vite) app – rules engine, UI, tests, eval set
services/api/      FastAPI service – AI (Gemini, Groq backup), accounts, projects and approval links in one SQLite file, tests
docs/              Research notes
start.bat          One-click launcher for Windows
Dockerfile         Website and API as one service on one address
render.yaml        Hosting settings for Render, uses the Dockerfile
```

## Put it online (Render, free)

1. On <https://render.com> choose **New > Blueprint** and pick this repository. It reads `render.yaml`.
2. Paste your own `GEMINI_API_KEY` and, if you have one, `GROQ_API_KEY`. Without keys the built-in rules are used.
3. Open the address Render shows. The website, the API and the approval links all use it.

## Checks

| Where | Command | Result |
|---|---|---|
| `apps/web` | `npm test` | 41 tests pass |
| `apps/web` | `npm run eval` | 43/43 cases, 6/6 change cases, 11/11 WhatsApp cases |
| `services/api` | `.venv\Scripts\python -m pytest` | 42 tests pass |

## Notes

- Sign-in is optional. Accounts, projects and approval links live in `services/api/data/briefready.db`; guests keep projects in the browser. To back up, copy that file.
- Render's free plan sleeps when idle and has no permanent disk. The first visit is slow, and accounts, projects saved to them and approval links are cleared when the service restarts. To keep them, add a disk and set `DATABASE_PATH` to a file on it. Guest projects stay in the visitor's own browser.
- API keys live only in `services/api/.env`, which is never committed. Never share yours.

Built by team FusionFive, with Claude Code as an AI coding assistant.

See [CONTRIBUTING.md](CONTRIBUTING.md) and [CHANGELOG.md](CHANGELOG.md).
