/** What must be true on screen for a stop. "act" is the one thing the tour does for the visitor when it arrives. Without a step it happens on the page with the message box. */
export const PHASES = ["Paste", "Read", "Ask", "Agree", "Extra work"];
export interface Stop { phase: 0 | 1 | 2 | 3 | 4; step?: 1 | 2 | 3 | 4; /** The small tabs to open. */ part?: { read?: "message" | "map" | "open"; ask?: "pick" | "send" | "reply"; approve?: "card"; extra?: "new" | "story" }; target: string; act?: "paste" | "read" | "reply" | "approve" | "extra"; title: string; text: string; /** The words on the button that goes on. */ next?: string }
export const STOPS: Stop[] = [
  { phase: 0, target: ".composer", title: "This is a demo project", text: "Ramesh is a made-up client, and nothing here is saved to your clients. We will do the same steps you would do for a real one.", next: "Start" },
  { phase: 0, act: "paste", target: ".composer", title: "Paste the client’s message", text: "Everything starts here. Paste a message or import a WhatsApp chat. We put in the chat with Ramesh for you." },
  { phase: 0, target: ".composer .btn.primary", title: "Review the request", text: "One click, and BriefReady reads the whole chat.", next: "Review request" },
  { phase: 1, step: 1, act: "read", part: { read: "message" }, target: ".rthread", title: "Here is what it found", text: "Ramesh wants an online shop. His chat is messy, and he changed his budget halfway. Every highlighted phrase is something BriefReady understood." },
  { phase: 1, step: 1, part: { read: "map" }, target: ".threads", title: "Nothing is made up", text: "Each line of the agreement is tied to Ramesh’s own words. The numbers match his words to the line. Lines without a number are things he never said." },
  { phase: 1, step: 1, part: { read: "open" }, target: ".rpanel", title: "What he did not say", text: "These points are still open. Without them, a price is a guess. So the next step is to ask." },
  { phase: 2, step: 2, part: { ask: "pick" }, target: ".stairs", title: "Ask what matters most", text: "Seven things are missing, but two answers lift the score from 43 to 67. One click writes the message with just those two." },
  { phase: 2, step: 2, part: { ask: "send" }, target: ".apreview", title: "Send the questions", text: "The message is written for you. Send it on WhatsApp or by email, or send a link that Ramesh answers by tapping." },
  { phase: 2, step: 2, part: { ask: "reply" }, target: ".changes", act: "reply", title: "Ramesh answers", text: "We pasted his reply for you. The score went up, and those two decisions are settled." },
  { phase: 3, step: 3, part: { approve: "card" }, target: ".agr", title: "One clear agreement", text: "What he confirmed, what you will assume, and what is still open, kept apart. No surprises later." },
  { phase: 3, step: 3, part: { approve: "card" }, target: ".agr", act: "approve", title: "The client says yes", text: "Ramesh can open a link on his phone and slide to agree. In this tour we said yes for him, and the scope is now locked." },
  { phase: 4, step: 4, part: { extra: "new" }, target: ".xtable", act: "extra", title: "Then he asks for more", text: "A blog and a wishlist. The blog was already agreed. The wishlist is new work, so you can charge for it." },
  { phase: 4, step: 4, part: { extra: "story" }, target: ".life", title: "The whole story in one picture", text: "Every message, the moment he said yes, and what was asked for after it." },
];
