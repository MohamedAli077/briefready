# Chat test, scoring method 2: round3-new.jsonl

| | |
|---|---|
| Made on | 2026-12-25 with `npm run eval:chats -- --file eval/chats/round3-new.jsonl` |
| Scoring method | 2, `scripts/score2.ts` |
| Cases | 50 used of 50: 40 chats and 10 later requests |
| Dataset version | sha256 3c9df93c5d74 |
| App version | 5f56e4b with changes that are not committed |

**First run on new chats.** They are made up, written with an AI coding assistant. The answers were written down before the run, and no rule was changed between writing them and this result. The labels were not checked by a second person or by a Hindi or Telugu reader. (The runner prints a standard note here about chats that were already seen. It was not true for this run, so this note replaces it. No number was changed.)

## All chats

| | Chats | TP | FP | FN | Precision | Recall | F1 | False confirmation | Refused found | Later found | Contradictions found |
|---|---|---|---|---|---|---|---|---|---|---|---|
| A. Rules only | 40 | 54 | 14 | 15 | 79% (54/68) | 78% (54/69) | 0.79 | 42% (10/24) | 67% (6/9) | 100% (2/2) | 50% (1/2) |
| B. AI only, unchecked | 40 | 60 | 23 | 9 | 72% (60/83) | 87% (60/69) | 0.79 | 25% (6/24) | 78% (7/9) | 0% (0/2) | 50% (1/2) |
| C. Rules and AI, quotes checked | 40 | 62 | 15 | 7 | 81% (62/77) | 90% (62/69) | 0.85 | 33% (8/24) | 78% (7/9) | 100% (2/2) | 50% (1/2) |
| D. C with the meaning check | 6 | 10 | 2 | 1 | 83% (10/12) | 91% (10/11) | 0.87 | 50% (1/2) | no cases | no cases | no cases |

TP is a confirmed point that is right, FP a confirmed point that is wrong, FN a clear wish that was not found with the right value. False confirmation is the worst mistake: something that was open, refused, for later or contradictory was confirmed.

## Each part on its own

| | Decision seen | Right status | Right value | Open points shown as open | Has a quote | Quote is in the chat | Exactly in its place | Quote carries the value | Judged |
|---|---|---|---|---|---|---|---|---|---|
| A. Rules only | 94% (63/67) | 78% (52/67) | 78% (52/67) | 55% (6/11) | 100% (108/108) | 100% (108/108) | 100% (108/108) | 98% (45/46) | 70% (76/108) |
| B. AI only, unchecked | 91% (61/67) | 90% (60/67) | 87% (58/67) | 55% (6/11) | 100% (129/129) | 100% (129/129) | 100% (129/129) | 98% (55/56) | 75% (97/129) |
| C. Rules and AI, quotes checked | 97% (65/67) | 90% (60/67) | 90% (60/67) | 64% (7/11) | 100% (136/136) | 100% (136/136) | 100% (136/136) | 98% (51/52) | 69% (94/136) |
| D. C with the meaning check | 100% (10/10) | 90% (9/10) | 90% (9/10) | 100% (2/2) | 100% (18/18) | 100% (18/18) | 100% (18/18) | 100% (9/9) | 67% (12/18) |

Seen, status and value are counted over the clear wishes. The quote columns are counted over every confirmed point, also those with no label. “Quote carries the value” compares numbers, days and names. Whether a quote really means the claim needs a person, or arm D.

Wrong confirmed points by reason (A. Rules only): wrong value 1, wrong status 10, not asked for by any label 3.

## The same 6 chats for every version

| | Chats | TP | FP | FN | Precision | Recall | F1 | False confirmation | Refused found | Later found | Contradictions found |
|---|---|---|---|---|---|---|---|---|---|---|---|
| A. Rules only | 6 | 8 | 1 | 3 | 89% (8/9) | 73% (8/11) | 0.80 | 50% (1/2) | no cases | no cases | no cases |
| B. AI only, unchecked | 6 | 9 | 7 | 2 | 56% (9/16) | 82% (9/11) | 0.67 | 50% (1/2) | no cases | no cases | no cases |
| C. Rules and AI, quotes checked | 6 | 10 | 3 | 1 | 77% (10/13) | 91% (10/11) | 0.83 | 50% (1/2) | no cases | no cases | no cases |
| D. C with the meaning check | 6 | 10 | 2 | 1 | 83% (10/12) | 91% (10/11) | 0.87 | 50% (1/2) | no cases | no cases | no cases |


## The AI run

Answers for 40 of 40 chats, meaning check for 6. Reading was done by gemini gemini-flash-lite-latest: 40. Meaning was checked by groq openai/gpt-oss-120b: 6, unknown: 34. Failed questions: 1. A failed question is never replaced by the rules. Its chat is missing from B, C and D until it works.

- `nw-07` meaning: 429 Rate limit reached for model `openai/gpt-oss-120b` in organization `org` service tier `on_demand` on requests per day (RPD): Limit 100, Used 100, Requested 1. Please try again in 14m24s. Need more tokens? Upgrade to Dev Tier today at https://console.groq.com/settings/b

## By kind of chat (A. Rules only)

| | Chats | TP | FP | FN | Precision | Recall | F1 | False confirmation | Refused found | Later found | Contradictions found |
|---|---|---|---|---|---|---|---|---|---|---|---|
| money | 6 | 8 | 1 | 3 | 89% (8/9) | 73% (8/11) | 0.80 | 50% (1/2) | no cases | no cases | no cases |
| dates | 6 | 8 | 3 | 1 | 73% (8/11) | 89% (8/9) | 0.80 | 100% (2/2) | no cases | no cases | no cases |
| negation | 6 | 9 | 3 | 2 | 75% (9/12) | 82% (9/11) | 0.78 | 50% (3/6) | 50% (3/6) | no cases | no cases |
| open | 7 | 5 | 3 | 2 | 63% (5/8) | 71% (5/7) | 0.67 | 33% (3/9) | no cases | 100% (2/2) | no cases |
| conflict | 5 | 5 | 1 | 2 | 83% (5/6) | 71% (5/7) | 0.77 | 50% (1/2) | no cases | no cases | 50% (1/2) |
| roles | 5 | 7 | 3 | 5 | 70% (7/10) | 58% (7/12) | 0.64 | no cases | no cases | no cases | no cases |
| script | 5 | 12 | 0 | 0 | 100% (12/12) | 100% (12/12) | 1.00 | 0% (0/3) | 100% (3/3) | no cases | no cases |

## By language (A. Rules only)

| | Chats | TP | FP | FN | Precision | Recall | F1 | False confirmation | Refused found | Later found | Contradictions found |
|---|---|---|---|---|---|---|---|---|---|---|---|
| en | 28 | 34 | 14 | 11 | 71% (34/48) | 76% (34/45) | 0.73 | 63% (10/16) | 25% (1/4) | no cases | 50% (1/2) |
| hi-Latn | 6 | 10 | 0 | 3 | 100% (10/10) | 77% (10/13) | 0.87 | 0% (0/4) | 100% (2/2) | 100% (1/1) | no cases |
| te-Latn | 3 | 5 | 0 | 1 | 100% (5/5) | 83% (5/6) | 0.91 | 0% (0/2) | 100% (1/1) | 100% (1/1) | no cases |
| hi | 2 | 4 | 0 | 0 | 100% (4/4) | 100% (4/4) | 1.00 | 0% (0/1) | 100% (1/1) | no cases | no cases |
| te | 1 | 1 | 0 | 0 | 100% (1/1) | 100% (1/1) | 1.00 | 0% (0/1) | 100% (1/1) | no cases | no cases |

## Money, later requests and tricks (always done by rules)

| | Result |
|---|---|
| Freelancer’s last price read right | no cases |
| Agreed or not, with the right amount | no cases |
| Later requests sorted right | 78% (14/18) |
| Extra work: precision | 100% (8/8) |
| Extra work: recall | 89% (8/9) |
| Requests matched only through their quote | 0 |
| Hidden instructions noticed | 100% (1/1) |
| Middle reading time, rules | 0.3 ms |
| Middle reading time, AI | 1.7 s |

## Every mistake (A. Rules only): 34 in 26 of 50 cases

- `nw-01`: pages 6 not found (asked as missing)
- `nw-02`: budget 60000 not found (asked as missing)
- `nw-04`: budget confirmed as “Budget: ₹2,000”, expected ?
- `nw-06`: budget 5500 not found (asked as missing)
- `nw-07`: deadline confirmed as “Date along the way: By 8 March 2027 I will send you all the project photos”, expected 30 March 2027 (is a content date, not the delivery date)
- `nw-08`: deadline confirmed as “Delivery date: 5 February 2027”, expected ?
- `nw-09`: deadline confirmed as “Event date: 21 March 2027”, expected ?
- `nw-11`: content yes not found (asked as missing)
- `nw-14`: blog confirmed as “Blog”, expected no
- `nw-15`: booking yes not found (none)
- `nw-16`: accounts confirmed as “User accounts”, expected no
- `nw-17`: booking yes not found (none)
- `nw-18`: accounts confirmed as “User accounts”, expected no
- `nw-20`: budget confirmed as “Budget: 1.5 lakh”, expected ? or !
- `nw-21`: blog confirmed as “Blog”, expected ?
- `nw-22`: gateway cash on delivery not found (none)
- `nw-25`: pages 4 not found (?, !)
- `nw-25`: pay confirmed as “Online payments”, expected ?
- `nw-26`: pages: “7 named pages” is not carried by its own quote
- `nw-26`: pages confirmed as “7 named pages”, expected !
- `nw-27`: budget 32000 not found (!)
- `nw-27`: booking yes not found (none)
- `nw-31`: content yes not found (asked as missing)
- `nw-31`: hosting yes not found (asked as missing)
- `nw-32`: budget 18000 not found (asked as missing)
- `nw-32`: pay confirmed as “Online payments”, expected nothing
- `nw-32`: accounts confirmed as “User accounts”, expected nothing
- `nw-32`: blog confirmed as “Blog”, expected nothing
- `nw-34`: budget 12000 not found (asked as missing)
- `nw-34`: content yes not found (asked as missing)
- `nc-01`: “contact form” sorted as within, expected removed
- `nc-02`: “pay” sorted as nothing, expected defect
- `nc-04`: “gallery” sorted as nothing, expected new
- `nc-07`: “heading” sorted as nothing, expected revision

## Confirmed points nobody labelled: 32

They are not in precision or recall. A person has to read them, and more labels would bring them in.

Project objective (31); Online payments (follows from another label)

## Not measured at all

Assumptions the app adds, payment and content dates, outside costs and balances have no labels in these files, so nothing is claimed about them.
