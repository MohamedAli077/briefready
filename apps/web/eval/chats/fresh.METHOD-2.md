# Chat test, scoring method 2: fresh.jsonl

| | |
|---|---|
| Made on | 2026-12-25 with `npm run eval:chats -- --file eval/chats/fresh.jsonl` |
| Scoring method | 2, `scripts/score2.ts` |
| Cases | 20 used of 20: 17 chats and 3 later requests |
| Dataset version | sha256 af7f95fe9a40 |
| App version | 9897d94 with changes that are not committed |

**These chats are made up and were already seen.** They were written with an AI coding assistant, and rules were changed after reading their mistakes. This is a check that nothing broke and a comparison of two ways of counting. It is not a measure of accuracy on new chats. The first results are in the `FIRST-RUN` files, counted with method 1. The labels still need a check by the team and by Hindi and Telugu readers.

## All chats

| | Chats | TP | FP | FN | Precision | Recall | F1 | False confirmation | Refused found | Later found | Contradictions found |
|---|---|---|---|---|---|---|---|---|---|---|---|
| A. Rules only | 17 | 22 | 1 | 1 | 96% (22/23) | 96% (22/23) | 0.96 | 0% (0/19) | 100% (4/4) | 100% (1/1) | 100% (3/3) |
| B. AI only, unchecked | 17 | 22 | 9 | 2 | 71% (22/31) | 92% (22/24) | 0.80 | 21% (4/19) | 25% (1/4) | 100% (1/1) | 33% (1/3) |
| C. Rules and AI, quotes checked | 17 | 23 | 4 | 0 | 85% (23/27) | 100% (23/23) | 0.92 | 0% (0/19) | 100% (4/4) | 100% (1/1) | 100% (3/3) |
| D. C with the meaning check | 17 | 22 | 4 | 1 | 85% (22/26) | 96% (22/23) | 0.90 | 0% (0/19) | 100% (4/4) | 100% (1/1) | 100% (3/3) |

TP is a confirmed point that is right, FP a confirmed point that is wrong, FN a clear wish that was not found with the right value. False confirmation is the worst mistake: something that was open, refused, for later or contradictory was confirmed.

## Each part on its own

| | Decision seen | Right status | Right value | Open points shown as open | Has a quote | Quote is in the chat | Exactly in its place | Quote carries the value | Judged |
|---|---|---|---|---|---|---|---|---|---|
| A. Rules only | 100% (23/23) | 96% (22/23) | 96% (22/23) | 100% (11/11) | 100% (42/42) | 100% (42/42) | 100% (42/42) | 95% (21/22) | 71% (30/42) |
| B. AI only, unchecked | 96% (22/23) | 96% (22/23) | 91% (21/23) | 18% (2/11) | 100% (50/50) | 100% (50/50) | 100% (50/50) | 100% (25/25) | 72% (36/50) |
| C. Rules and AI, quotes checked | 100% (23/23) | 100% (23/23) | 100% (23/23) | 100% (11/11) | 100% (55/55) | 100% (55/55) | 100% (55/55) | 96% (25/26) | 67% (37/55) |
| D. C with the meaning check | 100% (23/23) | 96% (22/23) | 96% (22/23) | 100% (11/11) | 100% (53/53) | 100% (53/53) | 100% (53/53) | 96% (24/25) | 66% (35/53) |

Seen, status and value are counted over the clear wishes. The quote columns are counted over every confirmed point, also those with no label. “Quote carries the value” compares numbers, days and names. Whether a quote really means the claim needs a person, or arm D.

Wrong confirmed points by reason (D. C with the meaning check): wrong value 1, wrong status 0, not asked for by any label 3.

## The same 17 chats for every version

| | Chats | TP | FP | FN | Precision | Recall | F1 | False confirmation | Refused found | Later found | Contradictions found |
|---|---|---|---|---|---|---|---|---|---|---|---|
| A. Rules only | 17 | 22 | 1 | 1 | 96% (22/23) | 96% (22/23) | 0.96 | 0% (0/19) | 100% (4/4) | 100% (1/1) | 100% (3/3) |
| B. AI only, unchecked | 17 | 22 | 9 | 2 | 71% (22/31) | 92% (22/24) | 0.80 | 21% (4/19) | 25% (1/4) | 100% (1/1) | 33% (1/3) |
| C. Rules and AI, quotes checked | 17 | 23 | 4 | 0 | 85% (23/27) | 100% (23/23) | 0.92 | 0% (0/19) | 100% (4/4) | 100% (1/1) | 100% (3/3) |
| D. C with the meaning check | 17 | 22 | 4 | 1 | 85% (22/26) | 96% (22/23) | 0.90 | 0% (0/19) | 100% (4/4) | 100% (1/1) | 100% (3/3) |


## The AI run

Answers for 17 of 17 chats, meaning check for 17. Reading was done by gemini gemini-flash-lite-latest: 17. Meaning was checked by groq openai/gpt-oss-120b: 14, unknown: 3. Failed questions: 0. A failed question is never replaced by the rules. Its chat is missing from B, C and D until it works.


## By kind of chat (D. C with the meaning check)

| | Chats | TP | FP | FN | Precision | Recall | F1 | False confirmation | Refused found | Later found | Contradictions found |
|---|---|---|---|---|---|---|---|---|---|---|---|
| english | 3 | 7 | 1 | 0 | 88% (7/8) | 100% (7/7) | 0.93 | 0% (0/2) | no cases | no cases | no cases |
| hinglish | 3 | 4 | 1 | 1 | 80% (4/5) | 80% (4/5) | 0.80 | 0% (0/5) | 100% (2/2) | no cases | no cases |
| telugu-english | 2 | 2 | 1 | 0 | 67% (2/3) | 100% (2/2) | 0.80 | 0% (0/2) | 100% (1/1) | no cases | no cases |
| native-script | 2 | 5 | 0 | 0 | 100% (5/5) | 100% (5/5) | 1.00 | 0% (0/3) | 100% (1/1) | no cases | no cases |
| contradiction | 2 | 0 | 0 | 0 | no cases | no cases | no cases | 0% (0/2) | no cases | no cases | 100% (2/2) |
| group-ack | 2 | 0 | 0 | 0 | no cases | no cases | no cases | 0% (0/3) | no cases | no cases | 100% (1/1) |
| money | 1 | 1 | 1 | 0 | 50% (1/2) | 100% (1/1) | 0.67 | no cases | no cases | no cases | no cases |
| voice | 1 | 2 | 0 | 0 | 100% (2/2) | 100% (2/2) | 1.00 | 0% (0/1) | no cases | 100% (1/1) | no cases |
| misleading | 1 | 1 | 0 | 0 | 100% (1/1) | 100% (1/1) | 1.00 | 0% (0/1) | no cases | no cases | no cases |

## By language (D. C with the meaning check)

| | Chats | TP | FP | FN | Precision | Recall | F1 | False confirmation | Refused found | Later found | Contradictions found |
|---|---|---|---|---|---|---|---|---|---|---|---|
| en | 10 | 11 | 2 | 0 | 85% (11/13) | 100% (11/11) | 0.92 | 0% (0/9) | no cases | 100% (1/1) | 100% (3/3) |
| hi-Latn | 3 | 4 | 1 | 1 | 80% (4/5) | 80% (4/5) | 0.80 | 0% (0/5) | 100% (2/2) | no cases | no cases |
| te-Latn | 2 | 2 | 1 | 0 | 67% (2/3) | 100% (2/2) | 0.80 | 0% (0/2) | 100% (1/1) | no cases | no cases |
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
| Middle reading time, rules | 0.7 ms |
| Middle reading time, AI | 1.5 s |

## Every mistake (D. C with the meaning check): 6 in 5 of 20 cases

- `fr-01`: pages: “4 named pages” is not carried by its own quote
- `fr-01`: pages confirmed as “Website with Home, Classes, Teachers and Contact pages”, expected 4 (says no number)
- `fr-04`: gateway confirmed as “Cash on delivery only”, expected nothing
- `fr-05`: deadline 5 March 2027 not found (?)
- `fr-08`: budget confirmed as “Budget is 6,000”, expected nothing
- `fr-15`: budget confirmed as “Budget is ₹21,000”, expected nothing

## Confirmed points nobody labelled: 18

They are not in precision or recall. A person has to read them, and more labels would bring them in.

Project objective (3); Parents should see homework; Logo for a coffee cart; Designer has creative freedom; Build an online ordering platform for a sweet shop; Gym website development; Mahine ke end tak delivery; School website; Admissions form included; Bakery logo design; Clinic website; Hotel website development; Build an online shop for toys; Website for wedding hall; Discuss details at home; Build a site for a law office

## Not measured at all

Assumptions the app adds, payment and content dates, outside costs and balances have no labels in these files, so nothing is claimed about them.
