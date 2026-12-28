# How it works, and what comes next

```mermaid
flowchart LR
  F[Voice note, photo or scan] -- after asking --> V[AI turns it into text]
  V --> M
  M[Client message or WhatsApp chat] --> H[Hide phone numbers, emails, passwords and common address forms]
  M --> R[Built-in rules]
  H --> A[AI reader: Gemini, Groq as backup]
  A --> Q{Is the quote really in the message?}
  Q -- no --> X[Not clear, so it is a question]
  Q -- yes --> C[Meaning check, Groq first: does the quote say this?]
  R --> P[Points: clear, vague, missing]
  C --> P
  P --> K[Questions link, in English, Hindi or Telugu]
  K --> P
  P --> G[Agreement: work, price, payments, date]
  G --> Y[Approval link: client says yes]
  Y --> E[Extra work: priced change, new version]
  E --> Y
  Y --> W[Finished work link: client accepts each item]
```

- **Web app:** React and TypeScript. The rules run in the browser, so it works with no AI.
- **Private details:** typed text is cleaned by pattern before it goes to an AI. A voice note, a photo or a scan cannot be cleaned first, so the app asks before it sends one. A PDF with real text is read without AI.
- **Quote check:** the quote has to be in the message, and the numbers of the point have to be in the quote. Two amounts with swapped names are noticed when the names are budget, total, advance, deposit or balance, with the name before or after the amount.
- **Meaning check:** it looks at the clear points that have a quote, up to 60 at a time, while the free AI limit lasts. It prefers Groq when Gemini read the message, but can fall back to the same provider.
- **Server:** FastAPI. It holds the AI keys, accounts, projects and links.
- **Database:** one file on your computer, or PostgreSQL online.
- **One yes among waiting offers:** a link takes one answer. When offers for the same version wait at the same time, the database lets only one of them get a yes, also when two answers arrive together. An offer made after that yes no longer belongs to this group, so two offers made then could both get a yes.
- **One source for the agreement:** the card, the client's page, the message and the PDF come from the same data. The client's page is in three languages. The message and the PDF are in English. The client's budget is shown only to the freelancer, also when the client says it twice, as long as the app recognises the line as a budget. The freelancer should look at the client's view before sending.

## Next steps

| When | What | How we will know it works |
|---|---|---|
| First week | The database is online since 25 December. Watch it, restore a test backup, and let 5 freelancers try the app | No link is lost for 7 days |
| First month | 30 real chats, with permission, labelled by two people | Publish the result, good or bad |
| First month | Native readers check all Hindi and Telugu lines | Every line has a name next to it |
| Second month | Reads pictures inside a chat export, separate say in price and design, hosting that does not sleep | Tried on 10 real projects |
| Third month | One more language as a pilot, once Hindi and Telugu are checked by native readers | It passes the same tests, also for "only if" and "not now" |
| Third month | Ready-made agreements for more kinds of work, and asking our first users what a paid plan should cost | Used in real projects, and a price only after those talks |
