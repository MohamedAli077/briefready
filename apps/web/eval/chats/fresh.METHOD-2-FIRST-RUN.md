# Chat test, scoring method 2: fresh.jsonl

| | |
|---|---|
| Made on | 2026-12-25 with `npm run eval:chats -- --file eval/chats/fresh.jsonl` |
| Scoring method | 2, `scripts/score2.ts` |
| Cases | 20 used of 20: 17 chats and 3 later requests |
| Dataset version | sha256 af7f95fe9a40 |
| App version | f0c5b1c with changes that are not committed |

**These chats are made up and were already seen.** They were written with an AI coding assistant, and rules were changed after reading their mistakes. This is a check that nothing broke and a comparison of two ways of counting. It is not a measure of accuracy on new chats. The first results are in the `FIRST-RUN` files, counted with method 1. The labels still need a check by the team and by Hindi and Telugu readers.

## All chats

| | Chats | TP | FP | FN | Precision | Recall | F1 | False confirmation | Refused found | Later found | Contradictions found |
|---|---|---|---|---|---|---|---|---|---|---|---|
| A. Rules only | 17 | 21 | 2 | 2 | 91% (21/23) | 91% (21/23) | 0.91 | 0% (0/19) | 100% (4/4) | 100% (1/1) | 100% (3/3) |
| B. AI only, unchecked | not run | | | | | | | | | | |
| C. Rules and AI, quotes checked | not run | | | | | | | | | | |
| D. C with the meaning check | not run | | | | | | | | | | |

TP is a confirmed point that is right, FP a confirmed point that is wrong, FN a clear wish that was not found with the right value. False confirmation is the worst mistake: something that was open, refused, for later or contradictory was confirmed.

## Each part on its own

| | Decision seen | Right status | Right value | Open points shown as open | Has a quote | Quote is in the chat | Exactly in its place | Quote carries the value | Judged |
|---|---|---|---|---|---|---|---|---|---|
| A. Rules only | 100% (23/23) | 96% (22/23) | 91% (21/23) | 100% (11/11) | 100% (42/42) | 100% (42/42) | 100% (42/42) | 95% (20/21) | 71% (30/42) |
| B. AI only, unchecked | not run | | | | | | | | |
| C. Rules and AI, quotes checked | not run | | | | | | | | |
| D. C with the meaning check | not run | | | | | | | | |

Seen, status and value are counted over the clear wishes. The quote columns are counted over every confirmed point, also those with no label. “Quote carries the value” compares numbers, days and names. Whether a quote really means the claim needs a person, or arm D.

Wrong confirmed points by reason (A. Rules only): wrong value 1, wrong status 0, not asked for by any label 1.

**B, C and D have not been run.** They need the real AI and use your quota. No number is claimed for them.

## By kind of chat (A. Rules only)

| | Chats | TP | FP | FN | Precision | Recall | F1 | False confirmation | Refused found | Later found | Contradictions found |
|---|---|---|---|---|---|---|---|---|---|---|---|
| english | 3 | 7 | 0 | 0 | 100% (7/7) | 100% (7/7) | 1.00 | 0% (0/2) | no cases | no cases | no cases |
| hinglish | 3 | 4 | 1 | 1 | 80% (4/5) | 80% (4/5) | 0.80 | 0% (0/5) | 100% (2/2) | no cases | no cases |
| telugu-english | 2 | 1 | 1 | 1 | 50% (1/2) | 50% (1/2) | 0.50 | 0% (0/2) | 100% (1/1) | no cases | no cases |
| native-script | 2 | 5 | 0 | 0 | 100% (5/5) | 100% (5/5) | 1.00 | 0% (0/3) | 100% (1/1) | no cases | no cases |
| contradiction | 2 | 0 | 0 | 0 | no cases | no cases | no cases | 0% (0/2) | no cases | no cases | 100% (2/2) |
| group-ack | 2 | 0 | 0 | 0 | no cases | no cases | no cases | 0% (0/3) | no cases | no cases | 100% (1/1) |
| money | 1 | 1 | 0 | 0 | 100% (1/1) | 100% (1/1) | 1.00 | no cases | no cases | no cases | no cases |
| voice | 1 | 2 | 0 | 0 | 100% (2/2) | 100% (2/2) | 1.00 | 0% (0/1) | no cases | 100% (1/1) | no cases |
| misleading | 1 | 1 | 0 | 0 | 100% (1/1) | 100% (1/1) | 1.00 | 0% (0/1) | no cases | no cases | no cases |

## By language (A. Rules only)

| | Chats | TP | FP | FN | Precision | Recall | F1 | False confirmation | Refused found | Later found | Contradictions found |
|---|---|---|---|---|---|---|---|---|---|---|---|
| en | 10 | 11 | 0 | 0 | 100% (11/11) | 100% (11/11) | 1.00 | 0% (0/9) | no cases | 100% (1/1) | 100% (3/3) |
| hi-Latn | 3 | 4 | 1 | 1 | 80% (4/5) | 80% (4/5) | 0.80 | 0% (0/5) | 100% (2/2) | no cases | no cases |
| te-Latn | 2 | 1 | 1 | 1 | 50% (1/2) | 50% (1/2) | 0.50 | 0% (0/2) | 100% (1/1) | no cases | no cases |
| hi | 1 | 2 | 0 | 0 | 100% (2/2) | 100% (2/2) | 1.00 | 0% (0/2) | 100% (1/1) | no cases | no cases |
| te | 1 | 3 | 0 | 0 | 100% (3/3) | 100% (3/3) | 1.00 | 0% (0/1) | no cases | no cases | no cases |

## Money, later requests and tricks (always done by rules)

| | Result |
|---|---|
| Freelancer’s last price read right | 100% (3/3) |
| Agreed or not, with the right amount | 100% (3/3) |
| Later requests sorted right | 100% (7/7) |
| Extra work: precision | 100% (3/3) |
| Extra work: recall | 100% (3/3) |
| Requests matched only through their quote | 0 |
| Hidden instructions noticed | no cases |
| Middle reading time, rules | 0.3 ms |
| Middle reading time, AI | not run |

## Every mistake (A. Rules only): 4 in 4 of 20 cases

- `fr-01`: pages: “4 named pages” is not carried by its own quote
- `fr-04`: gateway confirmed as “Cash on delivery only”, expected nothing
- `fr-05`: content yes not found (asked as missing)
- `fr-07`: budget confirmed as “Budget: 40”, expected 40000 (says no amount)

## Confirmed points nobody labelled: 12

They are not in precision or recall. A person has to read them, and more labels would bring them in.

Project objective (12)

## Not measured at all

Assumptions the app adds, payment and content dates, outside costs and balances have no labels in these files, so nothing is claimed about them.
