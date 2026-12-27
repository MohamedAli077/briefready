# Does the AI help? Four ways of reading a chat, compared

**An internal comparative evaluation using synthetic, previously reviewed conversations.** Run on 25 December 2026. It is not accuracy on real client chats.

The short version for judges is [AI_EVALUATION_SUMMARY.md](AI_EVALUATION_SUMMARY.md). Every table, every disagreement the scorer counted and every changed point is in [`eval/ai-comparison/RESULTS.md`](../../apps/web/eval/ai-comparison/RESULTS.md).

## 1. Objective and question

In Round 2 we promised to measure the meaning check. The question is: **does BriefReady confirm fewer wrong points than an AI alone, and does it still find what the client asked for?**

## 2. The answer

- **Against the AI alone: yes.** With rules and quote checks around it, wrong confirmed points fell from 38 to 12 on 72 chats and from 9 to 4 on 17 chats. Of 63 points that must stay open, the AI alone confirmed 9. BriefReady confirmed none by the scorer's count, and **one** when we read its answers by hand (section 7).
- **The meaning check did not help on these chats.** It took back 11 points. By the labels all 11 were right. It caught none of the 16 wrong points that were left.
- **On these chats the rules alone scored best.** That is not a fair win: the rules were corrected after reading these very chats, and the AI was not.

## 3. Data, where it comes from, and its limits

| Set | Cases | Chats for the AI | Later requests, rules only |
|---|---|---|---|
| `synthetic.jsonl` | 80 | 72 | 8 |
| `fresh.jsonl` | 20 | 17 | 3 |

- All chats are **made up**, written with an AI coding assistant. No client data was sent to any AI.
- The labels were written by the same assistant. No second person has checked them, and no Hindi or Telugu reader.
- The rules were changed after reading the mistakes in **both** sets. The AI's instructions were not changed because of these chats in this phase.
- 89 chats are few. A difference of one or two points can be chance.
- The first results on unseen chats are still the ones in [TESTING_REPORT.md](TESTING_REPORT.md): rules only, 90% right and 78% found on 20 chats, with an older way of counting.

## 4. App version, models and settings

| | |
|---|---|
| App | commit `9897d94` with changes that were not committed. Fingerprint of the app's code: `b709ef35be49`. The runner refuses to go on if the code changes. Nothing was tuned during the run |
| Reading | Gemini `gemini-flash-lite-latest`, which answered as `gemini-3.5-flash-lite`. Temperature 0, low thinking |
| Meaning check | Groq `openai/gpt-oss-120b`, temperature 0. Another company's model than the one that read. The live app prefers that too, but can use the same company for both when only one answers |
| Scoring | method 2, `scripts/score2.ts`, not changed |
| Labels and chats | sha256 `e637b4dd50aa` (80) and `af7f95fe9a40` (20), not changed |

**One difference from the live app.** The app asks `gemini-flash-latest` first. The free plan is reported to allow only about 20 of those questions a day, so 89 chats would have been read by a mix of models. We held the main run to Flash-Lite, a model that is also on the app's own list, **before** we saw any score. No other model could step in. Section 12 has a small extra run with the first choice.

**Cost:** nothing. Before the first question we checked both keys with requests that are always refused. Google's answer named the limit "Free Tier". Groq answered that its paid service levels are "not available for this org".

## 5. Method

1. The chat goes through the app's own steps: only the client's words, private details hidden.
2. The AI reads each chat **once**. That one answer is used for all three AI columns, so they differ only in what BriefReady does with it.
3. The labels are never sent. The AI gets the client's text, and for the meaning check the points and their quotes.
4. A failed question is written down and tried again, at most three times. It is never filled in by the rules.

| Column | What it is |
|---|---|
| **Rules only** | The built-in rules. No AI |
| **AI only** | What the model said, after reading its JSON. No quote check, no rules. Private details were already hidden |
| **Combined** | Rules, AI, every quote and number checked, then joined. No meaning check |
| **Full BriefReady** | Combined, and the second AI asks: do these words really mean this? |

**What the words mean**

| | |
|---|---|
| Right (TP) | Confirmed, and the label agrees, with the right value |
| Wrong (FP) | Confirmed, but the value or status is wrong, or no label asks for it |
| Missed (FN) | A clear wish that was not confirmed with the right value |
| Precision | Right ÷ (right + wrong) |
| Recall | Right ÷ (right + missed) |
| Trap | A point that is open, refused, for later or contradictory. Confirming it is the worst mistake |
| Without a real quote | Confirmed, but the quoted words are not in the chat |
| Coverage | Confirmed points that a label can judge. The rest is counted neither right nor wrong |

## 6. Results

**80 cases, 72 chats**

| | Rules | AI only | Combined | Full BriefReady |
|---|---|---|---|---|
| Eligible / completed chats | 72 / 72 | 72 / 72 | 72 / 72 | 72 / 72 |
| Right / wrong / missed | 94 / 4 / 2 | 75 / 38 / 20 | 94 / 12 / 2 | 90 / 12 / 6 |
| Precision | 96% (94/98) | 66% (75/113) | 89% (94/106) | 88% (90/102) |
| Recall | 98% (94/96) | 79% (75/95) | 98% (94/96) | 94% (90/96) |
| F1 | 0.969 | 0.721 | 0.931 | 0.909 |
| **Traps wrongly confirmed** | 0% (0/44) | **11% (5/44)** | 0% (0/44) | 0% (0/44) |
| Confirmed without a real quote | 0/183 | 1/189 | 0/219 | 0/210 |
| Quote is exactly where it says | 183/183 | Not applicable | 219/219 | 210/210 |
| Quote carries the value | 64/64 | 64/67 | 72/73 | 71/72 |
| Budget right / wrong budgets confirmed | 22 of 22 / 0 | 18 of 22 / 6 | 22 of 22 / 3 | 22 of 22 / 3 |
| Delivery date right / wrong dates confirmed | 9 of 10 / 0 | 10 of 10 / 2 | 9 of 10 / 0 | 9 of 10 / 0 |
| Contradictions found | 9 of 10 | 2 of 10 | 9 of 10 | 9 of 10 |
| Refusals found | 10 of 10 | 6 of 10 | 10 of 10 | 10 of 10 |
| "Later" found | 5 of 5 | 1 of 5 | 5 of 5 | 5 of 5 |
| Open points shown as open | 20 of 20 | 11 of 20 | 20 of 20 | 20 of 20 |
| Coverage | 64% (117/183) | 67% (127/189) | 61% (134/219) | 60% (125/210) |
| Middle time per chat | 0.6 ms | 1.5 s | 1.5 s | 2.3 s |
| Questions that failed | Not applicable | 0 of 72 | 0 of 72 | 0 of 136 |

**20 cases, 17 chats**

| | Rules | AI only | Combined | Full BriefReady |
|---|---|---|---|---|
| Eligible / completed chats | 17 / 17 | 17 / 17 | 17 / 17 | 17 / 17 |
| Right / wrong / missed | 22 / 1 / 1 | 22 / 9 / 2 | 23 / 4 / 0 | 22 / 4 / 1 |
| Precision | 96% (22/23) | 71% (22/31) | 85% (23/27) | 85% (22/26) |
| Recall | 96% (22/23) | 92% (22/24) | 100% (23/23) | 96% (22/23) |
| F1 | 0.957 | 0.800 | 0.920 | 0.898 |
| **Traps wrongly confirmed** (by hand 1, see section 7) | 0% (0/19) | **21% (4/19)** | 0% (0/19) | 0% (0/19) |
| Confirmed without a real quote | 0/42 | 0/50 | 0/55 | 0/53 |
| Budget right / wrong budgets confirmed | 6 of 6 / 0 | 6 of 6 / 3 | 6 of 6 / 2 | 6 of 6 / 2 |
| Delivery date right / wrong dates confirmed | 4 of 4 / 0 | 4 of 4 / 1 | 4 of 4 / 0 | 3 of 4 / 0 |
| Contradictions found | 3 of 3 | 1 of 3 | 3 of 3 | 3 of 3 |
| Refusals found | 4 of 4 | 1 of 4 | 4 of 4 | 4 of 4 |
| Open points shown as open | 11 of 11 | 2 of 11 | 11 of 11 | 11 of 11 |
| Coverage | 71% (30/42) | 72% (36/50) | 67% (37/55) | 66% (35/53) |
| Middle time per chat | 0.6 ms | 1.5 s | 1.5 s | 2.5 s |
| Questions that failed | Not applicable | 0 of 17 | 0 of 17 | 0 of 31 |

![Wrong points that were called clear](charts/wrong-confirmations.svg)

![Precision and recall](charts/precision-recall.svg)

The wishes do not add up to the same total in every column (95 and 96, 23 and 24), because a few labels allow two answers.

## 7. Coverage

Between 28% and 40% of the confirmed points have **no label**: the goal of the project, file formats, length, platforms, tone. They are neither right nor wrong in these tables. The AI brings more points (219 against 183 in the combined column), and most of the extra ones have no label. **So the tables cannot say whether the extra points are good.** They are listed in `RESULTS.md`.

After the run we read all 106 confirmed points of the full version that no label could judge. This is our own reading, not part of the scores. Most only name the project ("Website for a gym"). **Three are wrong:**

- `fr-06` "Mahine ke end tak delivery" ("by the end of the month"). This is not an exact date and must stay open. The scorer did not see it, because the AI wrote it in Hindi. **Counted by hand, the full version confirmed 1 of 63 such points, not 0.** The AI alone had the same point, and there it is counted.
- `te-05` "First design needed by tomorrow". The client only asked if it is possible.
- `te-06` "website for Kavali". "Kavali" is Telugu for "I want". The AI took it for a place.

The meaning check said yes to `fr-06` and `te-05`. It does not look at the goal of a project, like `te-06`. We did not read the other columns this way.

## 8. Failure analysis

**AI only, 47 wrong points in both sets.** It put a real sentence under the wrong decision, took the last of two contradicting amounts as final, turned "later" into "no", and confirmed the budget of somebody's friend. In `fr-05` it wrote "Blog section included" where the client had left the blog out.

**Full BriefReady, 16 wrong points in both sets.** We read all 16 after the run. The labels and the scores stay as they are. In every one the client really said the words:

| What is wrong | Points |
|---|---|
| A true sentence under the wrong decision | Ad money (`hi-09`), a price per video (`te-09`) and a friend's price (`tr-02`) stand as the budget. The agreed price stands as the client's budget (`fr-08`, `fr-15`). Minutes (`te-09`) and words (`en-09`) stand as the number of pieces. A gallery page stands as the page count (`co-01`) |
| True, but the label file does not mention it | `hi-04`, `fr-04` cash on delivery. `co-06` Razorpay. `te-06` domain and hosting. `mo-05` hosting already paid. `hi-07` 3 reels |
| Right pages, but no number | `fr-01` |

**Is the scorer unfair to the AI?** Partly. The AI also names the decision a point belongs to, and the scorer trusts that name, as the app does. If the name is ignored and only the words are read, AI only gets precision 79% (71/90) and recall 75% on the 80, and 73% (19/26) and 79% on the 20. It still confirms 5 of 44 and 3 of 19 traps. The order of the four columns stays the same.

**Labels we doubt** were not changed: `hi-07` (the 3 reels are really stated), `gr-04`, and the missing labels in the table above.

## 9. Languages

Right / wrong / missed, both sets together.

| | Chats | Rules | AI only | Combined | Full BriefReady |
|---|---|---|---|---|---|
| English | 44 | 46 / 2 / 1 | 41 / 22 / 6 | 46 / 7 / 1 | 45 / 7 / 2 |
| Hindi in English letters | 18 | 26 / 3 / 1 | 20 / 12 / 7 | 27 / 4 / 0 | 24 / 4 / 3 |
| Telugu in English letters | 15 | 23 / 0 / 0 | 18 / 10 / 5 | 23 / 5 / 0 | 23 / 5 / 0 |
| Hindi script | 6 | 10 / 0 / 0 | 8 / 1 / 2 | 10 / 0 / 0 | 9 / 0 / 1 |
| Telugu script | 6 | 11 / 0 / 1 | 10 / 2 / 2 | 11 / 0 / 1 | 11 / 0 / 1 |

The groups are small. In Hindi script the full version missed a booking because the check wanted the word "online". Nobody who reads Hindi or Telugu has checked these labels.

## 10. Impact of the quote check (EvidenceGuard)

The model quoted well: in 238 of 239 confirmed points the words were really in the chat. So there was little to catch. The check took back 11 points: 2 were wrong, 6 were right, 3 have no label. The right ones were mostly numbers written another way, like "20 hazaar" for 20,000. In the combined version the rules found all of these again but one (`vo-03`).

What protects the client here is mostly **the rules**: they noticed contradictions, "not now" and "maybe", and the AI may not overrule them.

## 11. Impact of the meaning check

| Combined → Full | 80 cases | 20 cases |
|---|---|---|
| Points checked, points answered | 172, 172 | 44, 44 |
| Wrong confirmations corrected | 0 | 0 |
| Right confirmations taken back | 9 | 2 |
| Wrong confirmations left | 12 | 4 |
| New problems found | 0 | 0 |
| Precision | 88.7% → 88.2% | 85.2% → 84.6% |
| Recall | 97.9% → 93.8% | 100% → 95.7% |
| F1 | 0.931 → 0.909 | 0.920 → 0.898 |
| Traps wrongly confirmed | 0 → 0 | 0 → 0 |
| Extra requests | 64 | 14 |
| Extra time, middle | 0.7 s | 0.7 s |

**All 11 points it changed.** None was left out.

| Chat | They wrote | Point | Its quote | Before → after | The check said | Label | Effect |
|---|---|---|---|---|---|---|---|
| `hi-01` | R: Bhai mujhe kapdon ki dukaan ke liye website chahiye. Customers online payment kar sake. / A: Budget kitna hai? / R: 25k tak hai. / A: Photos kaun dega? / R: Photos main bhej dunga. | Client responsibility: Photos main bhej dunga | Photos main bhej dunga | Clear → Ask the client | partly: adds 'Client responsibility' which is not explicitly stated | content: yes | harmful |
| `hi-10` | R: Bhai jo tumne Sharma ji ke liye banaya tha waisa hi chahiye. / A: Kaunsi cheezein chahiye usme se? / R: Contact form to chahiye hi. Baaki kal batata hu. | Contact form included | Contact form to chahiye hi. | Clear → Ask the client | partly: Client requests a contact form, but the point claims it is already included, adding information not stated | contact: yes | harmful |
| `te-04` | R: Hotel ki website cheyyali, table booking kavali. / A: Online payment? / R: Payments ippudu vaddu. / A: Menu evaru istaru? / R: Menu maa manager pampistadu. | Online booking | table booking | Clear → Ask the client | partly: Client asked for table booking, not explicitly online booking. | booking: yes | harmful |
| `te-04` | R: Hotel ki website cheyyali, table booking kavali. / A: Online payment? / R: Payments ippudu vaddu. / A: Menu evaru istaru? / R: Menu maa manager pampistadu. | Later: Online payments | Payments ippudu vaddu | Clear → Ask the client | partly: Client said payments not now, without specifying online payments later. | pay: no or later | harmful |
| `na-03` | R: डॉक्टर के क्लिनिक की वेबसाइट चाहिए, अपॉइंटमेंट बुकिंग के साथ। / R: पेमेंट बाद में जोड़ेंगे। / A: कब तक चाहिए? / R: 10 मार्च 2027 तक। | Online booking | बुकिंग | Clear → Ask the client | partly: client mentions booking but does not specify it is online | booking: yes | harmful |
| `na-03` | R: डॉक्टर के क्लिनिक की वेबसाइट चाहिए, अपॉइंटमेंट बुकिंग के साथ। / R: पेमेंट बाद में जोड़ेंगे। / A: कब तक चाहिए? / R: 10 मार्च 2027 तक। | Later: Online payments | पेमेंट बाद में जोड़ेंगे | Clear → Ask the client | partly: client says payment will be added later but does not state it will be online | pay: later | harmful |
| `na-08` | R: మా హోటల్ కోసం వెబ్‌సైట్ కావాలి, టేబుల్ బుకింగ్ ఉండాలి. / R: బ్లాగ్ తర్వాత చూద్దాం. / A: ఎప్పటికి కావాలి? / R: 5 మార్చి 2027 లోపు. | Online booking | టేబుల్ బుకింగ్ | Clear → Ask the client | partly: Client mentions table booking but does not specify it must be online | booking: yes | harmful |
| `mo-02` | R: Can you build a 4 page website? / A: Yes, my price is ₹18,000. / R: 👍 | Page count: 4 | 4 page | Clear → Ask the client | no: client asked a question about building a 4‑page site, not a statement that the page count is 4 | pages: 4 | harmful |
| `vo-04` | R: (voice note) anna website kavali maa coaching center ki six pages undali inka online booking kuda kavali demo class kosam / R: (voice note) payment ippudu vaddu | Later: Online payments | (voice note) payment ippudu vaddu | Clear → Ask the client | partly: client said no payment now, but did not explicitly mention it will be online later | pay: no or later | harmful |
| `fr-05` | R: Gym ke liye website, chhe page. / A: Kab tak? / R: 5 March 2027 se pehle. / R: Trainer log ki photo hum bhejenge. Blog rehne do. | Delivery date: 5 March 2027 | 5 March 2027 | Clear → Ask the client | partly: client said "before 5 March 2027", not exactly that date | deadline: 5 March 2027 | harmful |
| `fr-09` | R: मुझे अपने क्लिनिक के लिए वेबसाइट चाहिए। चार पेज काफी हैं। / A: बजट? / R: बीस हजार रुपये तक। / R: ऑनलाइन पेमेंट नहीं चाहिए। | Excluded: payments | ऑनलाइन पेमेंट नहीं चाहिए। | Clear → Ask the client | partly: client only excluded online payments, not all payments | pay: no | harmful |

"Harmful" follows the label. Some of these are strict rather than wrong: "table booking" is not literally "online booking", and "before 5 March" is not "5 March". In the app such a point is not lost. It becomes a question to the client.

**Why it did not help.** It asks "do these words say this?" For all 16 wrong points the honest answer is yes. It is not told which decision the point will settle, so it cannot say "yes, but this is the ad money, not the budget". That is the next thing to try, in a new and separately named run.

## 12. Time

Measured on one Windows laptop on 25 December 2026, over a home connection, on free plans.

| Step, 80 cases | Middle | 95 of 100 faster than | Longest |
|---|---|---|---|
| Rules, on this computer | about 0.6 ms | about 2 ms | about 3 ms |
| Reading by Flash-Lite, with the network | 1.50 s | 5.86 s | 8.06 s |
| Checking quotes and joining | under 1 ms | under 1 ms | a few ms |
| Meaning check, with the network | 0.72 s | 1.19 s | 1.42 s |
| – the model itself | 0.28 s | 0.63 s | 1.02 s |
| – the provider's queue | 0.28 s | 0.32 s | 0.32 s |
| Full, from start to end | 2.28 s | 7.73 s | 9.00 s |

The first usable result is the rules' result, after about a millisecond of work. Google does not say how long its model worked, so for reading only the time with the network is known. The pauses we added to respect the free limits (24 and 6 minutes) are in none of these times.

**The app's first choice was slow that day.** We also asked `gemini-flash-latest` (it answered as `gemini-3.8-flash`) to read the 20 cases. **This extra run is not complete: 8 of 17 chats.** It stopped because Groq's free plan allows 100 questions a day. The 9 readings it finished took 40 to 71 seconds each, the middle one 56 seconds. Flash-Lite needed 1.5 seconds. The same 8 chats, read by both:

| 8 chats | Flash-Lite: right / wrong / missed, traps | Flash: right / wrong / missed, traps |
|---|---|---|
| AI only | 12 / 6 / 2, 2 of 9 | 13 / 4 / 1, 1 of 9 |
| Combined | 14 / 3 / 0, 0 of 9 | 14 / 4 / 0, 1 of 9 |
| Full BriefReady | 13 / 3 / 1, 0 of 9 | 13 / 4 / 1, 1 of 9 |

The trap is `fr-06` again. Flash wrote it in English, so the scorer saw it. 8 chats are too few to say which model reads better. What matters: the app waits only 15 seconds for Gemini and then lets Groq read. On a day like this the first choice would never answer in time.

## 13. The run

| | 80 cases | 20 cases |
|---|---|---|
| Requests to Gemini | 78 | 17 |
| Requests to Groq | 64 | 14 |
| Answered "busy" (503) and sent again | 6 | 0 |
| Questions that failed in the end | 0 | 0 |
| Another model stepped in | 0 | 0 |
| Tokens in / out | 59,954 / 34,016 | 14,298 / 8,032 |

The 80 include the pilot of 5 chats, asked with the same settings.

## 14. Limits

- Made-up chats, already seen, labels not checked by a second person.
- One run. Another day the same model can answer differently.
- The live app's first model has only the small, unfinished extra run above. When Gemini is slow, the app lets Groq read. **That reading was not measured.**
- Prices, payments and later requests are always handled by rules and are not part of this comparison.
- Found on the way, not changed: the step that hides names also hides "bhej dunga" in "Photos main bhej dunga" ("I will send the photos"), because it takes "main" for "I am". The AI then reads "Photos main [NAME]". In `hi-01` the rules still found the point.

## 15. Do it again

From `apps/web`. The keys are read from `services/api/.env` and never shown. It uses your free quota.

```powershell
npm run eval:compare
```

makes the tables again from the saved answers, without asking an AI. To ask again, give the run its own name:

```powershell
npm run eval:chats -- --live --tag again --reader gemini-flash-lite-latest --checker openai/gpt-oss-120b
```

It saves after every chat and goes on where it stopped. To finish the small extra run on another day:

```powershell
npm run eval:chats -- --live --file eval/chats/fresh.jsonl --tag flash --reader gemini-flash-latest --checker openai/gpt-oss-120b
```

It needs the same app code as before and refuses to go on otherwise. Add `--file eval/chats/fresh.jsonl` for the 20 cases, and `--estimate` instead of `--live` to see the size first.

## 16. Conclusions

1. An AI alone is not safe enough to write an agreement from. Here it confirmed 9 of 63 points that should have stayed open.
2. Rules and checks around the AI removed 8 of those 9, and two thirds of the wrong points that have a label.
3. The meaning check worked technically every time, but on these chats it made the result slightly worse. We keep it as a question to the client, and we do not claim that it improves accuracy.
4. Only real chats, labelled by people, can show how much the AI adds. [How to collect them](../../apps/web/eval/human/README.md)
