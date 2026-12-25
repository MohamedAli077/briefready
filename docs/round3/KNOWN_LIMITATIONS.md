# Known limitations

**Reading messages**
- Rules look for words. A new way to say the same thing can be missed or read wrong. Read every line before you send it.
- The tests use made-up chats. How well it does on real chats is not known yet.
- The AI sometimes files a true sentence under the wrong decision, for example ad money as the budget. The meaning check does not notice this. [Details](AI_COMPARATIVE_EVALUATION.md)
- The step that hides names also hides "bhej dunga" in "Photos main bhej dunga", so the AI cannot read those words. The rules still can.
- Hindi and Telugu work for common phrases. Long sentences and local spellings are weaker. The wording was not checked by a native reader.
- Voice notes can be heard wrong, above all names and numbers.
- Pictures, screenshots and links in a chat are not read. The app says so and asks for a description.
- An hour like "5 PM IST" is kept as written. It is not turned into another time zone.
- "Rehne do" is read as "leave it out". Sometimes it means "keep it as it is".

**Agreements**
- An approval link shows that somebody with the link said yes and typed a name. It does not prove who they are. It is a clear record, not a digital signature and not legal advice.
- "Approved on a call" or "in a message" is written down by the freelancer. BriefReady says so and does not check it.
- Payments are typed in by hand. BriefReady never sees a bank account.
- Working days are Monday to Friday. Public holidays are not known. A date that you choose yourself is shown with calendar days.
- After any new word in a request you are asked to check your price again, also when the new word changes nothing. One click keeps it.
- One person can be marked as having the final word. There are no separate rights for price, design and so on.
- Accepting finished work by link says nothing about payment, and a typed name is not proof.
- Two currencies are never added up or converted. Taxes are not worked out.
- Agreements approved with the Round 2 version kept no exact copy. Their PDF says that it was put together later.
- The time of an approval is shown in the reader's own time, without naming the time zone.

**Privacy**
- Hiding phone numbers, emails, passwords and cards works by pattern. Unusual forms can slip through.
- A voice recording cannot be cleaned before the AI hears it. The app asks first.
- Dictation uses the browser. Chrome sends the sound to Google.
- The live site runs Round 3 since 25 December 2026, but without a permanent database: accounts and client links are lost when it restarts.

**Two devices**
- When two devices change the same project, both versions are kept, one as a copy. They are not merged.
- A project deleted on one device comes back if another device still has unsent changes to it.
- A link that could not be cancelled is tried again only while the app is open.

**Running it**
- The Docker image was never built here. Its steps were done by hand.
- Not tested: Firefox, Safari, real phones, screen readers, many people at once.
- On Render's free plan, accounts, saved projects and links are cleared at every restart until a permanent database is connected.
- The free plan sleeps. The first visit can take about a minute.
- Free AI limits are small: Groq allows 100 questions a day, and Google's bigger model only about 20. On 25 December 2026 that bigger model took about a minute per chat, so the app would switch to the backup after 15 seconds.
- Free AI limits can run out. The app then uses its built-in rules and says so.
