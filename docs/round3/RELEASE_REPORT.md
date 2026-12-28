# Release report, Round 3

> **Note of 28 December 2026.** This page describes 26 December. Points from a message can show the client's words. Open points and assumptions may have no quote. For today see the [known limitations](KNOWN_LIMITATIONS.md) and the [newest results](NEW_SENTENCES.md).

Written on 26 December 2026, before the Round 3 window opened. These changes were made on a local copy and were not online at that time. They went online on 27 December. The numbers below are those of 26 December.

## Changed in this last correction round
1. Money sent together with a file ("I sent my logo along with ₹8,500") is not read as the budget.
2. A day for the client's own material ("Full album by 4 April") is not confirmed as the delivery day. When the launch depends on somebody's yes, the launch day is a question.
3. "₹30,000 per month including ₹6,000 for ads" gives a budget of ₹30,000, with ₹6,000 of it for ads.
4. "Tell me which login to share" does not add user accounts to the website.
5. More everyday Telugu ways to say that money was sent are not read as the budget.
6. "I want UPI on the site and I sent your deposit via Paytm": the website gets UPI.

Small and safe corrections in the same places: old and new colours in one sentence, more kinds of files, "do not launch before" a day, hosting and domain handled by two people, and four rare inputs where the demo and the server differed.

## Changed after the freeze, on the same day
A teammate's language report led to ordinary messages that gave a wrong confirmed point, which is one of the reasons the freeze allows.
- "Login nhi chahiye" and "Login vaddhu" confirmed user accounts. The app now knows the common spellings of "no" and "want" in all its rules.
- "Payment option vaddu, payment already chesanu" confirmed online payments.
- "40k bola tha lekin 35k mein ho jayega kya?" confirmed a budget of 40k. It is a question now.
- "Blog nahi hatana" (do not remove it) was read as "no blog". An old budget followed by a new one now gives the new one.
- "main nhi" could be hidden from the AI as if "nhi" were a name.

The first 43 test sentences were written before the fix, and 28 of them failed. One expected answer was then corrected, because it went against a rule the app already had: "40k mein kar do" is an offer, so it stays a question. About 65 more sentences were tried afterwards, and the mistakes found there were fixed too. All of these were written by us, so they are regression tests and not a measure of accuracy.

## Checks
| Check | Result |
|---|---|
| Types, `npx tsc --noEmit` | passes |
| Web tests, `npx vitest run` | 1421 pass |
| Server tests, `python -m pytest -q` | 218 pass |
| Production build | passes, with a warning that one file is larger than 500 KB |
| Rule cases, `npm run eval` | 43 of 43 |
| Labelled chats, rules only | same as before: 94 right, 4 wrong, 2 missed (72 cases), and 68 right, 5 wrong, 1 missed (40 cases) |
| Fixed release set, `eval/release/fixed-set.json` | 16 of 27 failed before the corrections, 0 of 27 after |
| Demo in Chrome | questions, approval, extra work, part payments, finished work (a part, then all of it), and the name kept apart |

The fixed release set holds ten chats written with ChatGPT, as an extra reviewer, and 17 single messages. The expected answers were written before the code was changed. One of them was a mistake of ours and was corrected, also before the code was changed: "₹38,000 for the whole site" is a total. These cases are **regression tests now**. They say that known mistakes stay fixed. They do not measure how often the app is right on new chats.

## Left as it is, on purpose
- When one message gives a day for the photos and a day for the launch, the app can also ask which day is the delivery day. It asks too much here, but confirms nothing wrong.
- "UPI and Razorpay both, I will pay you in cash" misses the two ways to pay. Rare wording.
- Two clients with the same name are added together in Finances.
- One JavaScript file is larger than 500 KB. Splitting it now would be a risk without a clear gain.
- Unusual sentences will still be missed. The freelancer can see the client's words next to every point and correct it.

## To check by hand
- After going online: open the live site, sign in, open one project, and make one real client link.
- The live AI was not part of these checks. They cover the built-in rules.
- Hindi and Telugu wording should be read by a person who speaks them.
- Nobody outside the team has tried this version yet.

## Freeze
From here on only these are changed: lost data, wrong money sums, broken sign-in, broken approval links, a broken demo, a wrong confirmed point in an ordinary chat, or a failed deployment.
