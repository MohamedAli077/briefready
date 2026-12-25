# Known limitations

**Reading messages**
- Rules look for words. A new way to say the same thing can be missed or read wrong. Read every line before you send it.
- The tests use made-up chats. How well it does on real chats is not known yet.
- The AI sometimes files a true sentence under the wrong decision, for example ad money as the budget. The meaning check does not notice this. [Details](AI_COMPARATIVE_EVALUATION.md)
- The step that hides names works by pattern. It can still hide a normal word, or miss a name. The rules read the full text either way.
- When a client changes the budget, the date or the kind of work, the latest clear message counts. Unusual ways to say it can be missed.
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
- The time of an approval is shown in the reader's own time, with the time zone. Older approvals may not name it.

**Accounts**
- The email address is not checked at sign-up, so an account does not prove who owns it.
- A forgotten password cannot be reset yet, and the email address cannot be changed. Both need an email service. The sign-up page says so about the password.

**Privacy**
- Hiding phone numbers, emails, passwords and cards works by pattern. Unusual forms can slip through.
- A voice recording cannot be cleaned before the AI hears it. The app asks first.
- Dictation uses the browser. Chrome sends the sound to Google.
- The live site runs Round 3 and keeps its data in a PostgreSQL database since 25 December 2026. No automatic backup is set up by us. The database provider's free plan can go back up to 6 hours. Users can download their own projects with **Backup** on the projects page.

**Two devices**
- When two devices change the same project, both versions are kept, one as a copy. They are not merged.
- A project deleted on one device comes back if another device still has unsent changes to it.
- A link that could not be cancelled is tried again only while the app is open.

**Running it**
- The Docker image was never built here. Its steps were done by hand.
- Not tested: Firefox, Safari, real phones, screen readers, many people at once.
- The free plan sleeps. The first visit can take about a minute.
- Free AI limits are small: Groq allows 100 questions a day, and Google's bigger model only about 20. On 25 December 2026 that bigger model took about a minute per chat, so the app would switch to the backup after 15 seconds.
- Free AI limits can run out. The app then uses its built-in rules and says so.
