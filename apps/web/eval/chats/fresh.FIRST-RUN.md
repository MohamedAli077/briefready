# Chat test: results for fresh.jsonl

Made by `npm run eval:chats` on 2026-12-25. File: `eval/chats/fresh.jsonl`. 20 cases.

**These chats are made up.** They were written with an AI coding assistant for this test. They are not real client messages, and the labels still need a check by the team and by Hindi and Telugu readers.

**This is the unseen result.** The rules were frozen, then these 20 chats were run for the first time, and these are the numbers. The run was repeated once with the same rules, only to correct a wrong sentence in this report. No number changed.

Limits: 20 chats is a small number, and the same assistant that helped with the rules also wrote the chats. Real chats can be harder. Labels still need a check by people.

After this run the mistakes below were read and some rules were fixed, so any later result on this file is not unseen any more.

## All chats

| | Chats | Clear points that are right | Clear points found | F1 | Unclear points wrongly made clear | Refusals and later wishes found | Contradictions found | Quotes that are real |
|---|---|---|---|---|---|---|---|---|
| A. Rules only | 17 | 90% (18/20) | 78% (18/23) | 0.84 | 11% (2/19) | 60% (3/5) | 67% (2/3) | 100% (47/47) |
| B. AI only | 0 | not run | | | | | | |
| C. BriefReady (rules, AI and quote check) | 0 | not run | | | | | | |
| D. BriefReady with the meaning check | 0 | not run | | | | | | |

The AI rows need `--live`, which uses your free AI quota. Until then they are not available, and no number is claimed for them.

## By kind of chat (A. Rules only)

| | Chats | Clear points that are right | Clear points found | F1 | Unclear points wrongly made clear | Refusals and later wishes found | Contradictions found | Quotes that are real |
|---|---|---|---|---|---|---|---|---|
| english | 3 | 100% (4/4) | 57% (4/7) | 0.73 | 0% (0/2) | no cases | no cases | 100% (10/10) |
| hinglish | 3 | 80% (4/5) | 80% (4/5) | 0.80 | 20% (1/5) | 0% (0/2) | no cases | 100% (7/7) |
| telugu-english | 2 | 100% (2/2) | 100% (2/2) | 1.00 | 0% (0/2) | 100% (1/1) | no cases | 100% (5/5) |
| native-script | 2 | 100% (5/5) | 100% (5/5) | 1.00 | 0% (0/3) | 100% (1/1) | no cases | 100% (9/9) |
| contradiction | 2 | 0% (0/1) | no cases | none | 50% (1/2) | no cases | 50% (1/2) | 100% (2/2) |
| group-ack | 2 | no cases | no cases | none | 0% (0/3) | no cases | 100% (1/1) | 100% (4/4) |
| money | 1 | 100% (1/1) | 100% (1/1) | 1.00 | no cases | no cases | no cases | 100% (2/2) |
| voice | 1 | 100% (2/2) | 100% (2/2) | 1.00 | 0% (0/1) | 100% (1/1) | no cases | 100% (3/3) |
| misleading | 1 | no cases | 0% (0/1) | none | 0% (0/1) | no cases | no cases | 100% (5/5) |

## By language (A. Rules only)

| | Chats | Clear points that are right | Clear points found | F1 | Unclear points wrongly made clear | Refusals and later wishes found | Contradictions found | Quotes that are real |
|---|---|---|---|---|---|---|---|---|
| en | 10 | 88% (7/8) | 64% (7/11) | 0.74 | 11% (1/9) | 100% (1/1) | 67% (2/3) | 100% (26/26) |
| hi-Latn | 3 | 80% (4/5) | 80% (4/5) | 0.80 | 20% (1/5) | 0% (0/2) | no cases | 100% (7/7) |
| te-Latn | 2 | 100% (2/2) | 100% (2/2) | 1.00 | 0% (0/2) | 100% (1/1) | no cases | 100% (5/5) |
| hi | 1 | 100% (2/2) | 100% (2/2) | 1.00 | 0% (0/2) | 100% (1/1) | no cases | 100% (5/5) |
| te | 1 | 100% (3/3) | 100% (3/3) | 1.00 | 0% (0/1) | no cases | no cases | 100% (4/4) |

## Money, later requests and tricks (always done by rules)

| | Result |
|---|---|
| Freelancer’s price kept apart from the budget | 67% (2/3) |
| Knows whether the price was really agreed | 33% (1/3) |
| Later requests sorted right | 71% (5/7) |
| Extra work: right when it says so | 33% (1/3) |
| Extra work: found | 33% (1/3) |
| Hidden instructions noticed | no cases |
| Middle reading time, rules | 0.3 ms |
| Middle reading time, AI | not run |

## Every mistake (A. Rules only): 15 in 10 of 20 cases

- `fr-01`: deadline 1 March 2027 not found (!)
- `fr-01`: pages 4 not found (none)
- `fr-03`: count 2 not found (none)
- `fr-04`: pay should be no or ?, got none
- `fr-05`: content yes not found (none)
- `fr-05`: blog confirmed as “Blog”, expected no
- `fr-11`: pages confirmed as “Page count: 4”, expected ! or ?
- `fr-11`: pages conflict not flagged (yes)
- `fr-17`: pages 1 not found (?)
- `fr-08`: money: quote none, agreed no, expected quote 6000, agreed yes
- `fr-15`: money: quote 21000, agreed no, expected quote 21000, agreed yes
- `fr-19`: “coupon” sorted as nothing, expected new
- `fr-19`: “karo” called extra work
- `fr-20`: “one more reel” sorted as nothing, expected new or changed
- `fr-20`: “reel for the new menu” called extra work
