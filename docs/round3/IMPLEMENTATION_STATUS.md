# Round 3: what is done and what is not

Last change: 28 December 2026. Submission window: 26 December 2026, 23:59 to 29 December 2026, 23:59 IST.

| Where | What is there |
|---|---|
| On GitHub, branches `main` and `round-3` | All of Round 3, with the corrections of the [engineering audit](ENGINEERING_AUDIT.md), the AI comparison and the new home page |
| Live site | Round 3, first put online on 25 December 2026 and updated on 27 and 28 December. On 25 December we tried there with made-up data: reading a message with the AI, an approval link on a phone-sized screen, deleting the project. It keeps its data in a PostgreSQL database, and an approval link still opened after a restart. Accounts were not tried there |

"Verified" means automatic tests pass, or it was tried in a real browser on this computer with **made-up** data. Nobody outside the team has used it yet. The numbers are in [TESTING_REPORT.md](TESTING_REPORT.md).

## The three promises from Round 2

| Promise | State | What is left |
|---|---|---|
| 1. The client answers by link | COMPLETED AND VERIFIED | Use by real clients, on their own phones |
| 2. Meaning check, and a test on 80 chats | COMPLETED AND TESTED. It helps with one kind of mistake | The comparison was run with the real AI on 72 + 17 made-up chats ([short version](AI_EVALUATION_SUMMARY.md)). The check did not improve that result. The check was improved on 27 December and [tested again on 30 new chats](MEANING_CHECK.md) |
| 3. Hindi and Telugu for the client | IMPLEMENTED BUT NOT FULLY VERIFIED | A native reader has to check the wording |

## First priority (P0)

| # | Part | State |
|---|---|---|
| 1, 2 | Starting point and check of what was already there | COMPLETED AND VERIFIED |
| 3 | Storage that survives a restart (PostgreSQL), backup and restore | COMPLETED AND VERIFIED. Works on a local PostgreSQL, and connected on the live site. Backup and restore were tried on the local one only |
| 4 | Full agreement, old approvals never change | COMPLETED AND VERIFIED |
| 5 | Client's budget kept apart from your price | COMPLETED AND VERIFIED |
| 6 | Payments and parts | COMPLETED AND VERIFIED |
| 7 | Extra cost and new date need a yes | COMPLETED AND VERIFIED |
| 8 | Numbered versions | COMPLETED AND VERIFIED |
| 9 | Bug, change or extra work | COMPLETED AND VERIFIED |
| 10 | Private data hidden, voice asks first, links can be cancelled | WORKS, BUT NOT COMPLETE. Voice and links: verified. Hiding works by pattern, and unusual addresses and names can slip through |
| 11 | Test on many chats | PARTIALLY IMPLEMENTED. Rules and AI, made-up chats. Real chats: REQUIRES REAL USER DATA |

## Second priority (P1)

| # | Part | State |
|---|---|---|
| 12 | Late photos and logins move the date, with a yes | COMPLETED AND VERIFIED |
| 13 | "Ok" and "haan" are not a yes to everything | COMPLETED AND VERIFIED |
| 14 | Several people on the client's side | PARTIALLY IMPLEMENTED. One person has the final word. Separate rights for price, design and so on: DEFERRED, it would make a small tool heavy |
| 15 | Later, only if, not | COMPLETED for common wordings. On 14 batches of messages it had not seen, the rules were right in 57% to 88% of each batch, and in 77% of the last seven of these together. Six later batches: 219 of 296 right (74%), 17 with a wrong yes, amount or day; the last three of these 119 of 142. On 28 December 300 more: 255 right, 17 with such a mistake ([how](NEW_SENTENCES.md)) |
| 16, 17, 18 | Warnings before sending, ready or not, risky guesses | COMPLETED AND VERIFIED |
| 19 | Rounds of changes counted | COMPLETED AND VERIFIED |
| 20 | A yes to only a part | COMPLETED AND VERIFIED. Every line can be ticked on its own |
| 21 | Delivered, changes asked, accepted | COMPLETED AND VERIFIED. The client can accept the work by link, item by item, or the freelancer writes it down |
| 22 | Mixed languages | IMPLEMENTED BUT NOT FULLY VERIFIED. Needs native readers, the [sheet](LANGUAGE_REVIEW.md) is ready |
| 23 | Demo project and script | COMPLETED AND VERIFIED |

## Third priority (P2)

| # | Part | State |
|---|---|---|
| 24 | All extra work added up | COMPLETED AND VERIFIED |
| 25 | Hosting, domain, ad money | COMPLETED AND VERIFIED |
| 26 | Upkeep and handover list for each kind of work | COMPLETED AND VERIFIED |
| 27 | Pause, cancel, finish, start again | COMPLETED AND VERIFIED |
| 28 | Project record with dates, and download | COMPLETED AND VERIFIED |
| 29 | Reading pictures and screenshots | DONE for a file that is added with **PDF or photo**. Pictures inside an imported chat are not read, and the app asks |
| 30 | 30 real-life cases | COMPLETED AND VERIFIED, except case 1, which is checked by hand only. See [REAL_WORLD_SCENARIOS.md](REAL_WORLD_SCENARIOS.md) |

## Research and evidence

| Part | State |
|---|---|
| Forms for interviews, tests with clients, consent | REQUIRES REAL USER DATA. The forms are ready and **empty** |
| Labels of the 100 test cases (89 chats and 11 later requests) checked by people | REQUIRES REAL USER DATA |
| Test chats written by people | REQUIRES REAL USER DATA. The empty sheet and the check are ready in `apps/web/eval/human` |
