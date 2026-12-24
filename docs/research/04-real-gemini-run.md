# Real Gemini run

1. `cd services/api`, set `GEMINI_API_KEY` in `.env`, run the API. Set `VITE_API_URL` in `apps/web/.env`.
2. Run the 10 competitor-test messages through the app. Note for each: did it fall back to local rules? did EvidenceGuard downgrade anything? Count unsupported lines after the guard.
3. Report: messages run, items proposed, items downgraded by EvidenceGuard, invented facts left (target 0), and any crashes.
4. Use fresh messages written by people outside the team for at least 5 of the 10, so the numbers are not tuned to our own cases.
