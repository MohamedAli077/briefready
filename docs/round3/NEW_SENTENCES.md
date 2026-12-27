# "Only if", "not any more" and "maybe": tested on new sentences

27 December 2026. Built-in rules only, no AI.

**Why.** An outside review with ChatGPT sent 64 short messages. In 12 of them the rules agreed to something the client had not agreed to, for example "Include a blog unless our editor quits" or "Pehle login bola tha, ab hata do". So we looked at this kind of sentence on its own.

**How.** We wrote short messages in English, Hindi, Telugu and mixed typing, each with what is right, before the rules had seen them. Most are hard on purpose. Every batch was run once and written down. Only then did we fix its mistakes, and write a new batch.

| Batch | Right on the first run |
|---|---|
| First set, before any change | 19 of 54 |
| 1 | 42 of 48 |
| 2 | 31 of 40 |
| 3 | 23 of 30 |
| 4 | 17 of 30 |
| 5, after the first version of the general rule | 17 of 30 |
| 6, after it covered every "not" | 17 of 30 |
| 7, after it asked for a clear wish | **24 of 30** |

**What we learned.** Adding phrase by phrase did not help with new sentences: batch 4 was the worst of the first four. So the app now has a general rule. A wish counts as agreed only when the sentence sounds like a wish and has no word that takes the certainty away. If not, the client is asked. In batch 7, 4 of the 6 mistakes were still a wrong yes. The other two missed something.

**What it costs.** Nothing on our older chats: 94 right, 4 wrong, 2 missed on 72 cases and 68 right, 5 wrong, 1 missed on 40 cases, the same as before. In real use it will sometimes ask when the client was clear.

**What it does not show.** The sentences and the answers are ours, made with an AI coding assistant. They are not real client messages. After the fixes all 361 sentences pass, which only says that known mistakes stay fixed. The fair numbers are the first runs above.

All sentences are in `apps/web/eval/conditions.json`, and `npm test` runs them.
