# Engineering audit

> **A report of 25 December 2026, kept as it was.** Later changes are not in it: Round 3 went online on 25 December and was updated on 27 December. For today's state see [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md).

25 December 2026, Windows 11. Checked on the code in this folder: commit `f0c5b1c` on branch `round-3`, plus the changes of this audit, which are in the commit after it. Both are only on this computer.

Everything here was tried on one computer with **made-up** data. Nothing was tried on the live site, which at that time still ran the Round 2 version.

## Contents
1. [Summary](#summary)
2. [Each issue](#each-issue)
3. [More faults found on the way](#more-faults-found-on-the-way)
4. [What must happen before…](#what-must-happen-before)

---

# Summary

**1. Before the changes** (`f0c5b1c`): type check and build pass, 274 app tests, 66 server tests, older evaluation 43/43, 6/6 and 11/11, 80-chat test with the old counting 95% (93/98) and 98% (91/93). All green, and still 20 of the 24 reported issues were real gaps. The tests did not look there.

**After the changes:** 500 app tests, 111 server tests on SQLite, 108 on a local PostgreSQL 16 (3 skipped, they are only about the file database), type check, build, older evaluation unchanged at 43/43, 6/6 and 11/11.

**2. Confirmed faults:** issues 1 to 10, 12, 13, 14, 18, 20 and 24. Issues 11 and 17 were missing features. Parts of 21 and 23 were gaps.

**3. Not faults:** the four AI modes of issue 16 were already kept apart, and the storage code of issue 22 already worked. One final decision maker (issue 19) was already there. Parts of issue 6 were already right: a budget never became a price, and declined or open changes never touched the total.

**4. Critical faults corrected:** a payment date could vanish from an agreement. A credit left a payment plan that did not add up. An unreadable amount kept the old one silently. An old estimate could be sent for a new request. A guessed currency could be agreed to. A link could be called cancelled while it still worked. Two offers for one version could both get a yes. An old PDF changed when a name changed. A long message could freeze the server.

**5. Critical faults left in this code:** none known. On the **live site** two are still there, because it runs the older version: the message that can freeze the server, and "₹2 lakh" read as ₹2.

**6. Money:** 71 tests, one of them with 300 random projects. After any order of events the plan adds up to the total, or the app says that it does not and stops the link and the PDF.

**7. Approvals:** the database itself allows only one yes for each version. 22 race and cancel tests pass on both databases. On the server before the fix, 19 of the first 21 failed.

**8. Counting method:** corrected and called method 2. Years count, a right quote no longer hides a wrong value, and every confirmed point is either judged or listed by name.

**9. Results with method 2, built-in rules only, made-up chats that were already seen:**

| | Right among confirmed | Found | F1 | Wrongly confirmed |
|---|---|---|---|---|
| 80 chats, before the fixes | 95% (94/99) | 98% (94/96) | 0.96 | 2% (1/44) |
| 80 chats, now | 96% (94/98) | 98% (94/96) | 0.97 | 0% (0/44) |
| 20 chats, before the fixes | 91% (21/23) | 91% (21/23) | 0.91 | 0% (0/19) |
| 20 chats, now | 96% (22/23) | 96% (22/23) | 0.96 | 0% (0/19) |

These are **not** accuracy on new chats. The only unseen result is still the first run of the 20 chats: 90% (18/20) and 78% (18/23), with the old, more generous counting. It cannot be counted again, because the rules of that day were not kept.

**10. Comparison with the AI:** not run during this audit. **It was run later the same day**, see [AI_COMPARATIVE_EVALUATION.md](AI_COMPARATIVE_EVALUATION.md).

**11. Database:** works on SQLite and on a local PostgreSQL 16, with restart, backup and restore. Update, 25 December 2026: the live site has a permanent database now.

**12. Docker:** the image was **never built**. Docker is not installed here. Every step of the Dockerfile was done by hand in a clean folder, on Windows, and the result ran.

**13. Browsers:** Chrome and Edge, controlled by scripts. Both use the same engine. Firefox, Safari and WebKit were not tested.

**14. Phones:** phone sizes in Chrome (320, 360, 390, 430 wide). This is **emulation**, no real phone was used.

**15. Privacy:** see [below](#privacy). Four faults found and fixed.

**16. Files changed:** 65 files changed and 32 new ones. `git show --stat` on the audit's commit lists them. No old backup folder, no user database and no first-run report was touched.

**17. New tests:** 226 in the app, 45 on the server.

**18. Still to set up outside the code:** a permanent database, the deploy itself, an AI test run.

**19. Still needs people:** Hindi and Telugu readers, two people to check the labels of the 100 chats, real chats with permission, real freelancers and clients.

**20. Risks for the submission:** the live site is the old version and forgets links at a restart. The free plan sleeps. All chats are made up. No person outside the team has used it. The work of this audit is only on this computer.

---

# Each issue

Tests are in `apps/web/tests` and `services/api/tests`. "Browser" means Chrome, controlled by a script, with the real app and a scratch database.

### 1. A payment date disappears
- **Severity:** critical
- **Seen:** a payment has a condition and a date, but the agreement shows only the condition.
- **Repeat:** final payment "After final design approval", due 15 January 2027. Open the agreement.
- **Cause:** `agreement.ts` used the date only when the condition was empty.
- **Files:** `approval/agreement.ts`, `Sections.tsx`, `Paper.tsx`, `deal/record.ts`, `deal/After.tsx`
- **Fix:** condition and date are two fields and both are always shown: card, client page, message, PDF, record and versions. If the condition names another day than the date, the link is stopped until one is chosen.
- **Tests:** `stabilise.test.ts` issue 1. Browser: the client page and the PDF show both.
- **Limit:** old agreements that lost the date cannot get it back.
- **Status:** FIXED AND VERIFIED

### 2. A credit makes totals disagree
- **Severity:** critical
- **Seen:** ₹20,000 less ₹5,000 still asked for two payments of ₹10,000.
- **Repeat:** approve ₹20,000 in two halves, then offer a change of -₹5,000.
- **Cause:** only extra charges got a payment line. A credit changed the total and nothing else.
- **Files:** `deal/plan.ts` (new), `deal/orders.ts`, `deal/book.ts`, `deal/Compare.tsx`, `Extra.tsx`
- **Fix:** a credit comes off the last open payment, or off all open payments. The client sees which payment gets smaller. Money that came in never changes. If more came in than the new total, the offer says that this is still open and promises nothing.
- **Tests:** `stabilise.test.ts` issue 2, 14 cases. Browser: a credit below zero is refused.
- **Limit:** paying money back is only written down by hand.
- **Status:** FIXED AND VERIFIED

### 3. An unreadable amount keeps the old one
- **Severity:** critical
- **Seen:** the box shows "abc" in red, but ₹8,000 is still used.
- **Repeat:** type 8000, change it to "abc", make a link.
- **Cause:** the text was in the box, the number was somewhere else, and nobody told the link.
- **Files:** `deal/typing.ts` (new), `deal/TermsEdit.tsx`, `Extra.tsx`, `deal/money.ts`, `App.tsx`
- **Fix:** each amount box reports what it cannot read. While one is unread, the link, the PDF, "approved on a call" and the offer are stopped, with the reason. Your text stays in the box.
- **Tests:** `stabilise.test.ts` issue 3. Browser: link and PDF stopped, text kept.
- **Limit:** none known
- **Status:** FIXED AND VERIFIED

### 4. An old estimate follows a new request
- **Severity:** critical
- **Seen:** ₹8,000 for a dashboard stays when the message becomes one about a contact form.
- **Repeat:** fill in a price in Extra work, then replace the message.
- **Cause:** the estimate was not tied to the request.
- **Files:** `deal/request.ts` (new), `Extra.tsx`
- **Fix:** an estimate belongs to its request, its items and the approved version. Another request puts it aside, and you can say "It still fits". A corrected comma changes nothing.
- **Tests:** `stabilise.test.ts` issue 4. Browser: both cases.
- **Limit:** none known
- **Status:** FIXED AND VERIFIED

### 5. An unnamed currency becomes rupees
- **Severity:** critical
- **Seen:** "My budget is 2,000" became ₹2,000.
- **Repeat:** paste that sentence and set the price from it.
- **Cause:** several places used INR when nothing was said.
- **Files:** `deal/money.ts`, `deal/talk.ts`, `deal/book.ts`, `deal/orders.ts`, `deal/TermsEdit.tsx`, `risk.ts`
- **Fix:** an unnamed currency stays unnamed until you confirm it, and no link can be made before that. Two currencies are never added or compared.
- **Tests:** `stabilise.test.ts` issue 5. Browser: asked, and the link stopped.
- **Limit:** no exchange rates. This is on purpose.
- **Status:** FIXED AND VERIFIED

### 6. All money rules together
- **Severity:** critical
- **Seen:** the brief asked for a check of every calculation.
- **Cause and result:** already right: budget apart from price, declined, withdrawn and open changes. Wrong: let-go and paid-back money, prices "per hour" without hours, an empty price shown as ₹0, credits counted as extra income.
- **Files:** `deal/book.ts`, `deal/plan.ts`, `deal/orders.ts`, `deal/record.ts`
- **Fix:** one place adds the money up, and everything shows that result.
- **Tests:** `stabilise.test.ts` issue 6, with 300 random projects.
- **Limit:** taxes are not worked out.
- **Status:** FIXED AND VERIFIED

### 7. A cancelled link may still work
- **Severity:** critical
- **Seen:** the app said "cancelled" without waiting for the server.
- **Repeat:** go offline, press Cancel.
- **Cause:** the answer of the server was ignored, also when a new link replaced an old one.
- **Files:** `closing.ts` (new), `App.tsx`, `approval/LinkPanel.tsx`, `approval/watch.ts`, `asks/AskPanel.tsx`, server `db.py`, `accounts.py`, `asks.py`
- **Fix:** "cancelled" is shown only when the server says so. Until then: "The client may still be able to open this link", and the app tries again by itself. If the client answered first, that answer counts.
- **Tests:** `closing.test.ts` (12), `test_link_races.py`. Browser: offline, back online, slow server.
- **Limit:** the app tries again only while it is open.
- **Status:** FIXED AND VERIFIED

### 8. Two yeses at the same time
- **Severity:** critical
- **Seen:** two offers for the same version could both be accepted.
- **Repeat:** two offers from version 1, both answered yes in the same moment.
- **Cause:** nothing on the server tied offers for one version together.
- **Files:** server `storage.py` (database step 3), `db.py`, `accounts.py`; `deal/orders.ts`, `App.tsx`
- **Fix:** offers for one version share a group, and the database allows one yes in a group. The others stop working. A late yes to an old version is written down and changes nothing.
- **Tests:** `test_link_races.py` with many answers at once, on both databases. `stabilise.test.ts`. Browser: double tap, reload, second device.
- **Limit:** links made before this change have no group. The app still refuses their late yes.
- **Status:** FIXED AND VERIFIED

### 9. An old agreement changes on paper
- **Severity:** critical
- **Seen:** version 1 printed with today's client name and project name.
- **Repeat:** approve, rename the client, print version 1.
- **Cause:** the PDF took some facts from the project instead of the saved agreement.
- **Files:** `approval/Paper.tsx`, `approval/agreement.ts`, `App.tsx`
- **Fix:** the PDF is made only from what was approved. Very old approvals without a copy say on the paper that they were put together later.
- **Tests:** `history-parts.test.ts` issue 9. Browser: version 1 is the same, letter for letter, after a rename and two new versions.
- **Limit:** see the very old approvals above.
- **Status:** FIXED AND VERIFIED

### 10. A yes to only some points
- **Severity:** high
- **Seen:** only "work", "price" and "date" could be ticked.
- **Cause:** the design knew only these three.
- **Files:** `approval/parts.ts` (new), `approval/ClientPage.tsx`, `approval/LinkPanel.tsx`, server `accounts.py`
- **Fix:** every line can be ticked on its own. The freelancer sees what is agreed and what is open. Ticking everything is not a yes to the whole. The client slides for that.
- **Tests:** `history-parts.test.ts` issue 10, `test_link_races.py`. Browser: done.
- **Limit:** a partial yes never makes a version. A new link is needed.
- **Status:** FIXED AND VERIFIED

### 11. The client accepts the finished work
- **Severity:** medium. A missing feature.
- **Files:** `deal/handin.ts`, `approval/HandinPage.tsx` (both new), `deal/After.tsx`, `App.tsx`, server `accounts.py`
- **Fix:** a link from the Checklist. For each item the client says: I accept it, needs a change, or not there yet, with a note. The checklist shows whether the client said it by link or you wrote it down. It never changes the agreement or the payments.
- **Tests:** `handin.test.ts` (11), `test_handin.py` (20). Browser: 16 checks, also with the keyboard only.
- **Limit:** a typed name is not proof of who it is.
- **Status:** FIXED AND VERIFIED

### 12. The accuracy test ignores the year
- **Severity:** critical for the numbers
- **Seen:** 15 January 2028 counted as 15 January 2027.
- **Cause:** `dayKey` in `chat80.ts` compared day and month only.
- **Files:** `scripts/score2.ts` (new). The old file is kept as it was.
- **Fix:** the full date counts.
- **Tests:** `scorer.test.ts` issue 12
- **Limit:** none known
- **Status:** FIXED AND VERIFIED

### 13. A right quote hides a wrong value
- **Severity:** critical for the numbers
- **Seen:** "₹25,000" with a quote that also has ₹18,000 counted as ₹18,000.
- **Cause:** `sameAs` looked in the value and in the quote together.
- **Files:** `scripts/score2.ts`
- **Fix:** the value is judged alone. The quote has its own four checks.
- **Tests:** `scorer.test.ts` issue 13. Four wrong answers that the old counting accepted are now refused.
- **Limit:** none known
- **Status:** FIXED AND VERIFIED

### 14. What the test does not look at
- **Severity:** high
- **Seen:** points outside the 14 known decisions, doubles and extra claims were skipped without a word.
- **Files:** `scripts/score2.ts`, `scripts/chats.mjs`, `eval/chats/README.md`
- **Fix:** every confirmed point is judged or listed by name. 64% (117 of 183) of the confirmed points in the 80 chats are judged. Most of the others are the project's goal.
- **Tests:** `scorer.test.ts` issue 14
- **Limit:** assumptions, payment dates, outside costs and balances have no labels yet, and the report says so.
- **Status:** PARTIALLY RESOLVED

### 15. Old results stay as they were
- **Severity:** high
- **Fix:** all first-run files and the old results are unchanged, checked by their checksums. New reports have "METHOD-2" in their name, with the method, the data version and the app version. The runner refuses to write over a first run.
- **Files:** `scripts/chats.mjs`, `scripts/chats-v1.mjs` (new)
- **Tests:** checksums before and after
- **Limit:** the 20-chat first run cannot be counted with method 2.
- **Status:** FIXED AND VERIFIED

### 16. Rules, AI, both, and with the meaning check
- **Severity:** high
- **Result:** the four ways were already separate. The runner now also notes which AI model answered, keeps failures, stops after four in a row, and goes on where it stopped.
- **Files:** `scripts/chats.mjs`, `services/api/eval_ai.py`
- **Tests:** during the audit only the rules were run. The AI was asked later the same day: 89 of 89 chats answered, [report](AI_COMPARATIVE_EVALUATION.md)
- **Status:** EVALUATION COMPLETED, on made-up chats

### 17. Test chats written by people
- **Severity:** medium
- **Files:** `eval/human/` (instructions and two empty templates), `scripts/cases.mjs`, `scripts/cases-lib.mjs`
- **Fix:** fill in a sheet, one command checks it. It refuses phone numbers, emails and other private details, doubles and unknown labels. Drafts are not scored. Filled files stay out of git.
- **Tests:** `cases.test.ts` (24)
- **Limit:** no person has written a case yet. The check cannot find every name.
- **Status:** REQUIRES HUMAN VALIDATION

### 18. Hours and time zones
- **Severity:** medium
- **Seen:** "5 PM IST" was lost.
- **Files:** `when.ts`, `analyze.ts`, `questions.ts`, `merge.ts`
- **Fix:** the hour is kept in the client's words. With a place or a zone it is clear. Without one, the app asks which city. Nothing is turned into the time of your computer.
- **Tests:** `real-limits.test.ts` issue 18. Browser: done.
- **Limit:** hours are not converted. The time of an approval is shown in the viewer's own time, without naming the zone.
- **Status:** FIXED AND VERIFIED

### 19. Who may decide what
- **Severity:** low, marked optional
- **Result:** one person can already have the final word. When two people disagree, the app quotes both and asks. It never guesses from a title.
- **Why not more:** separate rights for price, design and delivery need a new screen and new rules for each approval. That is a risk for the parts that must be right now.
- **Status:** DEFERRED WITH REASON

### 20. "Like the picture I sent"
- **Severity:** high
- **Seen:** nothing said that the picture was not read.
- **Files:** `watchouts.ts`, `merge.ts`
- **Fix:** the point stays open and the app asks for the picture and a description, in English, Hindi and Telugu. If the AI describes a picture it never saw, that is left out. No link is ever opened.
- **Tests:** `real-limits.test.ts` issue 20. Browser: done.
- **Limit:** pictures are still not read.
- **Status:** FIXED AND VERIFIED

### 21. Hindi and Telugu
- **Severity:** high
- **Seen:** new lines had no translation.
- **Files:** `lang/words.ts`, `lang/index.ts`, `docs/round3/LANGUAGE_REVIEW.md` (new)
- **Fix:** every line of the client's pages exists in both languages, and a test keeps it so. On small phones the slider covered the word "yes" in Hindi and Telugu. Fixed.
- **Tests:** `words.test.ts` (5). Browser: 108 client screens in three languages.
- **Limit:** **no native reader has checked the wording.** The sheet for them is ready.
- **Status:** REQUIRES HUMAN VALIDATION

### 22. A database that remembers
- **Severity:** critical for the live site
- **Result:** the code already worked on both databases: restart, wrong address, backup, restore, upgrade steps. The live site is not connected to one, so it forgets accounts and links at a restart. The app and `/health` say so.
- **To do:** `DATABASE_URL`, then `REQUIRE_PERSISTENT=1`. See [DEPLOYMENT_CHECKLIST.md](DEPLOYMENT_CHECKLIST.md).
- **Tests:** `test_storage.py` on both databases, and a restart by hand
- **Status:** REQUIRES EXTERNAL CONFIGURATION

### 23. Docker
- **Severity:** high
- **Files:** `Dockerfile`, `.dockerignore`, `services/api/constraints.txt` (new)
- **Fix:** exact versions of all server packages, so the image is the same next month. Keys, databases, logs, backups and tests stay out of it.
- **Tests:** the steps of the Dockerfile done by hand in a clean folder: 16 browser checks passed. The Linux packages exist for Python 3.12.
- **Limit:** **`docker build` was never run.** The image runs as root and has no health check of its own. Render checks `/health`.
- **Status:** FIXED BUT NOT FULLY VERIFIED

### 24. Two tabs, two devices, no internet
- **Severity:** critical
- **Seen:** 7 of the 10 new tests failed on the old code: work done offline could be lost, a deleted project came back, a slow server caused false copies, "saved" was shown when something was not, and a save could land in the next account.
- **Files:** `sync.ts`, `cloud.ts`, `store.ts`, `App.tsx`
- **Fix:** one save at a time for each project, always the newest version. When two devices changed the same project, both versions are kept. Unsent work is sent again by itself. Two tabs follow each other.
- **Tests:** `sync.test.ts` (10). Browser: 22 checks.
- **Limit:** a project deleted on one device comes back if another device still has it with unsent changes. Tested with two sessions, not with many people.
- **Status:** FIXED AND VERIFIED

---

# After the audit: two more corrections

Both were found by a second review and reproduced before they were changed.

- **Extra days next to another date.** 5 days, then 30 January chosen by hand, showed "+5 days" with 30 January. Now the days and the date are two ways to say one thing: filling one empties the other. The number of days is always counted from the two dates, on every page, also for old offers. An earlier date is called earlier. Without an exact agreed date no number is made up. An old offer whose days and date disagree must be checked before it can be sent. Approved versions are not rewritten. `deal/schedule.ts`, `tests/schedule.test.ts` (27). **FIXED AND VERIFIED**
- **An old price on a changed request.** "Add a dashboard" priced, then "with analytics" or "with OTP" added, kept the price. Now every word counts, except greetings and small grammar words, so no list of special words is needed. A comma, capitals, one wrong letter or "please" keep the price. Otherwise the app says that the request changed and asks. A reply edited by hand goes too. `deal/request.ts`, `tests/request.test.ts` (56). **FIXED AND VERIFIED**

# More faults found on the way

| Fault | Severity | Status |
|---|---|---|
| "₹2 lakh" was read as ₹2, "1.5 crore" as 1.5 | critical | FIXED AND VERIFIED |
| Two people in one message without a chat format: "No online payment… Manager: Add Razorpay" became agreed | high | FIXED AND VERIFIED |
| Days that the client had already given a new date for were asked for a second time | high | FIXED AND VERIFIED |
| "I will handle the hosting", said by the client, was on the freelancer's list of things to deliver | medium | FIXED AND VERIFIED |
| The payment box closed while a second payment was being added | medium | FIXED AND VERIFIED |
| "I paid 5,000 already" was not shown near the payments. It is now, and it counts only when you note it | medium | FIXED AND VERIFIED |

### Privacy

| Fault | Status |
|---|---|
| One long, odd message could keep the server busy for minutes. **The live site still has this** | FIXED AND VERIFIED |
| A password cut in half could reach the AI in the meaning check | FIXED AND VERIFIED |
| A backup could be read by other users of a shared Linux computer, and could replace an older one | FIXED BUT NOT FULLY VERIFIED. The rights were only tested as far as Windows allows |
| "Hide it here too" missed some copies, like old versions and typed text | FIXED AND VERIFIED |

Also checked, and fine: client pages show no private chat, a password, card, PAN or account number did not leave the browser, nothing private is in the server's log, and no key is in the code, the build or the changes.

Hiding works by pattern. Unusual forms can still slip through.

---

# What must happen before…

**…publishing the branch on GitHub**
- [x] Commit this work on `round-3`
- [ ] The team says yes to publishing it
- [ ] Put it online at the same time. This report names a weakness that the live site still has

**…putting Round 3 online**
- [x] A PostgreSQL database, `DATABASE_URL`, then `REQUIRE_PERSISTENT=1`
- [ ] A backup of what is there
- [ ] The first real build of the Docker image, on Render
- [x] `/health` says `"permanent": true`, and a link still works after a restart

**…giving it to testers**
- [ ] It is online, and the 5-minute check in the deployment list is done on a real phone
- [ ] Their consent
- [ ] Tell them not to paste private chats

**…showing it to the judges**
- [ ] Open the site 10 minutes early
- [ ] Practise the demo twice, once on the laptop without internet
- [ ] Say that the example is made up

**…showing the accuracy numbers**
- [ ] Say "made-up chats, built-in rules only"
- [ ] Lead with the unseen result: 90% right and 78% found on 20 chats, and that this used the old counting
- [ ] Do not give a number for the AI until the test was run
- [ ] Do not say that Hindi or Telugu was checked until a reader has signed the sheet
