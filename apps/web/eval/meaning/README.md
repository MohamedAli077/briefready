# Test of the meaning check, 27 December 2026

- `new-chats.jsonl`: 30 made-up chats, written before the check was changed
- `reads.json`: what the AI read in them, once
- `points.json`: every clear point with its label. `right`, `wrong`, or `other` (true, but under the wrong decision). `planted` points were added by us
- `check-before.json`, `check-after.json`: the first answer of the old and the new check

`node scripts/meaning.mjs report before after` counts them again. Results and limits: [MEANING_CHECK.md](../../../../docs/round3/MEANING_CHECK.md)
