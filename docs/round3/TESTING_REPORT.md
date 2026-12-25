# Testing report

Run on 25 December 2026, on Windows 11, on the code in this folder. Nothing here was tested on the live site.

## Automatic tests

| What | Result |
|---|---|
| App tests (`npm test`) | 274 of 274 pass |
| Server tests, file database | 66 of 66 pass |
| Server tests, a real PostgreSQL 16 on this computer | 63 pass, 3 skipped because they are only about the file database |
| Older evaluation (`npm run eval`) | 43/43 requests, 6/6 change requests, 11/11 WhatsApp chats |
| Type check and production build | Pass. The app is 208 KB of scripts when sent. A client's link needs only 83 KB |

## How well does it read chats? (built-in rules only, no AI)

All these chats are **made up**. The labels still need a check by people, and by Hindi and Telugu readers.

| Test | Clear points that are right | Clear points found | Unclear points wrongly made clear | Is this a fair test? |
|---|---|---|---|---|
| 80 chats, first run | 81% (76/94) | 80% (74/93) | 14% (6/44) | Yes, not seen before |
| **20 fresh chats, first run** | **90% (18/20)** | **78% (18/23)** | **11% (2/19)** | **Yes, not seen before** |
| 80 chats, now | 95% (93/98) | 98% (91/93) | 0% (0/44) | No, their mistakes were read and fixed |
| 20 fresh chats, now | 96% (22/23) | 96% (22/23) | 0% (0/19) | No, their mistakes were read and fixed |

Use the bold row when you tell people how good it is. 20 chats is a small number.
Money was the weakest part of the fresh run: it knew if a price was really agreed in only 1 of 3 cases. That is fixed and has its own tests now.

Every mistake is listed in `apps/web/eval/chats/*.md`.

**Not run:** AI only, rules with AI, and with the meaning check. The test is ready (`npm run eval:chats -- --live`), but it uses the free AI quota. No number is claimed.

## In a real browser (Chrome, controlled by a script, pictures looked at by eye)

| What | Result |
|---|---|
| 8 pages at 320, 360, 390, 430, 768, 1024, 1366 and 1920 wide and a phone on its side, light and dark (144 checks) | Nothing sticks out sideways. No weak text, tiny text or very small button found by the check |
| The full journey, 32 screens, on a computer and a phone, light and dark. Also at 320 wide, and with motion switched off | Works, no errors on the page. The pictures were looked at by eye |
| Approval slider: half a drag, no name, server not reachable, slow server, second tap while saving | Works. "Approved" is shown only after the server has saved it. The second tap was sent twice before, now fixed |
| 40 fast step changes, 30 fast tab changes, 9 theme changes, resize while a chart draws, zoom 200%, a very long message, a price of ₹9,99,99,999 | Works. Nothing typed is lost |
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
- Safari, Firefox and real phones. Only Chrome, with phone sizes.
- Screen readers. Only keyboard use and labels were looked at.
- Many people at the same time.
- The Hindi and Telugu wording by a native reader.
- Real clients and real freelancers.
