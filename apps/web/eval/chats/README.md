# The 80-chat test

| File | What it is |
|---|---|
| `synthetic.jsonl` | 80 made-up chats with the right answers written next to them |
| `synthetic.FIRST-RUN.md` | The result before any fix. The only unseen result for these 80 chats |
| `synthetic.RESULTS.md` | The newest result. The chats were already seen, so this shows fixes, not real accuracy |
| `fresh.jsonl` | 20 more made-up chats, first run while the rules were frozen |
| `fresh.FIRST-RUN.md` | Their first result. **The fairest number we have** |
| `fresh.RESULTS.md` | Their newest result, after some mistakes were fixed |
| `synthetic.ai.json` | The AI's saved answers. It exists only after a `--live` run |
| `real.jsonl` | Real chats, shared with consent and made anonymous. Not in the project yet |

Run from `apps/web`:

- `npm run eval:chats` uses the built-in rules only. It is free and needs no internet.
- `npm run eval:chats -- --live` also asks the real AI. It uses your free quota (about 145 calls, two for each of the 72 chats). It saves after every chat, so you can stop and run it again.
- `npm run eval:chats -- --file eval/chats/real.jsonl` scores another file.

## What is honest to say about it

- The 80 chats are **made up**. They were written with an AI coding assistant. They are not client data.
- After the first run, the mistakes in **all** the chats were read and some rules were fixed. The plan was to hold half of them back, but that was not kept. So a later score is not a measure of accuracy on new chats.
- The labels were written by the same assistant and are drafts until teammates check them. Hindi and Telugu need a person who reads them.
- Labels that look wrong are listed here and **not** quietly changed: `sc-02` (a letterhead is extra work too), `hi-07` (3 reels are really stated).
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
