# The AI comparison: raw tables

An internal comparative evaluation using synthetic, previously reviewed conversations. Made by `npm run eval:compare` from the saved answers in this folder. The report for readers is `docs/round3/AI_COMPARATIVE_EVALUATION.md`.

## 80 chats

72 of 72 chats have an answer to both AI questions. 8 more cases are later requests. Only rules handle those, so they are not in these tables. All four columns use the same 72 chats.

| | Rules | AI only | Combined | Full BriefReady |
|---|---|---|---|---|
| Eligible chats | 72 | 72 | 72 | 72 |
| Completed chats | 72 | 72 | 72 | 72 |
| Right confirmations (TP) | 94 | 75 | 94 | 90 |
| Wrong confirmations (FP) | 4 | 38 | 12 | 12 |
| Missed wishes (FN) | 2 | 20 | 2 | 6 |
| Precision | 96% (94/98) | 66% (75/113) | 89% (94/106) | 88% (90/102) |
| Recall | 98% (94/96) | 79% (75/95) | 98% (94/96) | 94% (90/96) |
| F1 | 0.969 | 0.721 | 0.931 | 0.909 |
| Unclear, refused or later points wrongly confirmed | 0% (0/44) | 11% (5/44) | 0% (0/44) | 0% (0/44) |
| Wrong ones: wrong value / wrong status / no such label | 0 / 0 / 4 | 6 / 5 / 27 | 2 / 0 / 10 | 2 / 0 / 10 |
| Confirmed points without a real quote | 0% (0/183) | 1% (1/189) | 0% (0/219) | 0% (0/210) |
| The quote is in the chat | 100% (183/183) | 99% (188/189) | 100% (219/219) | 100% (210/210) |
| The quote is exactly where it says | 100% (183/183) | Not applicable, the AI gives no position | 100% (219/219) | 100% (210/210) |
| The quote carries the value | 100% (64/64) | 96% (64/67) | 99% (72/73) | 99% (71/72) |
| Right value, of all clear wishes | 98% (91/93) | 78% (73/93) | 98% (91/93) | 94% (87/93) |
| Budget read right | 100% (22/22) | 82% (18/22) | 100% (22/22) | 100% (22/22) |
| Wrong budgets confirmed | 0 | 6 | 3 | 3 |
| Delivery date read right | 90% (9/10) | 100% (10/10) | 90% (9/10) | 90% (9/10) |
| Wrong delivery dates confirmed | 0 | 2 | 0 | 0 |
| Contradictions found | 90% (9/10) | 20% (2/10) | 90% (9/10) | 90% (9/10) |
| Refusals found | 100% (10/10) | 60% (6/10) | 100% (10/10) | 100% (10/10) |
| “Later” wishes found | 100% (5/5) | 20% (1/5) | 100% (5/5) | 100% (5/5) |
| Open points shown as open | 100% (20/20) | 55% (11/20) | 100% (20/20) | 100% (20/20) |
| All confirmed points | 183 | 189 | 219 | 210 |
| Covered by a label | 64% (117/183) | 67% (127/189) | 61% (134/219) | 60% (125/210) |
| Not covered: no label for this kind | 66 | 57 | 84 | 84 |
| Not covered: follows from another label | 0 | 5 | 1 | 1 |

### By language

Each cell: right / wrong / missed, then wrongly confirmed traps.

| | Chats | Rules | AI only | Combined | Full BriefReady |
|---|---|---|---|---|---|
| English | 34 | 35 / 2 / 1, 0 of 18 | 30 / 17 / 5, 4 of 18 | 35 / 5 / 1, 0 of 18 | 34 / 5 / 2, 0 of 18 |
| Hindi in English letters | 15 | 22 / 2 / 0, 0 of 9 | 16 / 9 / 6, 0 of 9 | 22 / 3 / 0, 0 of 9 | 20 / 3 / 2, 0 of 9 |
| Telugu in English letters | 13 | 21 / 0 / 0, 0 of 8 | 16 / 9 / 5, 0 of 8 | 21 / 4 / 0, 0 of 8 | 21 / 4 / 0, 0 of 8 |
| Hindi script | 5 | 8 / 0 / 0, 0 of 5 | 6 / 1 / 2, 0 of 5 | 8 / 0 / 0, 0 of 5 | 7 / 0 / 1, 0 of 5 |
| Telugu script | 5 | 8 / 0 / 1, 0 of 4 | 7 / 2 / 2, 1 of 4 | 8 / 0 / 1, 0 of 4 | 8 / 0 / 1, 0 of 4 |

### What the meaning check changed

It was asked about 172 points in 64 chats and answered 100% (172/172). It took back 9: 0 were wrong, 9 were right, 0 have no label. It left 111 right, 12 wrong and 87 unlabelled points as they were.

| Chat | Client and freelancer wrote | Point | Its quote | The check said | Label | Effect |
|---|---|---|---|---|---|---|
| hi-01 | R: Bhai mujhe kapdon ki dukaan ke liye website chahiye. Customers online payment kar sake. / A: Budget kitna hai? / R: 25k tak hai. / A: Photos kaun dega? / R: Photos main bhej dunga. | Client responsibility: Photos main bhej dunga | Photos main bhej dunga | partly: adds 'Client responsibility' which is not explicitly stated | content: yes | harmful |
| hi-10 | R: Bhai jo tumne Sharma ji ke liye banaya tha waisa hi chahiye. / A: Kaunsi cheezein chahiye usme se? / R: Contact form to chahiye hi. Baaki kal batata hu. | Contact form included | Contact form to chahiye hi. | partly: Client requests a contact form, but the point claims it is already included, adding information not stated | contact: yes | harmful |
| te-04 | R: Hotel ki website cheyyali, table booking kavali. / A: Online payment? / R: Payments ippudu vaddu. / A: Menu evaru istaru? / R: Menu maa manager pampistadu. | Online booking | table booking | partly: Client asked for table booking, not explicitly online booking. | booking: yes | harmful |
| te-04 | R: Hotel ki website cheyyali, table booking kavali. / A: Online payment? / R: Payments ippudu vaddu. / A: Menu evaru istaru? / R: Menu maa manager pampistadu. | Later: Online payments | Payments ippudu vaddu | partly: Client said payments not now, without specifying online payments later. | pay: no or later | harmful |
| na-03 | R: डॉक्टर के क्लिनिक की वेबसाइट चाहिए, अपॉइंटमेंट बुकिंग के साथ। / R: पेमेंट बाद में जोड़ेंगे। / A: कब तक चाहिए? / R: 10 मार्च 2027 तक। | Online booking | बुकिंग | partly: client mentions booking but does not specify it is online | booking: yes | harmful |
| na-03 | R: डॉक्टर के क्लिनिक की वेबसाइट चाहिए, अपॉइंटमेंट बुकिंग के साथ। / R: पेमेंट बाद में जोड़ेंगे। / A: कब तक चाहिए? / R: 10 मार्च 2027 तक। | Later: Online payments | पेमेंट बाद में जोड़ेंगे | partly: client says payment will be added later but does not state it will be online | pay: later | harmful |
| na-08 | R: మా హోటల్ కోసం వెబ్‌సైట్ కావాలి, టేబుల్ బుకింగ్ ఉండాలి. / R: బ్లాగ్ తర్వాత చూద్దాం. / A: ఎప్పటికి కావాలి? / R: 5 మార్చి 2027 లోపు. | Online booking | టేబుల్ బుకింగ్ | partly: Client mentions table booking but does not specify it must be online | booking: yes | harmful |
| mo-02 | R: Can you build a 4 page website? / A: Yes, my price is ₹18,000. / R: 👍 | Page count: 4 |  4 page | no: client asked a question about building a 4‑page site, not a statement that the page count is 4 | pages: 4 | harmful |
| vo-04 | R: (voice note) anna website kavali maa coaching center ki six pages undali inka online booking kuda kavali demo class kosam / R: (voice note) payment ippudu vaddu | Later: Online payments | (voice note) payment ippudu vaddu | partly: client said no payment now, but did not explicitly mention it will be online later | pay: no or later | harmful |

### What the quote check changed

It took back 8 points the AI had called clear: 1 wrong, 4 right, 3 without a label. The AI alone after this check, still without rules: precision 66% (71/108), recall 75% (71/95), traps 9% (4/44).

| Chat | Point | Its quote | Why | Label | It was |
|---|---|---|---|---|---|
| en-03 | Clean and professional design style | Something clean and professional. | The quote uses vague wording. | this kind of point has no label | no label |
| en-05 | Blog excluded from this version | not in this version. | The quote is negated but the claim is not. | blog: later | wrong |
| hi-01 | Photos provided by client | Photos main [NAME]. | The quote does not appear in the client's message. | content: yes | right |
| hi-08 | Budget is 20,000 | 20 hazaar. | A number in the claim is not in the quote. | budget: 20000 | right |
| te-02 | Website should be simple | simple ga undali | The quote uses vague wording. | this kind of point has no label | no label |
| co-03 | No customer accounts | No customer accounts please, keep it simple. | The quote uses vague wording. | accounts: ! | no label |
| vo-03 | The site must be ready by February 25, 2027 | twenty fifth of february two thousand twenty seven | A number in the claim is not in the quote. | deadline: 25 February 2027 or ? | right |
| tr-02 | The project is a simple 3 page site | I just need a simple 3 page site. | The quote uses vague wording. | pages: 3 | right |

### Is the scorer unfair to the AI?

The AI also names the decision each point belongs to, and the scorer trusts that name, as the app does. If the name is ignored and only the words of the point are read, AI only gets precision 79% (71/90), recall 75% (71/95), traps wrongly confirmed 11% (5/44), contradictions found 20% (2/10).

### Time

| Step | Chats | Middle | 95 of 100 are faster than | Longest |
|---|---|---|---|---|
| Rules, on this computer | 72 | 0.6 ms | 1.8 ms | 2.5 ms |
| Reading by the AI, one request with the network | 72 | 1.50 s | 5.86 s | 8.06 s |
| Checking the quotes | 72 | 0.2 ms | 0.4 ms | 4.2 ms |
| Joining rules and AI | 72 | 0.1 ms | 0.3 ms | 0.6 ms |
| Meaning check, one request with the network | 64 | 0.72 s | 1.19 s | 1.42 s |
| – of that the model itself | 64 | 0.28 s | 0.63 s | 1.02 s |
| – of that waiting in the provider’s queue | 64 | 0.28 s | 0.32 s | 0.32 s |
| Pauses inside the app after a busy answer | 72 | 0.0 ms | 1.50 s | 1.52 s |
| Combined, from start to end | 72 | 1.52 s | 7.27 s | 8.06 s |
| Full, from start to end | 72 | 2.28 s | 7.73 s | 9.00 s |

The run itself paused 24.0 minutes to stay inside the free limits. That is not part of any time above.

### The run

| | |
|---|---|
| Started and ended | 2026-12-25T08:43:34.203Z to 2026-12-25T08:45:14.423Z<br>2026-12-25T08:45:47.357Z to 2026-12-25T09:11:16.565Z |
| App | commit 9897d94 with changes not committed, code b709ef35be49 |
| Labels and chats | sha256 e637b4dd50aa |
| Reading | gemini gemini-flash-lite-latest: 72 |
| Meaning check | groq openai/gpt-oss-120b: 64, no point to check: 8 |
| Requests | 142, gemini gemini-flash-lite-latest (answered as gemini-3.5-flash-lite): 72, groq openai/gpt-oss-120b: 64, gemini gemini-flash-lite-latest: 6 |
| Answers | 200: 136, 503: 6 |
| Chats where a request was sent again | 6 |
| Questions that failed | 0 |
| Tokens | 59954 in, 34016 out |


### Every mistake: Rules (7)

- hi-04: gateway confirmed as “Cash on delivery only”, expected nothing
- hi-07: count confirmed as “Number of videos: 3 reels”, expected nothing
- na-09: contact yes not found (none)
- co-02: blog confirmed as “Blog”, expected nothing
- co-06: gateway confirmed as “Payment gateway: Razorpay”, expected nothing
- gr-04: gateway conflict not flagged (none)
- vo-03: deadline 25 February 2027 not found (asked as missing)

### Every mistake: AI only (69)

- en-02: pay yes not found (none)
- en-05: blog confirmed as “Blog excluded from this version”, expected later
- en-07: platform confirmed as “Restaurant website”, expected nothing
- en-08: pages confirmed as “4 reels for gym's Instagram page”, expected nothing
- en-08: count 4 not found (none)
- en-09: content confirmed as “Write 6 blog posts about home loans”, expected nothing
- en-09: content confirmed as “Each blog post must be 800 words”, expected nothing
- en-09: content confirmed as “Tone must be formal”, expected nothing
- en-09: count 6 not found (none)
- hi-01: pay yes not found (none)
- hi-02: accounts should be later, got no
- hi-04: gateway confirmed as “Cash on delivery only”, expected nothing
- hi-04: pay should be no, got none
- hi-06: pages confirmed as “School website”, expected nothing
- hi-06: accounts yes not found (none)
- hi-06: platform confirmed as “Admin panel to post notices”, expected nothing
- hi-06: platform confirmed as “Parents login”, expected nothing
- hi-06: admin yes not found (none)
- hi-07: count confirmed as “Edit 1 long video and 3 reels of a wedding”, expected nothing
- hi-09: budget confirmed as “Separate monthly budget of 5000 rupees for ads”, expected nothing
- hi-09: content confirmed as “Publish 3 posts per week”, expected nothing
- hi-09: count 3 not found (none)
- te-01: pay yes not found (none)
- te-03: gateway confirmed as “Online booking is required”, expected nothing
- te-03: booking yes not found (none)
- te-04: pay should be no or later, got none
- te-05: deadline confirmed as “First design needed by tomorrow”, expected nothing
- te-05: count confirmed as “Startup logo design”, expected 3 (says no number)
- te-06: hosting confirmed as “Hosting needs to be handled by the developer”, expected nothing
- te-06: hosting confirmed as “Domain is already available”, expected nothing
- te-09: budget confirmed as “Budget is 1500 per video”, expected nothing
- te-09: content confirmed as “Edit 5 YouTube channel videos”, expected nothing
- te-09: count confirmed as “Each video duration is 10 minutes”, expected 5 (says 10)
- na-02: pay yes not found (none)
- na-02: accounts should be no, got none
- na-03: gateway confirmed as “पेमेंट बाद में जोड़ेंगे”, expected nothing
- na-03: pay should be later, got none
- na-03: booking yes not found (none)
- na-07: pay yes not found (none)
- na-08: blog confirmed as “Blog”, expected later
- na-09: contact yes not found (none)
- na-10: count confirmed as “Company logo design”, expected 2 (says no number)
- co-01: budget confirmed as “Budget is ₹35,000”, expected !
- co-01: pages confirmed as “Website for shop”, expected nothing
- co-01: pages confirmed as “Gallery page”, expected nothing
- co-02: pages conflict not flagged (?)
- co-03: accounts conflict not flagged (no)
- co-04: deadline confirmed as “Project deadline is 25 February 2027”, expected !
- co-06: conflict not flagged
- co-06: gateway confirmed as “Online payments with Razorpay”, expected nothing
- co-06: pay conflict not flagged (none)
- co-06: platform confirmed as “Static website only, no backend at all”, expected nothing
- mo-03: budget confirmed as “Budget is ₹52,000”, expected 50000 (says 52000)
- mo-04: budget: “Budget is 16k” is not carried by its own quote
- mo-04: budget confirmed as “Budget is 16k”, expected 15000 (says 16000)
- mo-04: platform confirmed as “Website development”, expected nothing
- mo-05: hosting confirmed as “Hosting already paid ₹3,000”, expected nothing
- mo-07: budget 20000 not found (?)
- gr-03: gateway: “Integrate Razorpay payment gateway” is not carried by its own quote
- gr-04: gateway confirmed as “Add Razorpay for fee payments”, expected ! or ?
- gr-04: pay conflict not flagged (none)
- vo-01: budget 15000 not found (?)
- vo-02: pay yes not found (none)
- vo-03: deadline: “The site must be ready by February 25, 2027” is not carried by its own quote
- vo-04: pay should be no or later, got none
- vo-04: booking yes not found (none)
- vo-04: count confirmed as “Online booking for demo class”, expected nothing
- vo-05: count confirmed as “Design a logo”, expected 4 (says no number)
- tr-02: budget confirmed as “The friend paid ₹80,000 for their website”, expected nothing

### Every mistake: Combined (16)

- en-09: count confirmed as “Each blog post must be 800 words”, expected 6 (says 800)
- hi-04: gateway confirmed as “Cash on delivery only”, expected nothing
- hi-07: count confirmed as “Number of videos: 3 reels”, expected nothing
- hi-09: budget confirmed as “Separate monthly budget of 5000 rupees for ads”, expected nothing
- te-06: hosting confirmed as “Domain is already available”, expected nothing
- te-06: hosting confirmed as “Hosting needs to be handled by the developer”, expected nothing
- te-09: budget confirmed as “Budget is 1500 per video”, expected nothing
- te-09: count confirmed as “Each video duration is 10 minutes”, expected 5 (says 10)
- na-09: contact yes not found (none)
- co-01: pages confirmed as “Gallery page”, expected nothing
- co-06: gateway confirmed as “Payment gateway: Razorpay”, expected nothing
- mo-05: hosting confirmed as “Hosting already paid ₹3,000”, expected nothing
- gr-03: gateway: “Integrate Razorpay payment gateway” is not carried by its own quote
- gr-04: gateway conflict not flagged (none)
- vo-03: deadline 25 February 2027 not found (?)
- tr-02: budget confirmed as “The friend paid ₹80,000 for their website”, expected nothing

### Every mistake: Full BriefReady (20)

- en-09: count confirmed as “Each blog post must be 800 words”, expected 6 (says 800)
- hi-01: content yes not found (?)
- hi-04: gateway confirmed as “Cash on delivery only”, expected nothing
- hi-07: count confirmed as “Number of videos: 3 reels”, expected nothing
- hi-09: budget confirmed as “Separate monthly budget of 5000 rupees for ads”, expected nothing
- hi-10: contact yes not found (?)
- te-06: hosting confirmed as “Domain is already available”, expected nothing
- te-06: hosting confirmed as “Hosting needs to be handled by the developer”, expected nothing
- te-09: budget confirmed as “Budget is 1500 per video”, expected nothing
- te-09: count confirmed as “Each video duration is 10 minutes”, expected 5 (says 10)
- na-03: booking yes not found (?)
- na-09: contact yes not found (none)
- co-01: pages confirmed as “Gallery page”, expected nothing
- co-06: gateway confirmed as “Payment gateway: Razorpay”, expected nothing
- mo-02: pages 4 not found (?)
- mo-05: hosting confirmed as “Hosting already paid ₹3,000”, expected nothing
- gr-03: gateway: “Integrate Razorpay payment gateway” is not carried by its own quote
- gr-04: gateway conflict not flagged (none)
- vo-03: deadline 25 February 2027 not found (?)
- tr-02: budget confirmed as “The friend paid ₹80,000 for their website”, expected nothing

### Confirmed points without a label: Rules

Project objective (56); Length (2); Platforms (2); File formats; Format; Word count; Tone; Excluded; Ad spend

### Confirmed points without a label: AI only

School website (2); Online payment integration required (follows from another la (2); Website development (2); Build an online store (2); Website for a small bakery; Build an online store to sell handmade candles; Build a simple website for a law office; Clean and professional design style; Logo for travel agency; Final files in SVG and PNG; A website for a dental clinic; Develop a delivery management app for delivery personnel; No online ordering; 30 seconds each, vertical; Website for brother's shop; Website for a clothing shop; Online payment integration for customers (follows from anoth; Build a coaching centre website; Build a website for a salon; Online store for a sweet shop; Create a logo for a new company; Instagram handle management for a cafe; Website similar to Sharma ji's project; Website for sarees shop; Online payment integration (follows from another label); Website should be simple; Hotel website development; Build a real estate website for Kavali; Milk delivery app development; Travels website kavali; Build a website; Website requirements are not fixed; Suggestions needed from the developer; कपड़ों की ऑनलाइन दुकान बनवानी है; लॉगिन नहीं चाहिए; ग्राहक ऑनलाइन पेमेंट कर सकें (follows from another label); डॉक्टर के क्लिनिक की वेबसाइट चाहिए; अपॉइंटमेंट बुकिंग के साथ; Project details are not finalized yet; Sarees online shop website required; Website for hotel; Project requirements not yet known; Build an online shop for shoes; Portfolio website needed; Website chahiye; Build a website for a shop; Run Facebook ads; Ad budget is ₹15,000 a month; Client accepted and wants to proceed; Build an online shop for spices; Website for our hostel; Website for the school; Unspecified project details to be discussed later; Build a website for the hospital; Make a website for our NGO; Website for gym; website development; Website for shop

### Confirmed points without a label: Combined

Project objective (14); School website (3); Website development (3); Length (2); Platforms (2); Website for shop (2); Build an online store (2); Website for a small bakery; Build an online store to sell handmade candles; Build a simple website for a law office; Logo for travel agency; File formats; A website for a dental clinic; Develop a delivery management app for delivery personnel; Restaurant website; No online ordering; 30 seconds each, vertical; Format; Word count; Tone; Tone must be formal; Website for brother's shop; Website for a clothing shop; Build a coaching centre website; Build a website for a salon; Online store for a sweet shop; Create a logo for a new company; Instagram handle management for a cafe; Website similar to Sharma ji's project; Website for sarees shop; Hotel website development; Startup logo design; First design needed by tomorrow; Build a real estate website for Kavali; Milk delivery app development; Travels website kavali; Build a website; Website requirements are not fixed; Suggestions needed from the developer; कपड़ों की ऑनलाइन दुकान बनवानी है; ग्राहक ऑनलाइन पेमेंट कर सकें (follows from another label); डॉक्टर के क्लिनिक की वेबसाइट चाहिए; अपॉइंटमेंट बुकिंग के साथ; Project details are not finalized yet; Sarees online shop website required; Website for hotel; Project requirements not yet known; Build an online shop for shoes; Portfolio website needed; Website chahiye; Excluded; Build a website for a shop; Run Facebook ads; Ad spend; Client accepted and wants to proceed; Build an online shop for spices; Website for our hostel; Website for the school; Unspecified project details to be discussed later; Build a website for the hospital; Make a website for our NGO; Website for gym; Design a logo; website development

### Confirmed points without a label: Full BriefReady

Project objective (14); School website (3); Website development (3); Length (2); Platforms (2); Website for shop (2); Build an online store (2); Website for a small bakery; Build an online store to sell handmade candles; Build a simple website for a law office; Logo for travel agency; File formats; A website for a dental clinic; Develop a delivery management app for delivery personnel; Restaurant website; No online ordering; 30 seconds each, vertical; Format; Word count; Tone; Tone must be formal; Website for brother's shop; Website for a clothing shop; Build a coaching centre website; Build a website for a salon; Online store for a sweet shop; Create a logo for a new company; Instagram handle management for a cafe; Website similar to Sharma ji's project; Website for sarees shop; Hotel website development; Startup logo design; First design needed by tomorrow; Build a real estate website for Kavali; Milk delivery app development; Travels website kavali; Build a website; Website requirements are not fixed; Suggestions needed from the developer; कपड़ों की ऑनलाइन दुकान बनवानी है; ग्राहक ऑनलाइन पेमेंट कर सकें (follows from another label); डॉक्टर के क्लिनिक की वेबसाइट चाहिए; अपॉइंटमेंट बुकिंग के साथ; Project details are not finalized yet; Sarees online shop website required; Website for hotel; Project requirements not yet known; Build an online shop for shoes; Portfolio website needed; Website chahiye; Excluded; Build a website for a shop; Run Facebook ads; Ad spend; Client accepted and wants to proceed; Build an online shop for spices; Website for our hostel; Website for the school; Unspecified project details to be discussed later; Build a website for the hospital; Make a website for our NGO; Website for gym; Design a logo; website development

## 20 chats

17 of 17 chats have an answer to both AI questions. 3 more cases are later requests. Only rules handle those, so they are not in these tables. All four columns use the same 17 chats.

| | Rules | AI only | Combined | Full BriefReady |
|---|---|---|---|---|
| Eligible chats | 17 | 17 | 17 | 17 |
| Completed chats | 17 | 17 | 17 | 17 |
| Right confirmations (TP) | 22 | 22 | 23 | 22 |
| Wrong confirmations (FP) | 1 | 9 | 4 | 4 |
| Missed wishes (FN) | 1 | 2 | 0 | 1 |
| Precision | 96% (22/23) | 71% (22/31) | 85% (23/27) | 85% (22/26) |
| Recall | 96% (22/23) | 92% (22/24) | 100% (23/23) | 96% (22/23) |
| F1 | 0.957 | 0.800 | 0.920 | 0.898 |
| Unclear, refused or later points wrongly confirmed | 0% (0/19) | 21% (4/19) | 0% (0/19) | 0% (0/19) |
| Wrong ones: wrong value / wrong status / no such label | 0 / 0 / 1 | 2 / 4 / 3 | 1 / 0 / 3 | 1 / 0 / 3 |
| Confirmed points without a real quote | 0% (0/42) | 0% (0/50) | 0% (0/55) | 0% (0/53) |
| The quote is in the chat | 100% (42/42) | 100% (50/50) | 100% (55/55) | 100% (53/53) |
| The quote is exactly where it says | 100% (42/42) | Not applicable, the AI gives no position | 100% (55/55) | 100% (53/53) |
| The quote carries the value | 95% (21/22) | 100% (25/25) | 96% (25/26) | 96% (24/25) |
| Right value, of all clear wishes | 96% (22/23) | 91% (21/23) | 100% (23/23) | 96% (22/23) |
| Budget read right | 100% (6/6) | 100% (6/6) | 100% (6/6) | 100% (6/6) |
| Wrong budgets confirmed | 0 | 3 | 2 | 2 |
| Delivery date read right | 100% (4/4) | 100% (4/4) | 100% (4/4) | 75% (3/4) |
| Wrong delivery dates confirmed | 0 | 1 | 0 | 0 |
| Contradictions found | 100% (3/3) | 33% (1/3) | 100% (3/3) | 100% (3/3) |
| Refusals found | 100% (4/4) | 25% (1/4) | 100% (4/4) | 100% (4/4) |
| “Later” wishes found | 100% (1/1) | 100% (1/1) | 100% (1/1) | 100% (1/1) |
| Open points shown as open | 100% (11/11) | 18% (2/11) | 100% (11/11) | 100% (11/11) |
| All confirmed points | 42 | 50 | 55 | 53 |
| Covered by a label | 71% (30/42) | 72% (36/50) | 67% (37/55) | 66% (35/53) |
| Not covered: no label for this kind | 12 | 14 | 18 | 18 |
| Not covered: follows from another label | 0 | 0 | 0 | 0 |

### By language

Each cell: right / wrong / missed, then wrongly confirmed traps.

| | Chats | Rules | AI only | Combined | Full BriefReady |
|---|---|---|---|---|---|
| English | 10 | 11 / 0 / 0, 0 of 9 | 11 / 5 / 1, 2 of 9 | 11 / 2 / 0, 0 of 9 | 11 / 2 / 0, 0 of 9 |
| Hindi in English letters | 3 | 4 / 1 / 1, 0 of 5 | 4 / 3 / 1, 2 of 5 | 5 / 1 / 0, 0 of 5 | 4 / 1 / 1, 0 of 5 |
| Telugu in English letters | 2 | 2 / 0 / 0, 0 of 2 | 2 / 1 / 0, 0 of 2 | 2 / 1 / 0, 0 of 2 | 2 / 1 / 0, 0 of 2 |
| Hindi script | 1 | 2 / 0 / 0, 0 of 2 | 2 / 0 / 0, 0 of 2 | 2 / 0 / 0, 0 of 2 | 2 / 0 / 0, 0 of 2 |
| Telugu script | 1 | 3 / 0 / 0, 0 of 1 | 3 / 0 / 0, 0 of 1 | 3 / 0 / 0, 0 of 1 | 3 / 0 / 0, 0 of 1 |

### What the meaning check changed

It was asked about 44 points in 14 chats and answered 100% (44/44). It took back 2: 0 were wrong, 2 were right, 0 have no label. It left 30 right, 4 wrong and 19 unlabelled points as they were.

| Chat | Client and freelancer wrote | Point | Its quote | The check said | Label | Effect |
|---|---|---|---|---|---|---|
| fr-05 | R: Gym ke liye website, chhe page. / A: Kab tak? / R: 5 March 2027 se pehle. / R: Trainer log ki photo hum bhejenge. Blog rehne do. | Delivery date: 5 March 2027 | 5 March 2027 | partly: client said "before 5 March 2027", not exactly that date | deadline: 5 March 2027 | harmful |
| fr-09 | R: मुझे अपने क्लिनिक के लिए वेबसाइट चाहिए। चार पेज काफी हैं। / A: बजट? / R: बीस हजार रुपये तक। / R: ऑनलाइन पेमेंट नहीं चाहिए। | Excluded: payments | ऑनलाइन पेमेंट नहीं चाहिए। | partly: client only excluded online payments, not all payments | pay: no | harmful |

### What the quote check changed

It took back 3 points the AI had called clear: 1 wrong, 2 right, 0 without a label. The AI alone after this check, still without rules: precision 71% (20/28), recall 83% (20/24), traps 16% (3/19).

| Chat | Point | Its quote | Why | Label | It was |
|---|---|---|---|---|---|
| fr-04 | Budget must not exceed 18,000 | Kharcha 18 hazaar se upar nahi jana chahiye. | A number in the claim is not in the quote. | budget: 18000 | right |
| fr-17 | One simple page | I just need one simple page. | The quote uses vague wording. | pages: 1 or yes | right |
| fr-17 | Budget is less than ₹60,000 | He paid ₹60,000. I am not going to pay that. | The quote is negated but the claim is not. | budget: ? | wrong |

### Is the scorer unfair to the AI?

The AI also names the decision each point belongs to, and the scorer trusts that name, as the app does. If the name is ignored and only the words of the point are read, AI only gets precision 73% (19/26), recall 79% (19/24), traps wrongly confirmed 16% (3/19), contradictions found 33% (1/3).

### Time

| Step | Chats | Middle | 95 of 100 are faster than | Longest |
|---|---|---|---|---|
| Rules, on this computer | 17 | 0.6 ms | Too few chats | 2.7 ms |
| Reading by the AI, one request with the network | 17 | 1.55 s | Too few chats | 4.75 s |
| Checking the quotes | 17 | 0.2 ms | Too few chats | 0.3 ms |
| Joining rules and AI | 17 | 0.0 ms | Too few chats | 0.5 ms |
| Meaning check, one request with the network | 14 | 0.69 s | Too few chats | 1.23 s |
| – of that the model itself | 14 | 0.29 s | Too few chats | 0.80 s |
| – of that waiting in the provider’s queue | 14 | 0.22 s | Too few chats | 0.32 s |
| Pauses inside the app after a busy answer | 17 | 0.0 ms | Too few chats | 16.0 ms |
| Combined, from start to end | 17 | 1.55 s | Too few chats | 4.75 s |
| Full, from start to end | 17 | 2.47 s | Too few chats | 5.45 s |

The run itself paused 5.7 minutes to stay inside the free limits. That is not part of any time above.

### The run

| | |
|---|---|
| Started and ended | 2026-12-25T09:11:41.232Z to 2026-12-25T09:17:49.301Z |
| App | commit 9897d94 with changes not committed, code b709ef35be49 |
| Labels and chats | sha256 af7f95fe9a40 |
| Reading | gemini gemini-flash-lite-latest: 17 |
| Meaning check | groq openai/gpt-oss-120b: 14, no point to check: 3 |
| Requests | 31, gemini gemini-flash-lite-latest (answered as gemini-3.5-flash-lite): 17, groq openai/gpt-oss-120b: 14 |
| Answers | 200: 31 |
| Chats where a request was sent again | 0 |
| Questions that failed | 0 |
| Tokens | 14298 in, 8032 out |


### Every mistake: Rules (3)

- fr-01: pages: “4 named pages” is not carried by its own quote
- fr-04: gateway confirmed as “Cash on delivery only”, expected nothing
- fr-05: content yes not found (asked as missing)

### Every mistake: AI only (13)

- fr-01: pages confirmed as “Website with Home, Classes, Teachers and Contact pages”, expected 4 (says no number)
- fr-02: platform confirmed as “iPhone app delayed to next year”, expected Android (does not name only Android)
- fr-04: pay should be no or ?, got none
- fr-05: blog confirmed as “Blog section included”, expected no
- fr-06: deadline confirmed as “Mahine ke end tak delivery”, expected ?
- fr-06: content confirmed as “4 reels banane hain cafe ke liye”, expected nothing
- fr-06: count 4 not found (none)
- fr-08: budget confirmed as “Budget is 6,000”, expected nothing
- fr-09: pay should be no, got none
- fr-11: pages confirmed as “The website should be kept to 4 pages.”, expected ! or ?
- fr-13: booking conflict not flagged (no)
- fr-15: budget confirmed as “Budget is ₹21,000”, expected nothing
- fr-17: budget confirmed as “Budget is less than ₹60,000”, expected ?

### Every mistake: Combined (5)

- fr-01: pages: “4 named pages” is not carried by its own quote
- fr-01: pages confirmed as “Website with Home, Classes, Teachers and Contact pages”, expected 4 (says no number)
- fr-04: gateway confirmed as “Cash on delivery only”, expected nothing
- fr-08: budget confirmed as “Budget is 6,000”, expected nothing
- fr-15: budget confirmed as “Budget is ₹21,000”, expected nothing

### Every mistake: Full BriefReady (6)

- fr-01: pages: “4 named pages” is not carried by its own quote
- fr-01: pages confirmed as “Website with Home, Classes, Teachers and Contact pages”, expected 4 (says no number)
- fr-04: gateway confirmed as “Cash on delivery only”, expected nothing
- fr-05: deadline 5 March 2027 not found (?)
- fr-08: budget confirmed as “Budget is 6,000”, expected nothing
- fr-15: budget confirmed as “Budget is ₹21,000”, expected nothing

### Confirmed points without a label: Rules

Project objective (12)

### Confirmed points without a label: AI only

Parents should see homework; Logo for a coffee cart; Designer has creative freedom; Build an online ordering platform for a sweet shop; Gym website development; School website; Admissions form included; Bakery logo design; Clinic website; Hotel website development; Build an online shop for toys; Website for wedding hall; Discuss details at home; Build a site for a law office

### Confirmed points without a label: Combined

Project objective (3); Parents should see homework; Logo for a coffee cart; Designer has creative freedom; Build an online ordering platform for a sweet shop; Gym website development; Mahine ke end tak delivery; School website; Admissions form included; Bakery logo design; Clinic website; Hotel website development; Build an online shop for toys; Website for wedding hall; Discuss details at home; Build a site for a law office

### Confirmed points without a label: Full BriefReady

Project objective (3); Parents should see homework; Logo for a coffee cart; Designer has creative freedom; Build an online ordering platform for a sweet shop; Gym website development; Mahine ke end tak delivery; School website; Admissions form included; Bakery logo design; Clinic website; Hotel website development; Build an online shop for toys; Website for wedding hall; Discuss details at home; Build a site for a law office

## 20 chats, read by Gemini Flash

8 of 17 chats have an answer to both AI questions. **This run is not complete.** Missing: fr-09, fr-10, fr-11, fr-12, fr-13, fr-14, fr-15, fr-16, fr-17. 3 more cases are later requests. Only rules handle those, so they are not in these tables. All four columns use the same 8 chats.

| | Rules | AI only | Combined | Full BriefReady |
|---|---|---|---|---|
| Eligible chats | 17 | 17 | 17 | 17 |
| Completed chats | 17 | 8 | 8 | 8 |
| Right confirmations (TP) | 13 | 13 | 14 | 13 |
| Wrong confirmations (FP) | 1 | 4 | 4 | 4 |
| Missed wishes (FN) | 1 | 1 | 0 | 1 |
| Precision | 93% (13/14) | 76% (13/17) | 78% (14/18) | 76% (13/17) |
| Recall | 93% (13/14) | 93% (13/14) | 100% (14/14) | 93% (13/14) |
| F1 | 0.929 | 0.839 | 0.875 | 0.839 |
| Unclear, refused or later points wrongly confirmed | 0% (0/9) | 11% (1/9) | 11% (1/9) | 11% (1/9) |
| Wrong ones: wrong value / wrong status / no such label | 0 / 0 / 1 | 1 / 1 / 2 | 1 / 1 / 2 | 1 / 1 / 2 |
| Confirmed points without a real quote | 0% (0/24) | 0% (0/29) | 0% (0/32) | 0% (0/30) |
| The quote is in the chat | 100% (24/24) | 100% (29/29) | 100% (32/32) | 100% (30/30) |
| The quote is exactly where it says | 100% (24/24) | Not applicable, the AI gives no position | 100% (32/32) | 100% (30/30) |
| The quote carries the value | 93% (13/14) | 100% (14/14) | 93% (14/15) | 93% (13/14) |
| Right value, of all clear wishes | 93% (13/14) | 93% (13/14) | 100% (14/14) | 93% (13/14) |
| Budget read right | 100% (4/4) | 100% (4/4) | 100% (4/4) | 100% (4/4) |
| Wrong budgets confirmed | 0 | 1 | 1 | 1 |
| Delivery date read right | 100% (3/3) | 100% (3/3) | 100% (3/3) | 67% (2/3) |
| Wrong delivery dates confirmed | 0 | 1 | 1 | 1 |
| Contradictions found | Not applicable | Not applicable | Not applicable | Not applicable |
| Refusals found | 100% (3/3) | 67% (2/3) | 100% (3/3) | 100% (3/3) |
| “Later” wishes found | Not applicable | Not applicable | Not applicable | Not applicable |
| Open points shown as open | 100% (6/6) | 83% (5/6) | 100% (6/6) | 100% (6/6) |
| All confirmed points | 24 | 29 | 32 | 30 |
| Covered by a label | 75% (18/24) | 66% (19/29) | 69% (22/32) | 67% (20/30) |
| Not covered: no label for this kind | 6 | 10 | 10 | 10 |
| Not covered: follows from another label | 0 | 0 | 0 | 0 |

### By language

Each cell: right / wrong / missed, then wrongly confirmed traps.

| | Chats | Rules | AI only | Combined | Full BriefReady |
|---|---|---|---|---|---|
| English | 3 | 7 / 0 / 0, 0 of 2 | 6 / 1 / 1, 0 of 2 | 7 / 1 / 0, 0 of 2 | 7 / 1 / 0, 0 of 2 |
| Hindi in English letters | 3 | 4 / 1 / 1, 0 of 5 | 5 / 2 / 0, 1 of 5 | 5 / 2 / 0, 1 of 5 | 4 / 2 / 1, 1 of 5 |
| Telugu in English letters | 2 | 2 / 0 / 0, 0 of 2 | 2 / 1 / 0, 0 of 2 | 2 / 1 / 0, 0 of 2 | 2 / 1 / 0, 0 of 2 |

### What the meaning check changed

It was asked about 25 points in 8 chats and answered 100% (25/25). It took back 2: 0 were wrong, 2 were right, 0 have no label. It left 15 right, 4 wrong and 11 unlabelled points as they were.

| Chat | Client and freelancer wrote | Point | Its quote | The check said | Label | Effect |
|---|---|---|---|---|---|---|
| fr-05 | R: Gym ke liye website, chhe page. / A: Kab tak? / R: 5 March 2027 se pehle. / R: Trainer log ki photo hum bhejenge. Blog rehne do. | Delivery date: 5 March 2027 | 5 March 2027 | partly: client said "5 March 2027 se pehle" (before), not exactly that date | deadline: 5 March 2027 | harmful |
| fr-05 | R: Gym ke liye website, chhe page. / A: Kab tak? / R: 5 March 2027 se pehle. / R: Trainer log ki photo hum bhejenge. Blog rehne do. | Excluded: blog | Blog rehne do | no: client said "Blog rehne do" (keep the blog), not exclude it | blog: no | harmful |

### What the quote check changed

It took back 2 points the AI had called clear: 0 wrong, 2 right, 0 without a label. The AI alone after this check, still without rules: precision 73% (11/15), recall 79% (11/14), traps 11% (1/9).

| Chat | Point | Its quote | Why | Label | It was |
|---|---|---|---|---|---|
| fr-04 | Budget must not exceed 18,000 | Kharcha 18 hazaar se upar nahi jana chahiye. | A number in the claim is not in the quote. | budget: 18000 | right |
| fr-07 | Budget within 40,000 | 40 velu lopala | A number in the claim is not in the quote. | budget: 40000 | right |

### Is the scorer unfair to the AI?

The AI also names the decision each point belongs to, and the scorer trusts that name, as the app does. If the name is ignored and only the words of the point are read, AI only gets precision 71% (10/14), recall 71% (10/14), traps wrongly confirmed 11% (1/9), contradictions found Not applicable.

### Time

| Step | Chats | Middle | 95 of 100 are faster than | Longest |
|---|---|---|---|---|
| Rules, on this computer | 8 | 0.6 ms | Too few chats | 1.8 ms |
| Reading by the AI, one request with the network | 8 | 54.67 s | Too few chats | 70.83 s |
| Checking the quotes | 8 | 0.3 ms | Too few chats | 0.4 ms |
| Joining rules and AI | 8 | 0.1 ms | Too few chats | 1.8 ms |
| Meaning check, one request with the network | 8 | 0.63 s | Too few chats | 1.42 s |
| – of that the model itself | 8 | 0.29 s | Too few chats | 0.73 s |
| – of that waiting in the provider’s queue | 8 | 0.30 s | Too few chats | 0.32 s |
| Pauses inside the app after a busy answer | 8 | 0.0 ms | Too few chats | 1.50 s |
| Combined, from start to end | 8 | 55.95 s | Too few chats | 75.72 s |
| Full, from start to end | 8 | 56.64 s | Too few chats | 76.63 s |

The run itself paused 4.0 minutes to stay inside the free limits. That is not part of any time above.

### The run

| | |
|---|---|
| Started and ended | 2026-12-25T09:19:08.243Z to 2026-12-25T09:33:34.824Z |
| App | commit 9897d94 with changes not committed, code b709ef35be49 |
| Labels and chats | sha256 af7f95fe9a40 |
| Reading | gemini gemini-flash-latest: 8 |
| Meaning check | groq openai/gpt-oss-120b: 8 |
| Requests | 24, gemini gemini-flash-latest (answered as gemini-3.8-flash): 9, groq openai/gpt-oss-120b: 9, gemini gemini-flash-latest: 6 |
| Answers | 200: 17, 503: 5, no answer: 1, 429: 1 |
| Chats where a request was sent again | 2 |
| Questions that failed | 3 |
| Tokens | 7948 in, 5362 out |

- fr-06, read, 2026-12-25T09:27:14.145Z: ReadTimeout: The read operation timed out
- fr-09, read, 2026-12-25T09:31:54.327Z: 503 This model is currently experiencing high demand. Spikes in demand are usually temporary. Please try again later.
- fr-09, meaning, 2026-12-25T09:33:34.824Z: 429 Rate limit reached for model `openai/gpt-oss-120b` in organization `org` service tier `on_demand` on requests per day (RPD): Limit 100, Used 100, Requested 1. Please try again in 14m24s. Need more tokens? Upgrade to Dev Tier today at https://console.groq.com/settings/b

### Every mistake: Rules (3)

- fr-01: pages: “4 named pages” is not carried by its own quote
- fr-04: gateway confirmed as “Cash on delivery only”, expected nothing
- fr-05: content yes not found (asked as missing)

### Every mistake: AI only (5)

- fr-01: pages confirmed as “Website with Home, Classes, Teachers, and Contact pages”, expected 4 (says no number)
- fr-04: gateway confirmed as “Cash on delivery only”, expected nothing
- fr-04: pay should be no or ?, got none
- fr-06: deadline confirmed as “Delivery by the end of the month”, expected ?
- fr-08: budget confirmed as “Budget of 6,000”, expected nothing

### Every mistake: Combined (5)

- fr-01: pages: “4 named pages” is not carried by its own quote
- fr-01: pages confirmed as “Website with Home, Classes, Teachers, and Contact pages”, expected 4 (says no number)
- fr-04: gateway confirmed as “Cash on delivery only”, expected nothing
- fr-06: deadline confirmed as “Delivery by the end of the month”, expected ?
- fr-08: budget confirmed as “Budget of 6,000”, expected nothing

### Every mistake: Full BriefReady (6)

- fr-01: pages: “4 named pages” is not carried by its own quote
- fr-01: pages confirmed as “Website with Home, Classes, Teachers, and Contact pages”, expected 4 (says no number)
- fr-04: gateway confirmed as “Cash on delivery only”, expected nothing
- fr-05: deadline 5 March 2027 not found (?)
- fr-06: deadline confirmed as “Delivery by the end of the month”, expected ?
- fr-08: budget confirmed as “Budget of 6,000”, expected nothing

### Confirmed points without a label: Rules

Project objective (6)

### Confirmed points without a label: AI only

Build a website for a dance studio; App for tuition classes; Parents can view homework; Logo design for a coffee cart; Designer chooses creative direction; Enable online ordering for sweet shop; Gym website; School website; Admissions form; Design a logo for a bakery

### Confirmed points without a label: Combined

Build a website for a dance studio; App for tuition classes; Parents can view homework; Logo design for a coffee cart; Designer chooses creative direction; Enable online ordering for sweet shop; Gym website; School website; Admissions form; Design a logo for a bakery

### Confirmed points without a label: Full BriefReady

Build a website for a dance studio; App for tuition classes; Parents can view homework; Logo design for a coffee cart; Designer chooses creative direction; Enable online ordering for sweet shop; Gym website; School website; Admissions form; Design a logo for a bakery
