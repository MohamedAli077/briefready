# How it works, and what comes next

```mermaid
flowchart LR
  M[Client message, WhatsApp chat or voice note] --> H[Hide phone numbers, emails, passwords]
  M --> R[Built-in rules]
  H --> A[AI: Gemini, then Groq]
  A --> Q{Is the quote really in the message?}
  Q -- no --> X[Left out]
  Q -- yes --> C[Meaning check: does the quote say this?]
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
- **Server:** FastAPI. It holds the AI keys, accounts, projects and links.
- **Database:** one file on your computer, or PostgreSQL online.
- **One yes for each version:** the database itself refuses a second one, also when two arrive together.
- **One source for the agreement:** the card, the client's page, the message, the PDF and every saved version come from the same data.

## Next steps

| When | What | How we will know it works |
|---|---|---|
| First week | Permanent database, 5 freelancers try it | No link is lost for 7 days |
| First month | 30 real chats, with permission, labelled by two people | Publish the result, good or bad |
| First month | Native readers check all Hindi and Telugu lines | Every line has a name next to it |
| Second month | Reads pictures inside a chat export, separate say in price and design | Tried on 10 real projects |
| Third month | Tamil, Kannada, Marathi and Bengali | Same test set in each language |
