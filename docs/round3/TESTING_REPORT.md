# Testing report

> **Test counts by date.** 25 December: 583 app tests and 111 server tests. 26 December: 1,421 and 218. 27 December, morning: 1,799 and 221. 27 December, afternoon: 2,219 and 230. 27 December, evening: 2,468 and 230, later that evening 2,689 and 230, at night 3,303 and 230. 28 December: 3,361 and 231, then 3,374 and 231, in the afternoon 3,433 and 231, in the evening 3,512 and 239, then 3,532 and 239, then 3,691 and 239, and late in the evening 3,733 and 240, and after the last screen fixes 3,736 and 240, run one after the other. One website test measures time and can fail when the computer is busy with something else. The rest of this page is the report of 25 December. Later results: [RELEASE_REPORT.md](RELEASE_REPORT.md), [MEANING_CHECK.md](MEANING_CHECK.md), [NEW_SENTENCES.md](NEW_SENTENCES.md).

Run on 25 December 2026, on Windows 11, on the code in this folder: commit `9897d94` and the two corrections after it (extra days against a chosen date, and an old price on a changed request). Nothing here was tested on the live site.

## Automatic tests

| What | Result |
|---|---|
| App tests (`npm test`) | 583 of 583 pass. It was 274 before the audit and 500 after it |
| Server tests, file database | 111 of 111 pass. It was 66 |
| Server tests, a real PostgreSQL 16 on this computer | 108 pass, 3 skipped because they are only about the file database |
| Older evaluation (`npm run eval`) | 43/43 requests, 6/6 change requests, 11/11 WhatsApp chats |
| Type check and production build | Pass. The app is about 230 KB of scripts when sent. A client's link needs about 87 KB |

## How well does it read chats? (built-in rules only, no AI)

All these chats are **made up**. The labels still need a check by people, and by Hindi and Telugu readers.

**Counted the old way (method 1).** We found later that it was too generous: it ignored the year of a date, and it accepted a wrong value when the right one was in the quote. These numbers stay as they were recorded.

| Test | Clear points that are right | Clear points found | Unclear points wrongly made clear | Is this a fair test? |
|---|---|---|---|---|
| 80 chats, first run | 81% (76/94) | 80% (74/93) | 14% (6/44) | Yes, not seen before |
| **20 fresh chats, first run** | **90% (18/20)** | **78% (18/23)** | **11% (2/19)** | **Yes, not seen before** |
| 80 chats, now | 95% (93/98) | 98% (91/93) | 0% (0/44) | No, their mistakes were read and fixed |
| 20 fresh chats, now | 96% (22/23) | 96% (22/23) | 0% (0/19) | No, their mistakes were read and fixed |

**Counted the corrected way (method 2).** Every wrong value counts, and nothing is skipped without being listed.

| Test | Right among confirmed | Found | F1 | Wrongly confirmed | Is this a fair test? |
|---|---|---|---|---|---|
| 80 chats, before the audit's fixes | 95% (94/99) | 98% (94/96) | 0.96 | 2% (1/44) | No, already seen |
| 80 chats, now | 96% (94/98) | 98% (94/96) | 0.97 | 0% (0/44) | No, already seen |
| 20 fresh chats, before the audit's fixes | 91% (21/23) | 91% (21/23) | 0.91 | 0% (0/19) | No, already seen |
| 20 fresh chats, now | 96% (22/23) | 96% (22/23) | 0.96 | 0% (0/19) | No, already seen |

The two tables cannot be compared line by line. The first runs cannot be counted again, because the rules of that day were not kept.

Use the bold row when you tell people how good it is, and say that it is from the old counting. 20 chats is a small number.
Money was the weakest part of the fresh run: it knew if a price was really agreed in only 1 of 3 cases. That is fixed and has its own tests now.

Every mistake the scorer counted is listed in `apps/web/eval/chats/*.md`. Reading by hand found one more wrong yes that the scorer did not see.

## With the AI (run on 25 December 2026)

89 made-up chats, already seen. Every chat was answered. The full report is [AI_COMPARATIVE_EVALUATION.md](AI_COMPARATIVE_EVALUATION.md), the short one is [AI_EVALUATION_SUMMARY.md](AI_EVALUATION_SUMMARY.md).

| Both sets | Rules only | AI only | Rules + AI | Full BriefReady |
|---|---|---|---|---|
| Points that must stay open, but were confirmed | 0 of 63 | 9 of 63 | 0 of 63 | 0 of 63, and 1 when read by hand |
| Wrong points confirmed, where a label exists | 5 | 47 | 16 | 16 |
| Right among confirmed | 96% (116/121) | 67% (97/144) | 88% (117/133) | 88% (112/128) |
| Found | 97% (116/119) | 82% (97/119) | 98% (117/119) | 94% (112/119) |

The meaning check did not improve the result: it took back 11 points, all 11 were right. It was improved on 27 December and tested again on 30 new chats: [result](MEANING_CHECK.md).

## In a real browser (Chrome, controlled by a script, pictures looked at by eye)

| What | Result |
|---|---|
| 8 pages at 320, 360, 390, 430, 768, 1024, 1366 and 1920 wide and a phone on its side, light and dark (144 checks) | Nothing sticks out sideways. No weak text, tiny text or very small button found by the check |
| The full journey, 32 screens, on a computer and a phone, light and dark. Also at 320 wide, and with motion switched off | Works, no errors on the page. The pictures were looked at by eye |
| Approval slider: half a drag, no name, server not reachable, slow server, second tap while saving | Works. "Approved" is shown only after the server has saved it. The second tap was sent twice before, now fixed |
| 40 fast step changes, 30 fast tab changes, 9 theme changes, resize while a chart draws, zoom 200%, a very long message, a price of ₹9,99,99,999 | Works. Nothing typed is lost |
| The client's pages (agreement and finished work) at 8 widths and at half a laptop screen, light and dark, in three languages: 108 screens, in Chrome and again in Edge | Nothing sticks out, is cut off or too pale. On small phones the slider covered the word "yes" in Hindi and Telugu, now fixed |
| Finished work accepted with the keyboard only | Works. The chosen button is always visible |
| Seven stories from start to end, A to G, with money, late photos, extra work and three versions | All steps right. They found five faults, all fixed |
| Two tabs, two devices, offline and back, slow server, signing out while saving, a second account (22 checks) | Works. Nothing is lost, and "saved" is only shown when it is |
| Cancel a link while offline | It says that the client may still open it, tries again by itself, and only then says cancelled |
| Extra days, then another date (30 January), then an earlier date. Looked at in the form, the reply, the client's page in three languages, the version history and the PDF | One date and the right number of days everywhere. The old "5 days" is gone |
| A price for a dashboard, then "with analytics", then "with OTP and PDF export" | The price is taken out and asked again. A "!", a spelling or "Hi … Thanks" keeps it. Changed back, the price is back |
| A saved offer, then another change is approved, then the saved one is opened | It is called old and cannot be sent. Checked again, it counts from the new date and price. No version changes |
| The guided tour, on a computer and at phone size | All 8 stops, no errors |
| The steps of the Dockerfile done by hand, then 16 checks | Works, also after a restart. This is not a real Docker build |
| Client link in Telugu and Hindi: open, answer, send | Works |
| Approve on a phone, priced change, approve the change, new version | Works. Totals and dates are right |
| Reload, offline, server down, triple tap, cancelled or wrong link | Works. Nothing typed is lost |
| Emoji, random letters, 12,000 letters, HTML, only spaces, Arabic | No crash |
| Account: sign up, save, open on a second device, restart the server | Both projects are still there (temporary database) |
| Backup and restore | 12 of 12 rows came back. It refuses to write over existing data |
| Password in a message | Warned, hidden, and not in the agreement |
| Voice recording | Asks before the first one is sent. Nothing leaves before the yes |
| Part payment, delivered, accepted, handover, pause, cancel, finish, start again | Works, kept after a reload, and written in the project record |
| Agreement PDF and full brief PDF | Checked by eye. They were unreadable in dark mode before, now fixed |
| Loading time of the production build on this computer | 0.5 seconds until the first text |
| A client's link on a made-slow phone (4 times slower processor, 1.6 Mbit/s) | First text after 1.6 seconds, 148 KB in all. Before the clean-up: 2.2 seconds, 271 KB |
| No AI at all | The whole flow works on the built-in rules |
| AI backup | Gemini did not answer during the test and Groq took over by itself |

## Not tested

- The live site with the new code, and the Docker image.
- Safari, Firefox and real phones. Only Chrome and Edge, which share one engine, with phone sizes set in the browser.
- Screen readers. Only keyboard use and labels were looked at.
- Many people at the same time. Only races between a few answers were tested.
- The Hindi and Telugu wording by a native reader.
- Real clients and real freelancers.
