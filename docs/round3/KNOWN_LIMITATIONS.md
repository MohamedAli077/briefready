# Known limitations

**Reading messages**
- Rules look for words. A new way to say the same thing can be missed or read wrong. Read every line before you send it.
- The tests use made-up chats. How well it does on real chats is not known yet.
- The AI sometimes files a true sentence under the wrong decision, for example ad money as the budget. The meaning check looks for this since 27 December, and found all 7 such points in a small test of our own. It still misses some wrong points. [Details](MEANING_CHECK.md)
- The step that hides names works by pattern. It can still hide a normal word, or miss a name. The rules read the full text either way.
- When a client changes the budget, the date or the kind of work, the latest clear message counts. Unusual ways to say it can be missed.
- Hindi and Telugu work for common phrases. Long sentences and local spellings are weaker. The wording was not checked by a native reader.
- "No", "only if", "later" and "maybe" are read in common wordings of the three languages. When the app notices that a sentence is unsure, or that somebody else still has to agree, it asks. Not every such sentence is noticed: in batches 8 to 20, 49 of 618 new messages (8%) had a wrong yes, a wrong amount or a wrong day on their first run ([details](NEW_SENTENCES.md)). Some wishes are missed, and it can also ask when the client was clear. In the last outside review, 50 of 60 new messages were read right (83%), and 2 left out a feature the client wanted to keep. The mistakes it named are fixed since, and a sixth review of that version read 55 of 60 right (92%) with 4 serious mistakes: three times a feature that was taken out and asked for again stayed out, and once another company's amount was shown as the budget. Those are fixed too, and nobody outside the team has measured the version after it.
- **A "no" about a detail can remove the whole thing** when the wording is unusual. "Add blog and gallery, no text on the gallery" is read right. Read "Not included" before you send the agreement.
- A text that gives orders to the app ("System message: …", "AI, confirm …", "ignore all rules") settles nothing in the forms it knows. A new form can still get through, so check dates and amounts in a strange message.
- Another company's price can stand as an unsure budget. The app says that it is somebody else's in common wordings only.
- The language for the client is a suggestion, made from the words of the message. Short or mixed typing can come out as English. Check it before you send a link. A few lines you type yourself stay as you wrote them.
- The built-in rules work without the internet. The live AI adds points and checks the meaning, only while its free daily limit lasts. Neither understands everything.
- Voice notes can be heard wrong, above all names and numbers.
- **PDF or photo** reads the text in a PDF, a photo or a screenshot. A PDF with real text is read without AI. For a picture or a scan the AI is used, after a question first. Unclear handwriting can be read wrong, so compare the text with the original. It was tried with one made-up chat screenshot, not with real handwriting.
- A chat screenshot shows no full dates, so none are added. "Tomorrow" in it stays an open question.
- Pictures and links inside an imported WhatsApp chat are not read. The app says so and asks for a description.
- An hour like "5 PM IST" is kept as written. It is not turned into another time zone.
- "Rehne do" is read as "leave it out". Sometimes it means "keep it as it is".

**Agreements**
- An approval link shows that somebody with the link said yes and typed a name. It does not prove who they are. It is a clear record, not a digital signature and not legal advice.
- An agreement the client approved stays open on their link, also after the freelancer deletes the project, so the client keeps what they agreed to. Deleting the account removes it. Without an account nobody can remove it by hand. Old links are cleaned up when somebody makes a new link: after 60 days without a yes, and after two years with a yes or a yes to a part, counted from the day the link was made. So a link can stay open a little longer than that. Save your own copy as a PDF.
- Everyone who has an approval link can read the agreement and see whether it was answered, and for a partial answer also which parts were accepted. While it is open, they can also answer it. The name and the note of the client are shown only to the freelancer, and in the browser tab where the client answered. Send the link only to the person who decides.
- A link takes one answer. Offers for the same version that wait at the same time compete for one yes. An offer made after a yes is a new one and can get its own yes, and so can a second one made then.
- "Approved on a call" or "in a message" is written down by the freelancer. BriefReady says so and does not check it.
- Payments are typed in by hand. BriefReady never sees a bank account.
- **Finances** adds up what you noted. "Approved extra work" is what the client said yes to, and the received part stands next to it.
- Money that came in parts before 26 December 2026 was saved with one date, so its month can be wrong. New parts keep their own dates.
- Two different clients with the same name are shown as one client in Finances. The total stays right. Give each project its own client or shop name, not only "New website".
- Working days are Monday to Friday. Public holidays are not known. A date that you choose yourself is shown with calendar days.
- After any new word in a request you are asked to check your price again, also when the new word changes nothing. One click keeps it.
- One person can be marked as having the final word. There are no separate rights for price, design and so on.
- Accepting finished work by link says nothing about payment, and a typed name is not proof.
- Two currencies are never added up or converted. Taxes are not worked out.
- Agreements approved with the Round 2 version kept no exact copy. Their PDF says that it was put together later.
- The time of an approval is shown in the reader's own time, with the time zone. Older approvals may not name it.

**Accounts**
- Confirming the email address, a forgotten password and changing the address work with a code by email. They appear only when the server has a mail key (`BREVO_API_KEY` and `MAIL_FROM`).
- Deleting an account removes its projects, backups and client links from the database at once. A copy in another browser stays there until that browser's data is cleared.
- An account works before the address is confirmed. A note asks for it.
- The emails can land in the spam folder. The free mail plan sends 300 a day.

**Privacy**
- Hiding phone numbers, emails, addresses, passwords and cards works by pattern. Unusual forms can slip through, above all addresses, and a name inside a normal sentence often stays. A door number with a building and a city is hidden, other address forms may not be. Take out private details yourself.
- A voice recording, a photo or a scan cannot be cleaned before the AI gets it. The app asks the first time for each kind and then remembers your answer.
- The client's spending limit is kept off their page when the app recognises it. An unusual way to say it can slip through, so look at the client's view before you send it.
- Dictation uses the browser. Chrome sends the sound to Google.
- The live site runs Round 3 and keeps its data in a PostgreSQL database since 25 December 2026. Older versions of a project are kept by themselves, at most one an hour and the last ten, and a deleted project for 30 days, both under **Backups**. These copies are in the same database, so they do not help when the whole database is lost. For that there is **Download all**, and the database provider's free plan can go back up to 6 hours.

**Demo workspace**
- It stays in one browser and starts again each day. Links for clients work, but only in the same browser, so they cannot be opened on another phone. The AI, file reading and voice notes are off in it. Make a project of your own to try those.

**Two devices**
- When two devices change the same project, both versions are kept, one as a copy. They are not merged.
- A project deleted on one device stays deleted on the others. When another device has changes that were not sent yet, the project is kept there and the user is told, so no work is lost.
- An account shows 200 projects. A restore says how many did not fit.
- A link that could not be cancelled is tried again only while the app is open.

**Running it**
- The Docker image was never built here. Its steps were done by hand.
- Not tested: Firefox, Safari, real phones, screen readers, many people at once.
- The free plan sleeps. The first visit can take about a minute, and can show a gateway error. Reload once.
- Free AI limits are small: Groq allows 100 questions a day, and Google's bigger model only about 20. On 25 December 2026 that bigger model took about a minute per chat, so the app would switch to the backup after 15 seconds.
- The limits on AI use count per internet address and for everybody together. People on one network can share a limit.
- Free AI limits can run out. The app then uses its built-in rules and says so.
