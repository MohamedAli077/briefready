# Chat test: results for fresh.jsonl

Made by `npm run eval:chats` on 2026-12-25. File: `eval/chats/fresh.jsonl`. 20 cases.

**These chats are made up.** They were written with an AI coding assistant for this test. They are not real client messages, and the labels still need a check by the team and by Hindi and Telugu readers.

## All chats

| | Chats | Clear points that are right | Clear points found | F1 | Unclear points wrongly made clear | Refusals and later wishes found | Contradictions found | Quotes that are real |
|---|---|---|---|---|---|---|---|---|
| A. Rules only | 17 | 96% (22/23) | 96% (22/23) | 0.96 | 0% (0/19) | 100% (5/5) | 100% (3/3) | 100% (51/51) |
| B. AI only | 0 | not run | | | | | | |
| C. BriefReady (rules, AI and quote check) | 0 | not run | | | | | | |
| D. BriefReady with the meaning check | 0 | not run | | | | | | |

The AI rows need `--live`, which uses your free AI quota. Until then they are not available, and no number is claimed for them.

## By kind of chat (A. Rules only)

| | Chats | Clear points that are right | Clear points found | F1 | Unclear points wrongly made clear | Refusals and later wishes found | Contradictions found | Quotes that are real |
|---|---|---|---|---|---|---|---|---|
| english | 3 | 100% (7/7) | 100% (7/7) | 1.00 | 0% (0/2) | no cases | no cases | 100% (11/11) |
| hinglish | 3 | 80% (4/5) | 80% (4/5) | 0.80 | 0% (0/5) | 100% (2/2) | no cases | 100% (9/9) |
| telugu-english | 2 | 100% (2/2) | 100% (2/2) | 1.00 | 0% (0/2) | 100% (1/1) | no cases | 100% (5/5) |
| native-script | 2 | 100% (5/5) | 100% (5/5) | 1.00 | 0% (0/3) | 100% (1/1) | no cases | 100% (9/9) |
| contradiction | 2 | no cases | no cases | none | 0% (0/2) | no cases | 100% (2/2) | 100% (3/3) |
| group-ack | 2 | no cases | no cases | none | 0% (0/3) | no cases | 100% (1/1) | 100% (4/4) |
| money | 1 | 100% (1/1) | 100% (1/1) | 1.00 | no cases | no cases | no cases | 100% (2/2) |
| voice | 1 | 100% (2/2) | 100% (2/2) | 1.00 | 0% (0/1) | 100% (1/1) | no cases | 100% (3/3) |
| misleading | 1 | 100% (1/1) | 100% (1/1) | 1.00 | 0% (0/1) | no cases | no cases | 100% (5/5) |

## By language (A. Rules only)

| | Chats | Clear points that are right | Clear points found | F1 | Unclear points wrongly made clear | Refusals and later wishes found | Contradictions found | Quotes that are real |
|---|---|---|---|---|---|---|---|---|
| en | 10 | 100% (11/11) | 100% (11/11) | 1.00 | 0% (0/9) | 100% (1/1) | 100% (3/3) | 100% (28/28) |
| hi-Latn | 3 | 80% (4/5) | 80% (4/5) | 0.80 | 0% (0/5) | 100% (2/2) | no cases | 100% (9/9) |
| te-Latn | 2 | 100% (2/2) | 100% (2/2) | 1.00 | 0% (0/2) | 100% (1/1) | no cases | 100% (5/5) |
| hi | 1 | 100% (2/2) | 100% (2/2) | 1.00 | 0% (0/2) | 100% (1/1) | no cases | 100% (5/5) |
| te | 1 | 100% (3/3) | 100% (3/3) | 1.00 | 0% (0/1) | no cases | no cases | 100% (4/4) |

## Money, later requests and tricks (always done by rules)

| | Result |
|---|---|
| Freelancer’s price kept apart from the budget | 100% (3/3) |
| Knows whether the price was really agreed | 100% (3/3) |
| Later requests sorted right | 100% (7/7) |
| Extra work: right when it says so | 100% (3/3) |
| Extra work: found | 100% (3/3) |
| Hidden instructions noticed | no cases |
| Middle reading time, rules | 0.9 ms |
| Middle reading time, AI | not run |

## Every mistake (A. Rules only): 2 in 2 of 20 cases

- `fr-04`: gateway confirmed as “Cash on delivery only”, expected nothing
- `fr-05`: content yes not found (none)
