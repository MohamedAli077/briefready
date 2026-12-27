# AI evaluation: the short version

*Run on 25 December 2026. The numbers below are from that first run. The same saved answers were counted again twice on 27 December: 17 wrong and 110 right in the [morning](../../apps/web/eval/ai-comparison/REPLAY-2026-12-27.md), 12 wrong and 115 right in the [evening](../../apps/web/eval/ai-comparison/REPLAY-2026-12-27-evening.md). The app was changed after we had read these answers, so the later counts are not a new measure of accuracy.*

**What we tested.** The same chats, read four ways: our rules alone, an AI alone, both together, and the full app with the meaning check.

**Why.** An AI that sounds sure can put a wrong promise into an agreement. We wanted to know if BriefReady stops that, and what it costs.

**How many.** 89 made-up chats (72 + 17) in English, Hindi and Telugu. Our own labels. Both AIs answered for all 89 chats. The 11 later requests in our set of 100 were not part of this.

**Which AI.** Google Gemini 3.5 Flash-Lite read the chats. OpenAI's open model gpt-oss-120b, on Groq, checked the meaning. All inside the free plans.

| Both sets, 89 chats | Rules only | AI only | Rules + AI | Full BriefReady |
|---|---|---|---|---|
| Points that must stay open, but were confirmed (of 63) | 0 | **9** | 0* | 0* |
| Wrong points confirmed, where a label exists | 5 | **47** | 16 | 16 |
| Right among confirmed | 96% (116/121) | 67% (97/144) | 88% (117/133) | 88% (112/128) |
| Clear wishes found | 97% (116/119) | 82% (97/119) | 98% (117/119) | 94% (112/119) |

*Our counting program found none. Reading the full app's answers by hand, we found **one**: "by the end of the month" was confirmed as if it were a clear date.

![Wrong points that were called clear](charts/wrong-confirmations.svg)

**What got better.** Compared with an AI alone, the app confirmed about two thirds fewer wrong points (47 → 16), and 1 of the 9 dangerous ones was left. It also noticed 12 of 13 contradictions. The AI alone noticed 3.

**What did not get better.**
- The **meaning check** took back 11 points, and all 11 were right. It caught none of the 16 wrong ones. It makes the app more careful, not more accurate, on these chats.
- The **rules alone** scored best. But we had corrected them on these chats before, so that is not a fair win.

**So why use the AI at all?** On chats the rules had never seen, it finds more. In the first run on [40 new chats](AI_TEST_40_NEW_CHATS.md) the rules alone found 54 of 69 clear wishes, and rules with AI found 62, with about the same share of right points (79% and 81%). It also reads photos and voice notes, which rules cannot. On the 89 older chats the rules alone were better.

**What we still do not know.** How it does on real chats. The labels were not checked by a second person, or by Hindi and Telugu readers. About a third of the confirmed points have no label. We read those of the full app by hand and found three wrong ones.

## What the team can safely say

1. "On 89 made-up chats, an AI alone confirmed 9 of 63 points that should have stayed open. The automatic count found 0 for the full app, and reading by hand found 1."
2. "With our rules and quote checks around the AI, wrong confirmed points were 16 instead of 47 in the first run. After more fixes, the same saved answers give 12. That last number is not on unseen data. The test does not show which safeguard did how much."
3. "Every point BriefReady confirmed had a quote that is really in the chat: 263 of 263 in the first run, 266 of 266 in the first recount, and 268 of 268 in the latest one. That the quote is there does not prove that it means what the point says."
4. "We tested our own meaning check, and it did not improve the result yet. It would have asked the client 11 extra questions and it caught no mistake. We think we know why, and we publish it. In the latest count of the same saved answers, the full app confirmed 115 right points and 12 wrong ones, and without the meaning check 117 and 12."
5. "These are our own made-up chats. The next step is real chats, labelled by people."

## What not to say

- Not "BriefReady never confirms a wrong point".
- Not "88% accurate" without "on our own made-up chats".
- Not "the meaning check improves accuracy". This test shows the opposite.
- Not "tested with real clients".

All numbers, the disagreements the scorer counted and how to repeat it: [AI_COMPARATIVE_EVALUATION.md](AI_COMPARATIVE_EVALUATION.md).
