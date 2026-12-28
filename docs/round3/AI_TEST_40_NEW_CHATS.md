# 40 new chats, read by the real AI

> **Note of 28 December 2026.** This page describes the run of 25 December. Two sentences below say too much. "Fixed" means the reported examples: another company's price can still stand as an unsure budget. And "every point shows its source" is true for points from a message. Open points and assumptions of the freelancer may have no quote. Newer results: [new sentences](NEW_SENTENCES.md).

Run on 25 December 2026. **Not finished:** the second AI check has been run for 6 of the 40 chats.

All chats are made up and were written with an AI coding assistant, some of them on purpose to be hard. This is not accuracy on real client chats. The answers were written down before the run (sha256 `3c9df93c5d74`), the scorer was not changed, and neither was the app during the run. Nobody else has checked the answers yet, and no Hindi or Telugu reader has.

## Result

| | Rules only | AI only | BriefReady: rules and AI, quotes checked |
|---|---|---|---|
| Right / wrong / missed | 54 / 14 / 15 | 60 / 23 / 9 | 62 / 15 / 7 |
| Precision: confirmed points that are right | 79% (54/68) | 72% (60/83) | 81% (62/77) |
| Recall: clear wishes that were found | 78% (54/69) | 87% (60/69) | 90% (62/69) |
| Points that must not be confirmed, but were | 42% (10/24) | 25% (6/24) | 33% (8/24) |
| "Later" found | 2 of 2 | 0 of 2 | 2 of 2 |

- Rules and AI together found the most and had the best precision.
- They did **not** win everywhere: the AI alone confirmed fewer points that had to stay open (6 against 8 of 24).
- Rules alone did clearly worse here than on the older chats (96% precision there). Those rules had been corrected after reading the older chats, so the older numbers were too kind.
- 40 chats are few. A few points up or down can be chance.

Reader: `gemini-flash-lite-latest`, which answered as `gemini-3.5-flash-lite`. The live app asks a larger model first when it is available.

## The 15 wrong points, read by hand

The numbers above are not changed by this.

| Kind | Points |
|---|---|
| Really wrong: 10, in 7 chats | A monthly fee taken as the budget (`nw-04`). The day for the first screens taken as the delivery date (`nw-08`). "Leave the blog out" kept the blog, twice (`nw-14`). "1.5 lakh, could be 2 lakh, I have to ask" confirmed (`nw-20`). Payments that depend on a donor confirmed (`nw-25`). "5 page website" with seven named pages not noticed (`nw-26`). A competitor's features taken as the client's wishes, three times (`nw-32`) |
| Read correctly, but the scorer counts the name of the point as wrong: 5 | An advance named as an advance (`nw-02`), "budget not fixed" (`nw-04`), a photo date (`nw-07`), a festival date (`nw-09`), "no account needed" in the AI's own words (`nw-16`) |

This reading was done by the same assistant that wrote the chats.

## Later requests (rules only)

14 of 18 parts were sorted right, and nothing was wrongly called extra work. Missed: "take out the contact form", "the pay button does nothing", "ek photo gallery bhi jod do", "the heading colour is too dark, make it lighter".

## The second AI check

Groq's free plan allows 100 questions a day for this model, and they were used up after 6 chats. In those 6 it took back one point, and that point was wrong (a monthly fee read as the budget). Six chats say nothing reliable. The rest needs another day and the same version of the app.

The same limit counts for the live website when it uses the same key. When it is reached, the second check does not run and the app says how many points were not double-checked.

## Files

`apps/web/eval/chats/round3-new.jsonl` has the chats and answers, `round3-new.FIRST-RUN.md` every table. Any later result on these chats is no longer on unseen chats.

## After the test: what was fixed

Done on the same evening. **The numbers above stay the result of this test.** The rules were changed after reading these chats, so counting the same chats again only shows that the listed mistakes are gone. It is not a new measurement.

Fixed: monthly fees, advances and other people's prices are not the budget; an amount somebody still has to approve stays open; dates for a first screen, a draft or a visit are not the delivery date; "leave the blog out"; wishes that depend on somebody's yes; what a competitor or friend has; a page count that does not match the page names; a short answer such as "5" to "How many pages?"; the four later requests.

The same chats and the same saved AI answers, counted again:

| | Rules only | Rules and AI |
|---|---|---|
| Right / wrong / missed, before | 54 / 14 / 15 | 62 / 15 / 7 |
| Right / wrong / missed, after | 68 / 5 / 1 | 68 / 7 / 1 |
| Later requests sorted right | 14 of 18, now 18 of 18 | rules only |

The 5 that are still counted wrong for the rules are dates that BriefReady names as an event or a step, and the scorer reads every date as the delivery date.

To see if the fixes only fit these sentences, new sentences were tried three more times, with the rules only. The wrong ones were fixed after each round:

| New sentences | Read wrong the first time |
|---|---|
| Second round | 17 of 39 |
| Third round | 13 of 37 |
| Fourth round | 6 of 26 |

They were written to be hard and were read by the same assistant that wrote them. So new wordings will still be read wrong sometimes. That is why every point shows its source and the freelancer checks it before anything is sent.

The fixes have not been run with new answers from the real AI.
