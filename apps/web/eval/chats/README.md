# The 80-chat test

| File | What it is |
|---|---|
| `synthetic.METHOD-2.md`, `fresh.METHOD-2.md` | **The newest results, counted the corrected way** |
| `synthetic.METHOD-2-FIRST-RUN.md`, `fresh.METHOD-2-FIRST-RUN.md` | The first results of the corrected counting, before the app was changed because of them |
| `synthetic.jsonl` | 80 made-up chats with the right answers written next to them |
| `synthetic.FIRST-RUN.md` | The result before any fix. The only unseen result for these 80 chats |
| `synthetic.RESULTS.md` | The last result of the old counting. The chats were already seen, so this shows fixes, not real accuracy |
| `fresh.jsonl` | 20 more made-up chats, first run while the rules were frozen |
| `fresh.FIRST-RUN.md` | Their first result. **The only unseen one we have**, with the old counting |
| `fresh.RESULTS.md` | Their last result with the old counting, after some mistakes were fixed |
| `../ai-comparison/*.answers.json` | The AI's saved answers. `RESULTS.md` next to them has every table |
| `real.jsonl` | Real chats, shared with consent and made anonymous. Not in the project yet |

Run from `apps/web`:

- `npm run eval:chats` uses the built-in rules only. It is free and needs no internet.
- `npm run eval:chats -- --live --tag name` also asks the real AI. It uses your free quota (about 145 questions, two for each of the 72 chats). It saves after every chat, so you can stop and run it again.
- `npm run eval:compare` puts rules, AI, both and the full app side by side, from the saved answers. It asks nothing.
- `npm run eval:chats -- --file eval/chats/real.jsonl` scores another file.
- `npm run eval:chats:v1` counts the old way and shows the result without saving it.
- `npm run eval:cases -- eval/human/mine.csv` checks test chats written by people. See `eval/human/README.md`.

No command writes over a FIRST-RUN file or an old result.

## Two ways of counting

| | Method 1 (`scripts/chat80.ts`) | Method 2 (`scripts/score2.ts`) |
|---|---|---|
| Dates | Day and month only. A wrong year was right | The full date |
| Amounts, numbers, names | Right when the value **or its quote** had the answer | Only the value. The quote is judged apart |
| "Later" and "no" | One number together | One number each |
| Confirmed points without a label | Skipped | Counted and listed by name |
| The same thing twice | Not seen | Not two right answers |

Method 1 is kept so that the old numbers can be checked. The two cannot be compared line by line.

## What is honest to say about it

- The 80 chats are **made up**. They were written with an AI coding assistant. They are not client data.
- After the first run, the mistakes in **all** the chats were read and some rules were fixed. The plan was to hold half of them back, but that was not kept. So a later score is not a measure of accuracy on new chats.
- The labels were written by the same assistant and are drafts until teammates check them. Hindi and Telugu need a person who reads them.
- Labels that look wrong are listed here and **not** quietly changed: `sc-02` (a letterhead is extra work too), `hi-07` (3 reels are really stated), `gr-04` (the two people disagree about online payment, which is noticed, but only one of them names a gateway).
- `mo-06` counts "Ad spend" as a budget because the test looks for the word "budget". The app itself keeps the two apart.

## One line of a file

```json
{"id":"re-01","group":"hinglish","lang":"hi-Latn","type":"website","chat":["R: client line","A: freelancer line"],"want":{"budget":"25000","blog":"no","pages":"?"},"annotation":"draft"}
```

- `chat`: `R` is the client, `A` is the freelancer. Any other name is another person.
- `want`: a value or `"yes"` means clear. `"no"` means refused. `"later"` means later. `"?"` must stay open. `"!"` is a contradiction to flag. A list means any of these is right.
- Decisions you can label: budget, deadline, pages, content, hosting, pay, gateway, accounts, admin, blog, contact, booking, count, platform.
- `quote` is the freelancer's price. `agreed` is `"yes"` or `"no"`.
- `annotation`: `"draft"` until a second person has checked it, then `"checked"`. In a file with "real" in its name, drafts are left out and the report says how many.

## What the numbers mean

- **Clear points that are right**: of the points BriefReady called clear, how many are right.
- **Clear points found**: of the points the client really made clear, how many BriefReady found.
- **Unclear points wrongly made clear**: the worst mistake, because it could become an agreement. Lower is better.
- **Refusals and later wishes found**, **Contradictions found**: how many of them were noticed.
- **Quotes that are real**: the quoted words are in the chat, in that exact place.
- A decision that was not labelled must not be called clear. If it is, it counts as a mistake.
