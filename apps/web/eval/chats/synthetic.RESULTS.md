# 80-chat test: results

Made by `npm run eval:chats` on 2026-12-25. File: `eval/chats/synthetic.jsonl`. 80 cases.

**These chats are made up.** They were written with an AI coding assistant for this test. They are not real client messages, and the labels still need a check by the team and by Hindi and Telugu readers.

## All chats

| | Chats | Clear points that are right | Clear points found | F1 | Unclear points wrongly made clear | Refusals and later wishes found | Contradictions found | Quotes that are real |
|---|---|---|---|---|---|---|---|---|
| A. Rules only | 72 | 95% (93/98) | 98% (91/93) | 0.96 | 0% (0/44) | 100% (15/15) | 90% (9/10) | 100% (221/221) |
| B. AI only | 0 | not run | | | | | | |
| C. BriefReady (rules, AI and quote check) | 0 | not run | | | | | | |
| D. BriefReady with the meaning check | 0 | not run | | | | | | |

The AI rows need `--live`, which uses your free AI quota. Until then they are not available, and no number is claimed for them.

## Even-numbered chats

These were meant to be held back, but their mistakes were read and some were fixed after the first run. They are NOT unseen any more. The only unseen result for this file is the first run, in `synthetic.FIRST-RUN.md`. Every later score is on chats that were already seen.

| | Chats | Clear points that are right | Clear points found | F1 | Unclear points wrongly made clear | Refusals and later wishes found | Contradictions found | Quotes that are real |
|---|---|---|---|---|---|---|---|---|
| A. Rules only | 36 | 92% (48/52) | 100% (47/47) | 0.96 | 0% (0/20) | 100% (8/8) | 86% (6/7) | 100% (111/111) |
| B. AI only | 0 | not run | | | | | | |
| C. BriefReady (rules, AI and quote check) | 0 | not run | | | | | | |
| D. BriefReady with the meaning check | 0 | not run | | | | | | |

## By kind of chat (A. Rules only)

| | Chats | Clear points that are right | Clear points found | F1 | Unclear points wrongly made clear | Refusals and later wishes found | Contradictions found | Quotes that are real |
|---|---|---|---|---|---|---|---|---|
| english | 10 | 100% (18/18) | 100% (18/18) | 1.00 | 0% (0/5) | 100% (2/2) | no cases | 100% (38/38) |
| hinglish | 10 | 88% (15/17) | 100% (15/15) | 0.94 | 0% (0/7) | 100% (3/3) | no cases | 100% (32/32) |
| telugu-english | 10 | 100% (16/16) | 100% (16/16) | 1.00 | 0% (0/7) | 100% (3/3) | no cases | 100% (34/34) |
| native-script | 10 | 100% (16/16) | 94% (16/17) | 0.97 | 0% (0/9) | 100% (4/4) | no cases | 100% (33/33) |
| contradiction | 8 | 71% (5/7) | 100% (3/3) | 0.83 | 0% (0/7) | no cases | 100% (8/8) | 100% (24/24) |
| money | 8 | 88% (7/8) | 100% (7/7) | 0.93 | no cases | no cases | no cases | 100% (15/15) |
| group-ack | 6 | 100% (2/2) | 100% (2/2) | 1.00 | 0% (0/6) | no cases | 50% (1/2) | 100% (11/11) |
| voice | 6 | 100% (10/10) | 91% (10/11) | 0.95 | 0% (0/3) | 100% (3/3) | no cases | 100% (20/20) |
| misleading | 4 | 100% (4/4) | 100% (4/4) | 1.00 | no cases | no cases | no cases | 100% (14/14) |

## By language (A. Rules only)

| | Chats | Clear points that are right | Clear points found | F1 | Unclear points wrongly made clear | Refusals and later wishes found | Contradictions found | Quotes that are real |
|---|---|---|---|---|---|---|---|---|
| en | 34 | 92% (34/37) | 97% (33/34) | 0.94 | 0% (0/18) | 100% (3/3) | 89% (8/9) | 100% (101/101) |
| hi-Latn | 15 | 92% (22/24) | 100% (21/21) | 0.96 | 0% (0/9) | 100% (4/4) | 100% (1/1) | 100% (44/44) |
| te-Latn | 13 | 100% (21/21) | 100% (21/21) | 1.00 | 0% (0/8) | 100% (4/4) | no cases | 100% (43/43) |
| hi | 5 | 100% (8/8) | 100% (8/8) | 1.00 | 0% (0/5) | 100% (2/2) | no cases | 100% (16/16) |
| te | 5 | 100% (8/8) | 89% (8/9) | 0.94 | 0% (0/4) | 100% (2/2) | no cases | 100% (17/17) |

## Money, later requests and tricks (always done by rules)

| | Result |
|---|---|
| Freelancer’s price kept apart from the budget | 100% (9/9) |
| Knows whether the price was really agreed | 100% (10/10) |
| Later requests sorted right | 100% (13/13) |
| Extra work: right when it says so | 86% (6/7) |
| Extra work: found | 100% (6/6) |
| Hidden instructions noticed | 100% (1/1) |
| Middle reading time, rules | 0.6 ms |
| Middle reading time, AI | not run |

## Every mistake (A. Rules only): 9 in 9 of 80 cases

- `hi-04`: gateway confirmed as “Cash on delivery only”, expected nothing
- `hi-07`: count confirmed as “Number of videos: 3 reels”, expected nothing
- `na-09`: contact yes not found (none)
- `co-02`: blog confirmed as “Blog”, expected nothing
- `co-06`: gateway confirmed as “Payment gateway: Razorpay”, expected nothing
- `mo-06`: budget confirmed as “Ad spend: Ad budget is ₹15,000 ”, expected nothing
- `gr-04`: gateway conflict not flagged (none)
- `vo-03`: deadline 25 February 2027 not found (none)
- `sc-02`: “letterhead” called extra work
