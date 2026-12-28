# BriefReady

**From a messy client message to a scope the client said yes to.**

![The home page: a client's message is read, and its words become clear answers](docs/images/home.png)

Live app: <https://briefready-yzpl.onrender.com> (free hosting that sleeps. If the first visit is slow or shows a gateway error, wait a minute and reload once)

**For judges, no account needed:** open the live app and press **Judges: open the demo**. It has nine made-up clients and four things to try: ask what is missing, get a yes, catch extra work, follow the money. The demo stays in your browser and uses the built-in rules. To try the AI, paste a message on the home page instead. Your own projects, the client links and the finances page work without an account too. Only account backups and account settings need a sign-in. The sign-in page shows a demo login (`judge@briefready.demo`, `judge2026`). It opens the same demo and is not a real account.

Freelancers paste a client's message, import a WhatsApp chat, or add a PDF, a photo or a voice note. BriefReady:

1. **Reads the request** – marks the points it finds as clear, vague or missing, with the client's own words where there are any. It asks about many open decisions, and often when somebody else still has to say yes. Some conditions and later changes can be missed or read wrong, so read the draft before you send it.
2. **Asks the client** – questions ranked by how much they affect price and time, sent as a link the client answers by tapping, in English, Hindi or Telugu.
3. **Gets approval** – one agreement with your price, payments and date. The client says yes through a link. You can also send it as a message or a PDF, and note a yes that came another way.
4. **Catches extra work** – suggests if a later request is a bug, a small change or new work. You check it, set the price and the date, and the client can approve it.
5. **Hands it over** – the client accepts the finished work by link, all at once or item by item.

<img src="docs/images/client-page.png" alt="What the client sees on a phone: the extra work, its price, the new date and one slider to say yes" width="260">

This is what the client opens on a phone. No account is needed.

What is new in Round 3, and what is not finished, is in [docs/round3](docs/round3/IMPLEMENTATION_STATUS.md). What was wrong and how it was fixed is in the [engineering audit](docs/round3/ENGINEERING_AUDIT.md).

## Run it on Windows (one click)

Needs [Node.js 20+](https://nodejs.org) and [Python 3.10+](https://python.org) (tick **Add to PATH** when installing).

1. Get the code: `git clone https://github.com/MohamedAli077/briefready.git`, or choose **Code > Download ZIP** and unzip it.
2. Double-click **`start.bat`**.
3. First run only: Notepad opens `services\api\.env`. Paste a free Gemini key from
   <https://aistudio.google.com/apikey> after `GEMINI_API_KEY=`, save and close Notepad.
   No key? Just close Notepad – the app still works with its built-in rules.
4. The browser opens <http://localhost:5173>. Click **Take the tour**.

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
services/api/      FastAPI service – AI (Gemini, Groq backup), accounts, projects and links in SQLite or PostgreSQL, tests
docs/round3/       What is done, tests, limits, going live
start.bat          One-click launcher for Windows
verify.mjs         Runs every check with one command
Dockerfile         Website and API as one service on one address
render.yaml        Hosting settings for Render, uses the Dockerfile
```

## Put it online (Render, free)

1. On <https://render.com> choose **New > Blueprint** and pick this repository. It reads `render.yaml`.
2. Paste your own `GEMINI_API_KEY` and, if you have one, `GROQ_API_KEY`. Without keys the built-in rules are used.
3. For codes by email (a forgotten password, confirming an address) add `BREVO_API_KEY` and `MAIL_FROM` ([how](docs/round3/DEPLOYMENT_CHECKLIST.md)). Without them the app hides these.
4. Open the address Render shows. The website, the API and the approval links all use it.

## Checks

All at once, after the packages are installed: `node verify.mjs` in the main folder. It runs the type check, the website tests, the rule cases, the build and the server tests, and ends with an error when one fails. It does not check code style, the live AI or the pages in a browser.

| Where | Command | Result |
|---|---|---|
| `apps/web` | `npm test` | 3736 tests pass |
| `apps/web` | `npm run eval` | 43/43 cases, 6/6 change cases, 11/11 WhatsApp cases |
| `apps/web` | `npm run eval:chats` | Made-up chats, rules only. First run on 20 unseen chats: 90% of clear points right, 78% found, with an older way of counting. [Details](docs/round3/TESTING_REPORT.md) |
| `apps/web` | `npm run eval:compare` | Rules, AI, both, and the full app on 89 made-up chats, from saved answers of 25 December. [Short version](docs/round3/AI_EVALUATION_SUMMARY.md), [counted again on 27 December](apps/web/eval/ai-comparison/REPLAY-2026-12-27.md) |
| `apps/web` | `npm run eval:cases -- file.csv` | Checks test chats written by people. [How](apps/web/eval/human/README.md) |
| `services/api` | `.venv\Scripts\python -m pytest` | 240 tests pass |

## Notes

- **Read the agreement before you send it.** In the newest outside test 55 of 60 new messages were read right, and 4 had a serious mistake that is fixed since. The mistakes and the open problems are listed in [the results](docs/round3/NEW_SENTENCES.md) and the [known limitations](docs/round3/KNOWN_LIMITATIONS.md).
- Sign-in is optional. On your own computer, accounts, projects and approval links live in a SQLite file, `services/api/data/briefready.db`. The live site uses PostgreSQL. Guests keep projects in the browser. To back up, run `python backup.py save my-backup.json` in `services/api`.
- The live site sleeps when idle, so the first visit is slow. It keeps accounts, projects saved to them and client links in a PostgreSQL database. Your own copy on a free Render plan needs one too, or they are cleared when the service restarts: set `DATABASE_URL` ([how](docs/round3/DEPLOYMENT_CHECKLIST.md)), or add a disk and set `DATABASE_PATH` to a file on it. Guest projects stay in the visitor's own browser.
- API keys stay on the server. On your own computer they come from the environment or from `services/api/.env`, which is never committed. On Render they are set in the service settings. Never share yours.

Built by team FusionFive, with Claude Code as an AI coding assistant. ChatGPT was used for extra reviews and test ideas. The app itself uses Google Gemini and, on Groq, OpenAI's open model gpt-oss-120b.

See [CONTRIBUTING.md](CONTRIBUTING.md) and [CHANGELOG.md](CHANGELOG.md).
