# Chat test, scoring method 2: synthetic.jsonl

| | |
|---|---|
| Made on | 2026-12-25 with `npm run eval:chats` |
| Scoring method | 2, `scripts/score2.ts` |
| Cases | 80 used of 80: 72 chats and 8 later requests |
| Dataset version | sha256 e637b4dd50aa |
| App version | f0c5b1c with changes that are not committed |

**These chats are made up and were already seen.** They were written with an AI coding assistant, and rules were changed after reading their mistakes. This is a check that nothing broke and a comparison of two ways of counting. It is not a measure of accuracy on new chats. The first results are in the `FIRST-RUN` files, counted with method 1. The labels still need a check by the team and by Hindi and Telugu readers.

## All chats

| | Chats | TP | FP | FN | Precision | Recall | F1 | False confirmation | Refused found | Later found | Contradictions found |
|---|---|---|---|---|---|---|---|---|---|---|---|
| A. Rules only | 72 | 94 | 5 | 2 | 95% (94/99) | 98% (94/96) | 0.96 | 2% (1/44) | 100% (10/10) | 100% (5/5) | 80% (8/10) |
| B. AI only, unchecked | not run | | | | | | | | | | |
| C. Rules and AI, quotes checked | not run | | | | | | | | | | |
| D. C with the meaning check | not run | | | | | | | | | | |

TP is a confirmed point that is right, FP a confirmed point that is wrong, FN a clear wish that was not found with the right value. False confirmation is the worst mistake: something that was open, refused, for later or contradictory was confirmed.

## Each part on its own

| | Decision seen | Right status | Right value | Open points shown as open | Has a quote | Quote is in the chat | Exactly in its place | Quote carries the value | Judged |
|---|---|---|---|---|---|---|---|---|---|
| A. Rules only | 99% (92/93) | 98% (91/93) | 98% (91/93) | 100% (20/20) | 100% (184/184) | 100% (184/184) | 100% (184/184) | 98% (64/65) | 64% (118/184) |
| B. AI only, unchecked | not run | | | | | | | | |
| C. Rules and AI, quotes checked | not run | | | | | | | | |
| D. C with the meaning check | not run | | | | | | | | |

Seen, status and value are counted over the clear wishes. The quote columns are counted over every confirmed point, also those with no label. “Quote carries the value” compares numbers, days and names. Whether a quote really means the claim needs a person, or arm D.

Wrong confirmed points by reason (A. Rules only): wrong value 0, wrong status 1, not asked for by any label 4.

**B, C and D have not been run.** They need the real AI and use your quota. No number is claimed for them.

## By kind of chat (A. Rules only)

| | Chats | TP | FP | FN | Precision | Recall | F1 | False confirmation | Refused found | Later found | Contradictions found |
|---|---|---|---|---|---|---|---|---|---|---|---|
| english | 10 | 18 | 0 | 0 | 100% (18/18) | 100% (18/18) | 1.00 | 0% (0/5) | 100% (1/1) | 100% (1/1) | no cases |
| hinglish | 10 | 15 | 2 | 0 | 88% (15/17) | 100% (15/15) | 0.94 | 0% (0/7) | 100% (2/2) | 100% (1/1) | no cases |
| telugu-english | 10 | 16 | 0 | 0 | 100% (16/16) | 100% (16/16) | 1.00 | 0% (0/7) | 100% (2/2) | 100% (1/1) | no cases |
| native-script | 10 | 16 | 0 | 1 | 100% (16/16) | 94% (16/17) | 0.97 | 0% (0/9) | 100% (2/2) | 100% (2/2) | no cases |
| contradiction | 8 | 6 | 3 | 0 | 67% (6/9) | 100% (6/6) | 0.80 | 14% (1/7) | no cases | no cases | 88% (7/8) |
| money | 8 | 7 | 0 | 0 | 100% (7/7) | 100% (7/7) | 1.00 | no cases | no cases | no cases | no cases |
| group-ack | 6 | 2 | 0 | 0 | 100% (2/2) | 100% (2/2) | 1.00 | 0% (0/6) | no cases | no cases | 50% (1/2) |
| voice | 6 | 10 | 0 | 1 | 100% (10/10) | 91% (10/11) | 0.95 | 0% (0/3) | 100% (3/3) | no cases | no cases |
| misleading | 4 | 4 | 0 | 0 | 100% (4/4) | 100% (4/4) | 1.00 | no cases | no cases | no cases | no cases |

## By language (A. Rules only)

| | Chats | TP | FP | FN | Precision | Recall | F1 | False confirmation | Refused found | Later found | Contradictions found |
|---|---|---|---|---|---|---|---|---|---|---|---|
| en | 34 | 35 | 3 | 1 | 92% (35/38) | 97% (35/36) | 0.95 | 6% (1/18) | 100% (2/2) | 100% (1/1) | 78% (7/9) |
| hi-Latn | 15 | 22 | 2 | 0 | 92% (22/24) | 100% (22/22) | 0.96 | 0% (0/9) | 100% (3/3) | 100% (1/1) | 100% (1/1) |
| te-Latn | 13 | 21 | 0 | 0 | 100% (21/21) | 100% (21/21) | 1.00 | 0% (0/8) | 100% (3/3) | 100% (1/1) | no cases |
| hi | 5 | 8 | 0 | 0 | 100% (8/8) | 100% (8/8) | 1.00 | 0% (0/5) | 100% (1/1) | 100% (1/1) | no cases |
| te | 5 | 8 | 0 | 1 | 100% (8/8) | 89% (8/9) | 0.94 | 0% (0/4) | 100% (1/1) | 100% (1/1) | no cases |

## Money, later requests and tricks (always done by rules)

| | Result |
|---|---|
| Freelancer’s last price read right | 100% (9/9) |
| Agreed or not, with the right amount | 100% (10/10) |
| Later requests sorted right | 100% (13/13) |
| Extra work: precision | 86% (6/7) |
| Extra work: recall | 100% (6/6) |
| Requests matched only through their quote | 2 |
| Hidden instructions noticed | 100% (1/1) |
| Middle reading time, rules | 0.3 ms |
| Middle reading time, AI | not run |

## Every mistake (A. Rules only): 10 in 8 of 80 cases

- `hi-04`: gateway confirmed as “Cash on delivery only”, expected nothing
- `hi-07`: count confirmed as “Number of videos: 3 reels”, expected nothing
- `na-09`: contact yes not found (none)
- `co-02`: pages: “7 named pages” is not carried by its own quote
- `co-02`: pages confirmed as “7 named pages”, expected !
- `co-02`: blog confirmed as “Blog”, expected nothing
- `co-06`: gateway confirmed as “Payment gateway: Razorpay”, expected nothing
- `gr-04`: gateway conflict not flagged (none)
- `vo-03`: deadline 25 February 2027 not found (asked as missing)
- `sc-02`: “Extra request: letterhead” called extra work

## Confirmed points nobody labelled: 66

They are not in precision or recall. A person has to read them, and more labels would bring them in.

Project objective (56); Length (2); Platforms (2); File formats; Format; Word count; Tone; Excluded; Ad spend

## Not measured at all

Assumptions the app adds, payment and content dates, outside costs and balances have no labels in these files, so nothing is claimed about them.
