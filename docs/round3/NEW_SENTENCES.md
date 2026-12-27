# "Only if", "not any more" and "maybe": tested on new sentences

27 December 2026. Built-in rules only, no AI.

**Why.** Two outside reviews with AI tools sent short, hard messages. In the first, 12 of 64 were agreed to although the client had not agreed, for example "Include a blog unless our editor quits". In the second, 11 of 60 were a wrong yes, most of them in Hindi and Telugu, for example "लॉगिन की बात वापस लेता हूँ" (I take the login back). So we looked at this kind of sentence on its own.

**How.** We wrote messages in English, Hindi, Telugu and mixed typing, each with what is right, before the rules had seen them. Every batch was run once and the result written down. Only then did we fix its mistakes, and write a new batch.

## First runs

| Batch | Kind | Right on the first run |
|---|---|---|
| First set, before any change | short, hard | 19 of 54 |
| 1 | short, hard | 42 of 48 |
| 2 | short, hard | 31 of 40 |
| 3 | short, hard | 23 of 30 |
| 4 | short, hard | 17 of 30 |
| 5, after the first version of the general rule | short, hard | 17 of 30 |
| 6 | short, hard | 17 of 30 |
| 7, after it asked for a clear wish | short, hard | 24 of 30 |
| 8, after one grammar for Hindi, Telugu and mixed typing | short, hard | 44 of 52 |
| 9 | short, hard | 40 of 50 |
| 10 | half of them clear, everyday wishes | 42 of 48 |
| 11 | short, hard | 33 of 50 |
| 12 | short, hard | 41 of 50 |
| 13 | longer everyday messages, several decisions each | 24 of 38 |
| 14 | longer everyday messages | 23 of 34 |

Batches 8 to 14 together: 247 of 322 right (77%). 32 of the 322 (10%) had a wrong yes or a wrong amount. The other mistakes were a question too many or a wish that was missed. In a longer message everything has to be right, so one missed gallery makes the whole message count as wrong.

The first outputs of batches 8 to 14 are kept in [first-runs-2026-12-27.md](../../apps/web/eval/first-runs-2026-12-27.md). For the first set and batches 1 to 7 we only wrote down the totals, so those rows are the team's own log and cannot be counted again. The groups of batches 1 and 3 in the file have two and three sentences more than the first run had.

Two expected answers were changed after a run. "Sumaru 30 velu" (around 30 thousand, batch 11) was expected to be a question, and is now an approximate budget, as it already was in English. It still counts as a mistake in the table. One "not now" about online payments from the second outside review now passes as "later", because the reviewer only asked that it is not agreed.

## What changed because of it

- A wish counts as agreed only when the sentence sounds like a wish and has no word that takes the certainty away. If not, the client is asked.
- Hindi, Telugu and mixed typing are read with one grammar: what is wanted, refused, taken back, for later, tied to a condition or not sure. The last word about each feature counts.
- "18 se 22 hazaar" is a range and a question, not a budget of ₹18. "30k bola tha, ab 24k hai" is 24k. "50 nahi, 40 hazaar" is 40.
- The AI alone cannot turn such a question back into a yes.

## What it costs

On two older sets the counts did not change: 94 right, 4 wrong, 2 missed on 72 chats, and 68 right, 5 wrong, 1 missed on 40 chats. Those counts do not measure questions that were not needed. In real use the app will sometimes ask when the client was clear.

## What it does not show

The sentences and the answers are ours, made with an AI coding assistant. They are not real client messages, and native readers have not checked them. The file has 743 rows with 727 different messages, and all pass now. That only says that known mistakes stay fixed. The fair numbers are the first runs above.

All sentences are in `apps/web/eval/conditions.json`, and `npm test` runs them. "Asked" passes only when a real question reaches the freelancer, and a delivery day must be exactly the right day.
