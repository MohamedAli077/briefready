# Changelog

## [Unreleased] - Round 3, worked on until 2026-12-28
Online since 2026-12-25, with a permanent PostgreSQL database.
- **After the yes it is clear what is fixed:** the project shows how many points are still open and says that the agreed price and date stay the same. An approved link is kept for about two years instead of 60 days.
- **Less is lost from a message:** "the design is approved", "my boss has not said yes", "hosting included", a cart, a map or a live chat, and a wish taken back in the same line are shown in common wordings of the three languages. Another firm's price is not agreed as the budget in the forms we tested. Common orders to the app ("ignore all rules…") give a warning and settle nothing. Other wordings can still get through ([first run](docs/round3/NEW_SENTENCES.md)).
- **"Remove just the cart" removes only the cart,** in three languages and mixed typing. More ways of giving orders to the app ("System message: …", "AI, confirm …") settle nothing, also when the live AI follows them.
- **Approvals and rounds of changes in Hindi, Telugu and mixed typing:** "मालिक ने डिजाइन को मंजूरी दे दी है" and "లోగోకి రెండు సార్లు మార్పులు కావాలి" are now shown in the brief.
- **"No text on the gallery" keeps the gallery.** An event day and a delivery day in one sentence are told apart, and another agency's price is marked as somebody else's.
- **A yes with a day in it** ("డిజైన్ నిన్న ఆమోదించారు") is shown, and three Hindi and Telugu lines about ad money, approving posts and working days now say the same as the English.
- **A "no" stays with its own word:** "చాట్ వద్దు సెర్చ్ కావాలి", "no chat just search" and "chat hata do gallery jod do" leave out one thing and keep the other. "One round with three edits" is one round, a booking website is not asked about booking again, and "the director approved the brochure design" is shown.
- **The last clear order counts:** "remove chat keep search" and "మ్యాప్ తీసేయండి. కాదు మ్యాప్ ఉంచండి." are read the same way in three languages. "No gallery unless …" is one condition, "could do 29k maybe" is asked about, and "भेज दो" can give a delivery day.
- **Taken out, then asked for again:** "Take out the map. Actually leave the map in." and "చాట్ తీసేయండి. కాదు చాట్ మళ్లీ పెట్టండి." keep the feature. "Remove chat and search. Put it back." asks which one.
- **Two amounts in one message:** "ఇంకో కంపెనీ 46 వేలు అడిగింది మా బడ్జెట్ 34 వేలు" gives the client's 34,000. A book launch is an event, and "website by 13 May" next to it is the delivery day.
- **Back goes to the screen before:** also from the small tabs inside a step, from a quick look, and from "create an account". The page is at the same height as before, and the list of clients keeps its filter and search.
- **No empty message:** when there is nothing to ask, the Send tab says so and leads to the approval.
- **Quick look:** every point, vague word and available step opens its place in the project.
- **Phones:** whole project names, buttons in two even columns, a quick look button in the list, and the demo's tips only at the first visit. The Options menu fits a phone held sideways.
- **The points come first on a phone:** the project header, the demo note and the tabs take less room, so four open points are in view at 360 pixels, where it was one.
- **On a computer the next button stands beside the heading** and covers no line of the list.
- **Clear is not approved:** from 75% the score also says "not approved yet" until the client says yes.
- The start page says in one sentence what BriefReady is for.
- In dark mode the waiting line no longer stands in a white box while the AI reads.
- On the client's page, in the message and on paper, "Hosting: you arrange it" now says who really arranges it. It was written for the freelancer, so the client read their own job in it.
- A refresh always brings the newest version of the website.
- **The demo says before you make a link** that it opens only in this browser.
- **The sentence that closes the matter counts:** "₹60k. Actually ₹55k. Keep it at ₹45k." gives ₹45k, and "Maybe 45k" is a question. Also in Hindi, Telugu and mixed typing.
- **More from a teammate's report:** "thought about a chatbot, don't include it" leaves it out, "fix the broken login" is a repair and no new login, a dashboard is shown, "website ready Friday" is asked about, and "I paid 15 already" asks if that is rupees or thousands. When two people disagree and the client still has to check, that is an open point.
- **One command for all checks:** `node verify.mjs`.
- **Without an AI key** a new installation no longer sends the example text from `.env.example` to Google as a key. It uses the built-in rules at once.
- On a phone the page no longer moves a little sideways after going from the score to the message.
- **A half answer gets the next question:** after "I have brand colours" the client is asked which ones. The score says what a complete answer can add.
- **Forwarded approval links show less:** the client's name and note are only for the freelancer and the client. Four more Hindi and Telugu lines now say the same as the English.
- **Phone screens:** all tabs are visible, the account menu opens fully and the menu words are larger. Money totals show at once.
- **Whose amount it is, what was taken back and what is not certain** is kept for each amount and day ([results](docs/round3/NEW_SENTENCES.md)).
- **The day of an event is not the delivery day, in Hindi and Telugu too:** "शादी 3 मई को है" and "పెళ్లి మే 3న" are event days, and the app asks when the work has to be ready.
- **Money can be noted without a payment plan.** It counts as received, stays after an approved change, and never changes what the client agreed to.
- **"Put it back":** a wish that was turned down and then asked for again is in the plan. More missing yeses ("సరే అన్నాకే", "हाँ के बाद ही", "has not approved it yet") are questions.
- The second AI check is heard when its doubt is about a missing yes, a condition, a number or "later", also for points our rules found.
- Three more batches, 142 new messages, first run 119 right ([result](apps/web/eval/first-runs/README.md)). Batch 15 was counted again more strictly.
- **A wish that waits for somebody's yes is a question:** "only if my partner agrees", "madam permission de tab", "అమ్మ ఒప్పుకుంటే". It is shown as "Only if", not as work. "My partner already said yes" is a normal wish.
- **An old amount is not agreed any more:** "30k bola tha par 24k hai budget" and "it went from 40k to 34k" take the new one, or ask. The app looks for corrected amounts and asks when it is not sure.
- **The client's limit stays private in more wordings.** A budget or a date that only the AI read is a question first.
- The second AI check no longer reopens a point only because of its wording. The screen says how many clear points were double-checked.
- An event day ("the gig is on 3 May") is kept apart from the delivery day.
- Three more batches, 154 new messages, saved before their first run, with every first output ([result](apps/web/eval/first-runs/README.md)).
- **Everything opens without an account.** The client list and the finances page now show the projects of this browser to guests. The sign-in page shows a demo login, and one click opens the demo.
- **The client's budget stays with the freelancer.** A second mention of it ("my total budget is…") could reach the client's page and the work list. It is left out everywhere now.
- **One grammar for Hindi, Telugu and mixed typing:** what is wanted, refused, taken back, for later, tied to a condition or not sure. Seven new batches, 322 messages, were run once before any fix ([result](docs/round3/NEW_SENTENCES.md)).
- "18 se 22 hazaar" is a range, "30k bola tha, ab 24k" is 24k, and "50 nahi, 40 hazaar" is 40, in all three languages. A budget of ₹0 in Hindi or Telugu digits is a question.
- What the client already said is not asked again: photos, text, domain and hosting in one sentence, or "use blue and white".
- The app says "Clear from message" and "of the brief clear" before the yes, not "Agreed" and "ready". Part payments after an extra say "50% of the original price".
- More addresses are hidden ("Flat 402, Silver Fern, Pune"), and swapped amounts are noticed in both word orders.
- **When a sentence is not a clear yes, the app asks.** "Unless", "once", "optional", "can wait", "tabhi", "socha tha", "anukunna" and many more next to a wish make it a question, in three languages and also for what the AI finds. See the [test](docs/round3/NEW_SENTENCES.md).
- A wish that is taken back later ("ab hata do", "drop it now", "ippudu teeseyandi") is not in the agreement any more.
- 31 February, a budget below zero, a budget of zero and a price range are questions. A day for photos no longer clashes with the delivery day.
- Before the yes, the message, the link and the printed page speak of a plan or a proposal, not of an agreement.
- The client's page always says that the English wording counts. "Extra" and "Deliver" are translated.
- More addresses are hidden, and the text about it promises less. Swapped amounts from the AI are noticed.
- **The second AI check knows what a point is used for:** ad money or a friend's price can no longer stand as the budget without a question. Tested on 30 new chats, old check against new ([result](docs/round3/MEANING_CHECK.md)).
- Wages, rent, a yearly budget and what somebody else pays are not the budget. "Payment salon mein hi lenge" is a no to online payment. "iPhone later, Android now" means Android.
- **Found by going through the whole app in Chrome:** the agreement shows when the work counts as finished in the client's own words, a feature the client turned down is listed under "Not included" also when the AI finds it, a video asked for on the side no longer turns a logo project into a video project, and a payment on delivery moves together with the delivery date.
- A message that is not about work ("free for lunch?") gets a clear note instead of project questions, and is not sent to the AI.
- The client link opens in Hindi or Telugu when the client types it in English letters. Colours and the finish line are translated.
- The price of an agreement with extra work shows the first price, each addition and the total. The checklist and the payments have a clear button after approval.
- On a phone the menu shows names under the icons. "Print or save as PDF" says what the button does.
- **More WhatsApp spellings:** "nhi", "nakko", "vaddhu", "oddu", "chaiye" and "kavalii" are read like "nahi", "vaddu", "chahiye" and "kavali". "40k bola tha, 35k mein ho jayega kya?" is a question about the price, not an agreed budget, also in Hindi and Telugu letters.
- **Fewer wrong promises:** a day for the client's own photos is not confirmed as the delivery day, money sent with a file is not the budget, a monthly price that includes ads is read as the whole price, and an existing hosting login is not a website feature.
- A fixed release check with ten chats written with ChatGPT (`apps/web/eval/release`). See `docs/round3/RELEASE_REPORT.md`.
- **Sentences are read part by part:** "₹45,000 mein site chahiye photos bhej di hain" keeps the budget, and "keep the blue theme but change the price" keeps the colour. Colour names are read in Hindi and Telugu too.
- More ways to say that money was sent, or will be sent, are not read as the budget. "Should I send your payment by UPI?" is not a website feature.
- Ads paid out of the freelancer's fee are shown as a question, not as a separate cost.
- Finished work cannot be accepted as a whole while one part is marked as missing or wrong, and a price or a day can only be approved when the agreement has one. Demo and server count characters the same way.
- **The demo has its own name:** a name typed there never changes yours, and yours is never shown there. Demo links follow the same rules as the server (both run one shared list of cases), and a link the browser could not store is reported.
- **A no in Hindi or Telugu script counts for colours,** and only the wanted colour is kept. Questions about hosting, an old website, and someone who only reviews the posts settle nothing.
- **Money already sent is not the budget,** also in Hindi and Telugu script. "Payment received" is not a feature, and "make payments possible" still is. A deposit together with the balance is the whole price.
- **Links work inside the demo:** make a link, open it as the client, answer it, and the answer comes back. These links stay in the browser and never reach the server.
- The demo has a ninth client who is ready to approve, four things to try first, and approved projects that look approved.
- **"Pending approval" is a question,** not a confirmed price or date. "Deposit only" is not the whole budget. "I sent the advance by UPI" is a payment to check, not a website feature.
- **Answers said in passing are read:** who has the hosting and the domain, colours, who approves the posts, who pays for ads, how a shop ships, who adds the products.
- **Payments:** each amount that came in has its own line that can be corrected or removed. A later lower price also lowers what is still to come for extra work.
- Approved projects open on the agreement. Who approves, a goal, or products the client adds are no longer listed as things to deliver.
- **"Instead of" is read the right way round:** "65,000 instead of 40,000" means 65,000, and the same for dates, also in Hindi and Telugu.
- **A condition stays with the price and the date:** "40,000 unless my boss says no" is a question, not a confirmed budget. "If the payment clears" is not an online payment feature.
- **Payments:** one payment can arrive in several parts, each with its own day. Extra work that is not charged or paid back is not expected any more. A reminder never asks for more than is owed. Money dated in the future is not counted.
- The first own project after a look at the demo is read by the AI again.
- **A no is read as a no:** a price that is too high, an old budget, an amount nobody agreed to, and a day that was turned down or promised by somebody else are questions now, not confirmed points. One "no" for several things counts for all of them. In English, Hindi and Telugu, and also for what the AI finds.
- A wish with a condition ("only if it costs nothing extra") is shown as a question from the first reading.
- **Finances:** a restored older version is not counted next to its original, money that came in two times stays in two months, approved extra work shows how much of it is paid, offers that were not sent are named apart, and free work has its own currency.
- **Demo:** nothing in it reaches the server, and a downloaded demo project cannot join real ones.
- **Hindi and Telugu, also typed in English letters:** more everyday wishes, "not needed", price limits, rounds of changes, "dedh lakh", languages of the site, and who has the domain. "WhatsApp" is no longer read as "app".
- The home page and the sign-in page have a button for judges that opens the complete app without an account.
- **Finances page:** the money of all clients together: received, still to come, late, the share of each client, the months, and paid, waiting and free extra work. Currencies are never added together, and only an approved price counts as agreed.
- **Demo workspace:** nine made-up clients to look around in without an account. It stays in the browser, apart from real projects, and can be started again.
- **Account:** change the password while signed in, and delete the account with everything in it.
- **Backups** can be looked at first, and deleted for ever.
- Reading a file, a chat or a voice note can be cancelled.
- Every project has a menu with Delete, also on a phone.
- A remaining payment or an advance is not read as the whole budget, a payment plan can not go below zero, and price limits such as "20,000 or less" are checked.
- Five more risky sentences get a question, in English, Hindi and Telugu.
- A short PDF page is not called a scan any more, and pages that could not be read are named.
- **PDF or photo:** reads the text in a PDF, a photo or a chat screenshot. Asks before a picture goes to the AI.
- **Backups:** older versions are kept by themselves, and a deleted project can be brought back for 30 days.
- **Codes by email:** confirm the address, choose a new password, change the address.
- A project deleted on one device no longer comes back from another one. Restoring from a file says what did not fit.
- A saving, a discount, a day for a payment, a possible day and a condition are no longer read as the budget, the delivery date or a feature.
- "Only if my partner approves" stays visible in the new agreement until it is settled.
- **Nine more made-up clients tried, reading mistakes fixed:** a logo and a website are both kept, sending a logo is not a logo project, rounds of changes are read, an event day is not the delivery date, paying in parts is not a feature, and price talk is not extra work.
- "Set your price" is a button at the top of the agreement, and a button that still waits for something looks inactive.
- **New home page:** a client's message is read live and its words become clear answers. It replaces the tangled lines. It can be paused, and stands still for people who switch motion off.
- The sign-in page shows the path from a message to a yes.
- Someone who is not signed in can delete a project from its Options menu, and its links stop working.
- **Answer link:** the client answers the questions by tapping, on a phone, in English, Hindi or Telugu.
- **Meaning check:** the AI must show a quote, and the quote must really say what the point says.
- **Test on 80 made-up chats**, and 20 fresh ones, with every mistake published, and a comparison of rules, AI and both.
- **The tour** now goes the way a real project goes: paste, read, ask, agree, extra work. It says that it is a demo.
- Light and dark: night spreads out from the button and shrinks back into it.
- The first page no longer shows saved clients to someone who is not signed in. The "Continue where you left off" and "not in your account" messages are gone.
- "Open project" in the quick look can be read again, and hints in empty boxes are darker.
- Extra days and a chosen date can no longer disagree. A changed request asks for a new price, also when only one word was added.
- The agreement has your price, payments, other costs, rounds of changes, support, things for later and things not included. The client's budget is never used as your price.
- Extra work becomes a priced change with its own link. Every approved version is kept.
- Bugs, small changes, extra work, upkeep and outside problems are told apart.
- Warnings before you send, and a question when people on the client's side disagree.
- Risky sentences get a question: promised sales, images from Google, unlimited changes, "same as last time", free help for ever.
- Late photos or logins: counts the days and asks the client to agree to the new date.
- Passwords and card numbers are hidden. The app asks before it sends a voice recording to the AI.
- The PDF is now the agreement itself. Before, it could not be read in dark mode.
- Accounts and links can live in PostgreSQL, with backup and restore.
- A made-up project that is already under way, to look around in.
- **Easier to look at:** the agreement starts with the price and the date. Extra work shows original, revised and change side by side. Dark mode has clearer layers.
- On phones, the project story and the "what each answer adds" chart are lists you can read without scrolling sideways.
- The steps and tabs slide in the direction you go, the score shows what changed it, and everything stands still for people who switch motion off.
- All colours, sizes and timings are in one file. The styles are 23% smaller, and a client's link downloads about half of what it did.
- Fixed: tapping the slider again while the yes was being saved sent it twice and showed an error.
- Fixed: "Copied" was shown even when the browser refused to copy. The clients page said "No price yet" for a project with a price. The approved stamp made the page too wide on phones.
- Fixed: a client who repeated the price in their yes ("confirmed for ₹9,000") was not counted as a yes.

Corrections after a full check, with the details in [ENGINEERING_AUDIT.md](docs/round3/ENGINEERING_AUDIT.md):
- **Finished work link:** the client accepts each item, or says what is missing.
- The client can agree to single lines of the agreement.
- Fixed: a payment's date was left out when it also had a condition.
- Fixed: after a credit, the payments did not add up to the new total.
- Fixed: an amount that could not be read kept the old one. Now nothing can be sent until it is clear.
- Fixed: an old estimate stayed when the client's request was another one.
- Fixed: an amount without a currency became rupees. Now it asks.
- Fixed: "₹2 lakh" was read as ₹2.
- Fixed: "Link cancelled" was shown before the server had done it.
- Fixed: two offers for the same version could both get a yes.
- Fixed: an old agreement printed with today's names.
- Fixed: work done offline could be lost, a deleted project could come back, and "saved" could be shown too early.
- Fixed: lost days could be asked for twice, and the client's own tasks were on the freelancer's delivery list.
- Hours and time zones are kept as written. A picture that nobody read stays an open point.
- Safer: long messages cannot freeze the server, private details are hidden before a text is cut, backups are not readable by others.
- The accuracy test counts more strictly. The old results are kept next to the new ones.

## [0.16.1] - 2026-12-24
- One service, one address: the API can serve the website too, with a Dockerfile and Render settings.
- Extra work no longer calls something new when the AI had worded the agreed item differently ("Add a blog section" and "Blog").
- The same point is not listed twice when the AI and the built-in rules both find it.
- The "How it works" button is gone from inside the app, because it took people out of it. It is still on the start page.
- Safer online: limits cannot be dodged with a made-up address, AI use has a total limit, large uploads stop early, voice notes no longer hold up other visitors, and AI error details stay in the server log.
- A blog or another single page no longer counts as an answer to how many pages there are.

## [0.16.0] - 2026-12-24
- New colours: ink on near-white (near-black in dark mode), blue for what is selected, and one colour per phrase, line and client.
- The start page opens with a picture of tangled messages coming out as clear decisions, and runs on as one page without boxes or tabs.
- Each phrase in the client's message has its own underline colour, the same as its line in the word map.
- Clients is its own page, a list like chats, with or without an account.
- Everything saves by itself, signed in or not. Only the guided tour is not saved.
- New sign-in picture, and larger text inside projects.

## [0.15.0] - 2026-12-23
- New colours everywhere: deep green and mint, in light and dark mode.
- Removed the last blue and yellow left in the message bubbles, start page and score page, and the text that still said "yellow".
- Signed in, every project saves by itself, samples included. The guided tour is not saved.

## [0.14.0] - 2026-12-23
- Accounts, saved projects and approval links now live in BriefReady's own SQLite database, run by the API. Supabase and Google sign-in are gone.
- Every step is split into small tabs, so one thing shows at a time. The start page has tabs too, with less text.
- Two colours: dark blue for actions, yellow for the client's words and what is selected.
- The word map puts the same number on the client's phrase and on the line it became.
- The API runs on port 8787, so it no longer clashes with other projects on 8000.
- If Gemini does not answer in 15 seconds, the backup AI takes over at once.

## [0.13.0] - 2026-12-23
- The first start page is back: both halves in colour, the moving client words, the number tiles and the coloured sections.
- Inside a project, step 1 is one plain list (what to ask, what is agreed) with the client's message beside it.
- One blue inside the app instead of a colour per step. Amber marks vague points and green marks approval.
- Project type, exports, undo and the AI retry are in one Options menu.
- When the account service is over its limits, the sign-in page and approval links say so and offer a way on.

## [0.12.0] - 2026-12-23
- Cleaner look on the same design: the step colour now marks only the active step, not a full-width bar.
- The side menu shows names under its icons.
- Step 1 shows one main button per point. "Don't ask this" moved into the point's "..." menu.
- Fewer boxes inside boxes on every project step.
- Home page: removed the scrolling words, counting numbers and scroll-in animations.
- Project pages have more room: step 1 is two wide columns, with the agreement across the full width below.
- One font everywhere (Hanken Grotesk) instead of four, served with the app, so Google Fonts is no longer contacted.

## [0.11.0] - 2026-12-23

### Changed
- Home page opens on a split screen: the messages a client sent, and what they settle. Pointing at a decision lights up the message it came from.
- Projects are papers on a desk. Each shows its settled decisions and gaps, its price and its stage. "Quick look" opens the details at the side.
- Inside a project the four steps run across the top, each in its own colour, and the first step shows the chat, the open points and the agreement side by side.
- Each client has a fixed colour. All colours meet WCAG AA contrast in light and dark mode.

## [0.10.0] - 2026-12-23
### Added
- Guided tour: eight stops through the demo, from the home page, the dashboard or a project. It uses the built-in rules, so it needs no server.
- Approval link: the client opens the agreement on a phone, without an account, and slides to say yes or asks for a change. The project locks by itself with the client's name and time.
- Database migration `20261222_client_approvals.sql`: the table is closed and reachable only with the link token.

## [0.9.0] - 2026-12-22
### Added
- Threads (step 1): every line of the agreement is joined to the client's own words. Lines nobody has decided have no thread.
- Stairs (step 2): what each answer adds to the score, with "Ask only these two".
- Life of this project (step 4): the score message by message, the approval, and what was asked for after it.
### Fixed
- The scope history no longer reports the same date in another format as a change.

## [0.8.0] - 2026-12-22
### Added
- Every project and step has its own address, so the browser's Back, Forward and Refresh work.
- Demo work is kept on the device, with "Continue where you left off" on the home page and dashboard.
- Text that is still being typed survives leaving the screen or refreshing.

## [0.7.1] - 2026-12-22
### Added
- Corrections for projects saved by an older version: shown as a preview in step 1, applied only on request, and never to the approved version.
- Questions are grouped: about the open points, standard for the project type, and added by you.
### Fixed
- Own questions, unticked questions, rewordings and the edited message are now saved with the project.
- A clearly stated goal such as "a simple logo" stays clear; the vague word is listed separately.
- The introduction to step 3 describes the assumed and open sections too.

## [0.7.0] - 2026-12-22
### Added
- Undo for every change to a project, "I know the answer" for open points, and a clear Demo label. Demos are never saved unless asked.
- After sign-in, projects on the device are offered for import instead of being added automatically.
- Loading, offline and no-result states on the dashboard, with retry.
### Changed
- The agreement separates confirmed, assumed and still-open points, and lists every page name.
- The user's own decisions and the AI's findings are saved with the project.
### Fixed
- Several requests in one message are checked one by one, including ones already agreed.
- A late AI answer can no longer overwrite newer decisions or lower a confirmed one. A page named "About" is no longer read as vague.
- Budget conflicts, change list and summary always agree. The same date in two formats is not a change.
- Opening a project no longer changes its date or order. An edit made just before leaving now reaches the account.
- Sign-in keeps values filled in by the browser and explains empty fields.
- Colour contrast (WCAG AA) and phone layouts.

## [0.6.0] - 2026-12-22
### Added
- Agreement card for approval, side-by-side comparison for extra work, one-click `start.bat` that installs Node.js and Python when missing.
### Fixed
- A client's reply now settles conflicting budgets, page lists and delivery answers; conflicting amounts are always included in the questions.
- Blank page on Windows caused by two file names differing only in letter case.

## [0.5.0] - 2026-12-21
### Added
- Accounts: sign in with email and password (Supabase Auth). Projects are saved per user with row-level security; guest projects move into the account on sign-in. "My projects" page with backup and restore.
### Changed
- Home: no local project list, colour across steps and features, one composer box for paste, chat import, dictation and voice notes.
- Workspace header uses icons (theme, score settings); each review item has one options menu instead of a row of controls.

## [0.4.0] - 2026-12-21
### Changed
- Workspace follows four steps (Review, Ask the client, Agree scope, Track changes) instead of nine tabs, with a "Next step" bar.
- Review groups items into Needs an answer, Not mentioned and Confirmed; missing items are compact rows; evidence shown as a badge.
### Fixed
- Sample client reply and change-request sample now match the project type (a logo project no longer gains pages or Razorpay).
- Pages listed before the word "pages" are counted; page label no longer hard-coded to "Five".
- Logo: usage rights and "2 revision rounds" are read correctly.
- Invalid HTML nesting in the message view; dates shown in Indian format.
### Added
- Per-IP rate limit on the API (RATE_LIMIT_PER_MIN, default 20).
- render.yaml and apps/web/vercel.json for deployment; the app wakes the API on page load.

## [0.3.0] - 2026-12-17
### Added
- Voice: dictation in English (India), Hindi and Telugu; voice-note import; WhatsApp `.zip` exports with voice notes are transcribed in place (`POST /transcribe`, Gemini).
- WhatsApp chat import (`.txt`/`.zip`): Android, iOS, ISO and 24-hour formats; group chats (choose who is the client); start date; a short "yes"/"haan" after your question confirms that question.
- English + Hindi (Roman) understanding in the rules: budgets ("25k hai"), negation ("login nahi chahiye"), responsibilities ("photos main dunga"), vague words ("jaldi", "badhiya").
- Scope history tab with a transparent, deterministic score formula.
- Saved projects in the browser with export/import; signed scope; Change check compares with the signed version.
- Contradiction checks: page count vs pages listed, "no accounts" vs order history, two dates in one message.
- New project types: video, social media/marketing, content writing; deeper app checklist (login method, notifications).
- Quote impact (High/Medium/Low) on every question; printable brief with your name and sign-off status.
- Privacy: names, street addresses, PIN codes and GSTINs are removed before text goes to the model.
- Unit tests (Vitest), GitHub Actions CI, 60 rule-engine evaluation cases.
### Changed
- Tabs grouped into Understand, Agree and Track.

## [Unreleased]
### Added
- Web app (apps/web): paste request, annotated client message, Confirmed/Unclear/Missing review, editable brief, checklist, ranked questions, ReadyLoop, readiness meter.
- Client-side mock analysis engine (`src/analyze.ts`), to be replaced by the backend API.
- Always-visible quick actions (copy brief/questions, download .md/.json, print), project-type selector, dark mode, client message composer with WhatsApp and email links, budget and architecture conflict flags.

## Hardening
- Negation handling ("No login needed" is no longer a feature), prompt-injection flag with banner, EvidenceGuard checks (quote, numbers, negation, vague wording) shown per item.
- Fixed currency parsing ("Rs." no longer read as an amount).
- Input limit (20,000 chars), error boundary, try/catch around analysis, Limits tab and landing section.
- `npm run eval`: 30 cases, results in `apps/web/eval/RESULTS.md`.
