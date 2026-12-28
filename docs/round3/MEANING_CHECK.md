# The meaning check, improved and tested again

27 December 2026. This adds to the [first comparison](AI_EVALUATION_SUMMARY.md), which stays as it was.

**Why.** In the first test the meaning check did not help. It took back 11 points, all of them right, and caught none of the 16 wrong ones. It was only asked "did the client write this?". It did not know what the app uses the point for, so ad money could stand as the budget. And it doubted right points because of their wording.

**What changed.**
- The check is told which decision a point settles, for example "the price the client agrees to pay for this work".
- It answers two questions: do the words say this, and do they settle this decision?
- It knows the fixed wording of the app, such as "Later: blog" and "Excluded: blog".
- A true sentence under the wrong decision stays in the brief, and the decision is open again. The check can still only make a point less certain, never more.

## The test
30 new chats, made up by us: 12 in English, 7 in Hindi and 5 in Telugu typed in English letters, 3 in Hindi script and 3 in Telugu script. Most hold a trap, such as rent, a cousin's price or the day of the wedding.

1. The chats were written before the check was changed.
2. The AI read them once. That gave 115 clear points.
3. Every point was labelled, and 24 wrong points were added by hand, before any check saw them.
4. The old and the new check each answered once about the same 139 points. The new check was adjusted only on older chats, not on these.

| | Old check | New check |
|---|---|---|
| Wrong points the app had made itself, caught | 5 of 8 | **5 of 8** |
| Wrong points added by us, caught | 23 of 24 | **24 of 24** |
| True, but under the wrong decision: noticed | 1 of 7 (asked again) | **7 of 7** (6 moved, 1 asked again) |
| Right points doubted by mistake | 0 of 100 | **0 of 100** |

Counted again on 28 December with the same saved answers and the newer app: still 7 of 7 noticed, now 4 moved and 3 asked again. "Moved" means the point is no longer used for the wrong decision. The other rows are the same.

**What this shows.** The new check is clearly better at one thing: a true sentence under the wrong decision. In the other rows the two are the same, or one point apart. The old check did better here than in the first test, so a good part of this result comes from the chats and not from the change.

**What it missed.** What a sign maker charges was read as the budget, "I sell on Instagram" as a place to publish, and "I ship with Delhivery" as a wish to connect it.

**After this run** we corrected the built-in rules for the mistakes they had made in these chats: wages, a yearly budget, somebody else's price, payment at the counter, a phone version for later, and a place where the client sells today. The table is from before that, and these chats are no longer new for the app.

## What it does not show
- The chats and the labels are ours, made with an AI coding assistant. They are not real client chats, and nobody else has checked the labels.
- The numbers are small. One run of an AI can differ from the next.
- The labels for "true, but under the wrong decision" were written when we already knew what we wanted to improve.
- The check needs the AI. When the free daily limit is used up, it does not run, and the app says how many points were not checked.

## Look at it yourself
Everything is in `apps/web/eval/meaning`: the chats, the points with their labels, and both sets of answers. This counts again without asking an AI:

```
cd apps/web
node scripts/meaning.mjs report before after
```
