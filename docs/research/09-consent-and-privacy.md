# 09 Asking to use a real chat

Real chats are used only when **both** the freelancer and the client say yes.

Message to send:

> Hi! We are students building a free tool that turns client chats into a clear project plan. May we use our chat about [project] to test it? We will first remove names, phone numbers, addresses, company names, links and payment details. We will use it only to test the tool. You can say no, and you can ask us to delete it later.

Before a chat goes into `apps/web/eval/chats/real.jsonl`:

1. Both people said yes in writing. Keep the proof privately, not in this project.
2. Replace names with R, A, or a made-up name.
3. Remove phone numbers, emails, addresses, company names, links, bank and UPI details.
4. Change the amounts and dates a little if they could show who it is. Keep the meaning.
5. A second person reads it and looks for anything private.
6. One person writes the labels. Another checks them. Only then set `"annotation":"checked"`.
7. If someone asks for deletion, delete the line and run the test again.
