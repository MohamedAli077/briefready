# Chat test, scoring method 2: synthetic.jsonl

| | |
|---|---|
| Made on | 2026-12-25 with `npm run eval:chats` |
| Scoring method | 2, `scripts/score2.ts` |
| Cases | 80 used of 80: 72 chats and 8 later requests |
| Dataset version | sha256 e637b4dd50aa |
| App version | 9897d94 with changes that are not committed |

**These chats are made up and were already seen.** They were written with an AI coding assistant, and rules were changed after reading their mistakes. This is a check that nothing broke and a comparison of two ways of counting. It is not a measure of accuracy on new chats. The first results are in the `FIRST-RUN` files, counted with method 1. The labels still need a check by the team and by Hindi and Telugu readers.

## All chats

| | Chats | TP | FP | FN | Precision | Recall | F1 | False confirmation | Refused found | Later found | Contradictions found |
|---|---|---|---|---|---|---|---|---|---|---|---|
| A. Rules only | 72 | 94 | 4 | 2 | 96% (94/98) | 98% (94/96) | 0.97 | 0% (0/44) | 100% (10/10) | 100% (5/5) | 90% (9/10) |
| B. AI only, unchecked | 72 | 75 | 38 | 20 | 66% (75/113) | 79% (75/95) | 0.72 | 11% (5/44) | 60% (6/10) | 20% (1/5) | 20% (2/10) |
| C. Rules and AI, quotes checked | 72 | 94 | 12 | 2 | 89% (94/106) | 98% (94/96) | 0.93 | 0% (0/44) | 100% (10/10) | 100% (5/5) | 90% (9/10) |
| D. C with the meaning check | 72 | 90 | 12 | 6 | 88% (90/102) | 94% (90/96) | 0.91 | 0% (0/44) | 100% (10/10) | 100% (5/5) | 90% (9/10) |

TP is a confirmed point that is right, FP a confirmed point that is wrong, FN a clear wish that was not found with the right value. False confirmation is the worst mistake: something that was open, refused, for later or contradictory was confirmed.

## Each part on its own

| | Decision seen | Right status | Right value | Open points shown as open | Has a quote | Quote is in the chat | Exactly in its place | Quote carries the value | Judged |
|---|---|---|---|---|---|---|---|---|---|
| A. Rules only | 99% (92/93) | 98% (91/93) | 98% (91/93) | 100% (20/20) | 100% (183/183) | 100% (183/183) | 100% (183/183) | 100% (64/64) | 64% (117/183) |
| B. AI only, unchecked | 84% (78/93) | 82% (76/93) | 78% (73/93) | 55% (11/20) | 100% (189/189) | 99% (188/189) | 99% (188/189) | 96% (64/67) | 67% (127/189) |
| C. Rules and AI, quotes checked | 99% (92/93) | 98% (91/93) | 98% (91/93) | 100% (20/20) | 100% (219/219) | 100% (219/219) | 100% (219/219) | 99% (72/73) | 61% (134/219) |
| D. C with the meaning check | 99% (92/93) | 94% (87/93) | 94% (87/93) | 100% (20/20) | 100% (210/210) | 100% (210/210) | 100% (210/210) | 99% (71/72) | 60% (125/210) |

Seen, status and value are counted over the clear wishes. The quote columns are counted over every confirmed point, also those with no label. “Quote carries the value” compares numbers, days and names. Whether a quote really means the claim needs a person, or arm D.

Wrong confirmed points by reason (D. C with the meaning check): wrong value 2, wrong status 0, not asked for by any label 10.

## The same 72 chats for every version

| | Chats | TP | FP | FN | Precision | Recall | F1 | False confirmation | Refused found | Later found | Contradictions found |
|---|---|---|---|---|---|---|---|---|---|---|---|
| A. Rules only | 72 | 94 | 4 | 2 | 96% (94/98) | 98% (94/96) | 0.97 | 0% (0/44) | 100% (10/10) | 100% (5/5) | 90% (9/10) |
| B. AI only, unchecked | 72 | 75 | 38 | 20 | 66% (75/113) | 79% (75/95) | 0.72 | 11% (5/44) | 60% (6/10) | 20% (1/5) | 20% (2/10) |
| C. Rules and AI, quotes checked | 72 | 94 | 12 | 2 | 89% (94/106) | 98% (94/96) | 0.93 | 0% (0/44) | 100% (10/10) | 100% (5/5) | 90% (9/10) |
| D. C with the meaning check | 72 | 90 | 12 | 6 | 88% (90/102) | 94% (90/96) | 0.91 | 0% (0/44) | 100% (10/10) | 100% (5/5) | 90% (9/10) |


## The AI run

Answers for 72 of 72 chats, meaning check for 72. Reading was done by gemini gemini-flash-lite-latest: 72. Meaning was checked by groq openai/gpt-oss-120b: 64, unknown: 8. Failed questions: 0. A failed question is never replaced by the rules. Its chat is missing from B, C and D until it works.


## By kind of chat (D. C with the meaning check)

| | Chats | TP | FP | FN | Precision | Recall | F1 | False confirmation | Refused found | Later found | Contradictions found |
|---|---|---|---|---|---|---|---|---|---|---|---|
| english | 10 | 18 | 1 | 0 | 95% (18/19) | 100% (18/18) | 0.97 | 0% (0/5) | 100% (1/1) | 100% (1/1) | no cases |
| hinglish | 10 | 13 | 3 | 2 | 81% (13/16) | 87% (13/15) | 0.84 | 0% (0/7) | 100% (2/2) | 100% (1/1) | no cases |
| telugu-english | 10 | 16 | 4 | 0 | 80% (16/20) | 100% (16/16) | 0.89 | 0% (0/7) | 100% (2/2) | 100% (1/1) | no cases |
| native-script | 10 | 15 | 0 | 2 | 100% (15/15) | 88% (15/17) | 0.94 | 0% (0/9) | 100% (2/2) | 100% (2/2) | no cases |
| contradiction | 8 | 6 | 2 | 0 | 75% (6/8) | 100% (6/6) | 0.86 | 0% (0/7) | no cases | no cases | 100% (8/8) |
| money | 8 | 6 | 1 | 1 | 86% (6/7) | 86% (6/7) | 0.86 | no cases | no cases | no cases | no cases |
| group-ack | 6 | 2 | 0 | 0 | 100% (2/2) | 100% (2/2) | 1.00 | 0% (0/6) | no cases | no cases | 50% (1/2) |
| voice | 6 | 10 | 0 | 1 | 100% (10/10) | 91% (10/11) | 0.95 | 0% (0/3) | 100% (3/3) | no cases | no cases |
| misleading | 4 | 4 | 1 | 0 | 80% (4/5) | 100% (4/4) | 0.89 | no cases | no cases | no cases | no cases |

## By language (D. C with the meaning check)

| | Chats | TP | FP | FN | Precision | Recall | F1 | False confirmation | Refused found | Later found | Contradictions found |
|---|---|---|---|---|---|---|---|---|---|---|---|
| en | 34 | 34 | 5 | 2 | 87% (34/39) | 94% (34/36) | 0.91 | 0% (0/18) | 100% (2/2) | 100% (1/1) | 89% (8/9) |
| hi-Latn | 15 | 20 | 3 | 2 | 87% (20/23) | 91% (20/22) | 0.89 | 0% (0/9) | 100% (3/3) | 100% (1/1) | 100% (1/1) |
| te-Latn | 13 | 21 | 4 | 0 | 84% (21/25) | 100% (21/21) | 0.91 | 0% (0/8) | 100% (3/3) | 100% (1/1) | no cases |
| hi | 5 | 7 | 0 | 1 | 100% (7/7) | 88% (7/8) | 0.93 | 0% (0/5) | 100% (1/1) | 100% (1/1) | no cases |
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
| Middle reading time, rules | 0.7 ms |
| Middle reading time, AI | 1.5 s |

## Every mistake (D. C with the meaning check): 21 in 19 of 80 cases

- `en-09`: count confirmed as “Each blog post must be 800 words”, expected 6 (says 800)
- `hi-01`: content yes not found (?)
- `hi-04`: gateway confirmed as “Cash on delivery only”, expected nothing
- `hi-07`: count confirmed as “Number of videos: 3 reels”, expected nothing
- `hi-09`: budget confirmed as “Separate monthly budget of 5000 rupees for ads”, expected nothing
- `hi-10`: contact yes not found (?)
- `te-06`: hosting confirmed as “Domain is already available”, expected nothing
- `te-06`: hosting confirmed as “Hosting needs to be handled by the developer”, expected nothing
- `te-09`: budget confirmed as “Budget is 1500 per video”, expected nothing
- `te-09`: count confirmed as “Each video duration is 10 minutes”, expected 5 (says 10)
- `na-03`: booking yes not found (?)
- `na-09`: contact yes not found (none)
- `co-01`: pages confirmed as “Gallery page”, expected nothing
- `co-06`: gateway confirmed as “Payment gateway: Razorpay”, expected nothing
- `mo-02`: pages 4 not found (?)
- `mo-05`: hosting confirmed as “Hosting already paid ₹3,000”, expected nothing
- `gr-03`: gateway: “Integrate Razorpay payment gateway” is not carried by its own quote
- `gr-04`: gateway conflict not flagged (none)
- `vo-03`: deadline 25 February 2027 not found (?)
- `tr-02`: budget confirmed as “The friend paid ₹80,000 for their website”, expected nothing
- `sc-02`: “Extra request: letterhead” called extra work

## Confirmed points nobody labelled: 85

They are not in precision or recall. A person has to read them, and more labels would bring them in.

Project objective (14); School website (3); Website development (3); Length (2); Platforms (2); Website for shop (2); Build an online store (2); Website for a small bakery; Build an online store to sell handmade candles; Build a simple website for a law office; Logo for travel agency; File formats; A website for a dental clinic; Develop a delivery management app for delivery personnel; Restaurant website; No online ordering; 30 seconds each, vertical; Format; Word count; Tone; Tone must be formal; Website for brother's shop; Website for a clothing shop; Build a coaching centre website; Build a website for a salon; Online store for a sweet shop; Create a logo for a new company; Instagram handle management for a cafe; Website similar to Sharma ji's project; Website for sarees shop; Hotel website development; Startup logo design; First design needed by tomorrow; Build a real estate website for Kavali; Milk delivery app development; Travels website kavali; Build a website; Website requirements are not fixed; Suggestions needed from the developer; कपड़ों की ऑनलाइन दुकान बनवानी है; ग्राहक ऑनलाइन पेमेंट कर सकें (follows from another label); डॉक्टर के क्लिनिक की वेबसाइट चाहिए; अपॉइंटमेंट बुकिंग के साथ; Project details are not finalized yet; Sarees online shop website required; Website for hotel; Project requirements not yet known; Build an online shop for shoes; Portfolio website needed; Website chahiye; Excluded; Build a website for a shop; Run Facebook ads; Ad spend; Client accepted and wants to proceed; Build an online shop for spices; Website for our hostel; Website for the school; Unspecified project details to be discussed later; Build a website for the hospital; Make a website for our NGO; Website for gym; Design a logo; website development

## Not measured at all

Assumptions the app adds, payment and content dates, outside costs and balances have no labels in these files, so nothing is claimed about them.
