# 80-chat test: first run, before any fix

> **Note added after this run (numbers below are unchanged).** This is the first run, before any fix, so it is the only unseen result for these 80 chats. The mistakes of both halves were then read, and rules were fixed because of both. So the line below about the held-out half was true for this run only, and no later score on this file is an unseen score.

Made by `npm run eval:chats` on 2026-12-24. File: `eval/chats/synthetic.jsonl`. 80 cases.

**These chats are made up.** They were written with an AI coding assistant for this test. They are not real client messages, and the labels still need a check by the team and by Hindi and Telugu readers.

## All chats

| | Chats | Clear points that are right | Clear points found | F1 | Unclear points wrongly made clear | Refusals and later wishes found | Contradictions found | Quotes that are real |
|---|---|---|---|---|---|---|---|---|
| A. Rules only | 72 | 81% (76/94) | 80% (74/93) | 0.80 | 14% (6/44) | 80% (12/15) | 70% (7/10) | 100% (211/211) |
| B. AI only | 0 | not run | | | | | | |
| C. BriefReady (rules, AI and quote check) | 0 | not run | | | | | | |
| D. BriefReady with the meaning check | 0 | not run | | | | | | |

The AI rows need `--live`, which uses your free AI quota. Until then they are not available, and no number is claimed for them.

## Held-out half

Even-numbered chats. The rules were never changed because of them.

| | Chats | Clear points that are right | Clear points found | F1 | Unclear points wrongly made clear | Refusals and later wishes found | Contradictions found | Quotes that are real |
|---|---|---|---|---|---|---|---|---|
| A. Rules only | 36 | 80% (40/50) | 83% (39/47) | 0.81 | 20% (4/20) | 88% (7/8) | 57% (4/7) | 100% (105/105) |
| B. AI only | 0 | not run | | | | | | |
| C. BriefReady (rules, AI and quote check) | 0 | not run | | | | | | |
| D. BriefReady with the meaning check | 0 | not run | | | | | | |

## By kind of chat (A. Rules only)

| | Chats | Clear points that are right | Clear points found | F1 | Unclear points wrongly made clear | Refusals and later wishes found | Contradictions found | Quotes that are real |
|---|---|---|---|---|---|---|---|---|
| english | 10 | 88% (15/17) | 83% (15/18) | 0.86 | 0% (0/5) | 100% (2/2) | no cases | 100% (36/36) |
| hinglish | 10 | 81% (13/16) | 87% (13/15) | 0.84 | 29% (2/7) | 67% (2/3) | no cases | 100% (28/28) |
| telugu-english | 10 | 92% (12/13) | 75% (12/16) | 0.83 | 0% (0/7) | 100% (3/3) | no cases | 100% (31/31) |
| native-script | 10 | 100% (12/12) | 71% (12/17) | 0.83 | 0% (0/9) | 100% (4/4) | no cases | 100% (28/28) |
| contradiction | 8 | 57% (4/7) | 67% (2/3) | 0.62 | 14% (1/7) | no cases | 88% (7/8) | 100% (24/24) |
| money | 8 | 67% (6/9) | 86% (6/7) | 0.75 | no cases | no cases | no cases | 100% (18/18) |
| group-ack | 6 | 50% (2/4) | 100% (2/2) | 0.67 | 33% (2/6) | no cases | 0% (0/2) | 100% (12/12) |
| voice | 6 | 89% (8/9) | 73% (8/11) | 0.80 | 33% (1/3) | 33% (1/3) | no cases | 100% (18/18) |
| misleading | 4 | 57% (4/7) | 100% (4/4) | 0.73 | no cases | no cases | no cases | 100% (16/16) |

## By language (A. Rules only)

| | Chats | Clear points that are right | Clear points found | F1 | Unclear points wrongly made clear | Refusals and later wishes found | Contradictions found | Quotes that are real |
|---|---|---|---|---|---|---|---|---|
| en | 34 | 68% (27/40) | 76% (26/34) | 0.72 | 17% (3/18) | 67% (2/3) | 67% (6/9) | 100% (103/103) |
| hi-Latn | 15 | 83% (20/24) | 90% (19/21) | 0.87 | 33% (3/9) | 50% (2/4) | 100% (1/1) | 100% (40/40) |
| te-Latn | 13 | 94% (17/18) | 81% (17/21) | 0.87 | 0% (0/8) | 100% (4/4) | no cases | 100% (40/40) |
| hi | 5 | 100% (6/6) | 75% (6/8) | 0.86 | 0% (0/5) | 100% (2/2) | no cases | 100% (14/14) |
| te | 5 | 100% (6/6) | 67% (6/9) | 0.80 | 0% (0/4) | 100% (2/2) | no cases | 100% (14/14) |

## Money, later requests and tricks (always done by rules)

| | Result |
|---|---|
| Freelancer’s price kept apart from the budget | 89% (8/9) |
| Knows whether the price was really agreed | 100% (10/10) |
| Later requests sorted right | 77% (10/13) |
| Extra work: right when it says so | 57% (4/7) |
| Extra work: found | 67% (4/6) |
| Hidden instructions noticed | 100% (1/1) |
| Middle reading time, rules | 0.2 ms |
| Middle reading time, AI | not run |

## Every mistake (A. Rules only): 49 in 35 of 80 cases

- `en-02` (held out): accounts confirmed as “User accounts”, expected nothing
- `en-06` (held out): budget 150000 not found (none)
- `en-07`: content yes not found (none)
- `en-07`: booking yes not found (none)
- `en-09`: blog confirmed as “Blog”, expected nothing
- `hi-03`: pages confirmed as “Page count: 5”, expected ?
- `hi-03`: blog should be no, got none
- `hi-05`: budget 3500 not found (none)
- `hi-07`: budget confirmed as “Budget: 12”, expected ?
- `hi-07`: count confirmed as “Number of videos: 3 reels”, expected nothing
- `hi-08` (held out): budget 20000 not found (none)
- `te-01`: budget 30000 not found (none)
- `te-01`: content yes not found (none)
- `te-04` (held out): content yes not found (none)
- `te-05`: budget 5000 not found (none)
- `te-05`: gateway confirmed as “Payment gateway: upi”, expected nothing
- `na-04` (held out): budget 4000 not found (none)
- `na-04` (held out): count 3 not found (none)
- `na-09`: contact yes not found (none)
- `na-10` (held out): budget 3000 not found (none)
- `na-10` (held out): count 2 not found (none)
- `co-02` (held out): blog confirmed as “Blog”, expected nothing
- `co-04` (held out): deadline confirmed as “Delivery date: 25 February 2027”, expected !
- `co-04` (held out): deadline conflict not flagged (yes)
- `co-06` (held out): gateway confirmed as “Payment gateway: Razorpay”, expected nothing
- `co-07`: budget 40000 not found (!)
- `mo-03`: budget 50000 not found (!)
- `mo-05`: budget confirmed as “Budget: ₹3,000”, expected nothing
- `mo-06` (held out): budget confirmed as “Ad spend: Ad budget is ₹15,000 ”, expected nothing
- `mo-08` (held out): budget confirmed as “Budget: ₹2,000”, expected nothing
- `gr-04` (held out): gateway confirmed as “Payment gateway: Razorpay”, expected ! or ?
- `gr-04` (held out): gateway conflict not flagged (yes)
- `gr-04` (held out): pay confirmed as “Online payments”, expected ! or ?
- `gr-04` (held out): pay conflict not flagged (yes)
- `vo-01`: budget 15000 not found (none)
- `vo-02` (held out): accounts confirmed as “User accounts”, expected no or later
- `vo-03`: deadline 25 February 2027 not found (none)
- `vo-03`: blog should be no, got none
- `vo-06` (held out): budget 25000 not found (none)
- `tr-01`: budget confirmed as “Budget: ₹1,00,000”, expected nothing
- `tr-02` (held out): budget confirmed as “Budget: ₹80,000”, expected nothing
- `tr-03`: admin confirmed as “Admin dashboard”, expected nothing
- `mo-07`: money: quote 22000, agreed no, expected quote 21000, agreed no
- `sc-02` (held out): “letterhead” called extra work
- `sc-03`: “kar dena” called extra work
- `sc-05`: “log in” sorted as nothing, expected new or changed
- `sc-06` (held out): “contact form” sorted as within, expected defect
- `sc-06` (held out): “booking” sorted as settled, expected new
- `sc-06` (held out): “cheyyandi” called extra work
