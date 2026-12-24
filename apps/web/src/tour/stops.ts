/** What must be true on screen for a stop. "act" is the one thing the tour does for the visitor when it arrives. */
export interface Stop { step: 1 | 2 | 3 | 4; /** The small tabs to open. */ part?: { read?: "message" | "map"; ask?: "pick" | "reply"; approve?: "card"; extra?: "new" | "story" }; target: string; act?: "reply" | "approve" | "extra"; title: string; text: string }
export const STOPS: Stop[] = [
  { step: 1, part: { read: "message" }, target: ".rthread", title: "A real client message", text: "Ramesh wants an online shop. His chat is messy, and he changed his budget halfway. Every highlighted phrase is something BriefReady understood." },
  { step: 1, part: { read: "map" }, target: ".threads", title: "Nothing is made up", text: "Each line of the agreement is tied to Ramesh’s own words. The numbers match his words to the line. Lines without a number are things he never said." },
  { step: 2, part: { ask: "pick" }, target: ".stairs", title: "Ask what matters most", text: "Seven things are missing, but two answers lift the score from 43 to 67. One click writes the message with just those two." },
  { step: 2, part: { ask: "reply" }, target: ".changes", act: "reply", title: "Ramesh answers", text: "We pasted his reply for you. The score went up, and those two decisions are settled." },
  { step: 3, part: { approve: "card" }, target: ".agr", title: "One clear agreement", text: "What he confirmed, what you will assume, and what is still open, kept apart. No surprises later." },
  { step: 3, part: { approve: "card" }, target: ".agr", act: "approve", title: "The client says yes", text: "Ramesh can open a link on his phone and slide to agree. In this tour we said yes for him, and the scope is now locked." },
  { step: 4, part: { extra: "new" }, target: ".xtable", act: "extra", title: "Then he asks for more", text: "A blog and a wishlist. The blog was already agreed. The wishlist is new work, so you can charge for it." },
  { step: 4, part: { extra: "story" }, target: ".life", title: "The whole story in one picture", text: "Every message, the moment he said yes, and what was asked for after it." },
];
