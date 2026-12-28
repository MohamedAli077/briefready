/** How the client answers each decision on a phone: an amount, a date, or choices to tap. Typing is always possible. */
export type Kind = "text" | "money" | "date" | "choice" | "many";
const C = (...o: string[]) => ({ kind: "choice" as Kind, options: o });
const M = (...o: string[]) => ({ kind: "many" as Kind, options: o });
export const ANSWERS: Record<string, { kind: Kind; options: string[] }> = {
  budget: { kind: "money", options: [] },
  adbudget: { kind: "money", options: ["No paid ads"] },
  deadline: { kind: "date", options: [] },
  content: C("I will send everything", "I send photos, you write the text", "Please make it all for me"),
  acceptance: C("When every agreed item works", "After I check it for one week"),
  pages: M("Home", "About us", "Products", "Services", "Gallery", "Menu", "Booking", "Cart", "Blog", "Contact"),
  hosting: C("I will handle it", "Please handle it for me"),
  design: C("I have brand colours", "I like another website", "You suggest a design"),
  gateway: M("Razorpay", "UPI", "PhonePe", "Paytm", "Cash on delivery"),
  fulfilment: C("Home delivery", "Store pickup", "Both"),
  products: C("I will do it", "Please do it for me"),
  accounts: C("Guest checkout is enough", "Customers need accounts"),
  booking: C("Table reservations", "Food ordering", "Both"),
  menu: C("I will send everything", "Please make it all for me"),
  platform: C("Android", "iPhone", "Both"),
  backend: C("Nothing exists yet"),
  auth: M("Phone OTP", "Google", "Email and password"),
  notifications: C("No notifications"),
  store: C("You publish it on my account", "I will publish it"),
  deploy: C("API", "Dashboard", "Report"),
  count: C("1 video", "5 videos", "10 videos"),
  length: C("30 seconds", "60 seconds", "5 minutes"),
  format: C("Vertical, for Reels and Shorts", "Horizontal, for YouTube", "Both"),
  revisions: C("1 round", "2 rounds", "3 rounds"),
  music: C("Royalty-free is fine", "I need licensed music"),
  platforms: M("Instagram", "Facebook", "LinkedIn", "YouTube", "Google Ads"),
  output: C("3 posts per week", "5 posts per week", "1 post every day"),
  goal: M("More sales", "More enquiries", "More followers"),
  duration: C("1 month", "3 months", "6 months"),
  approval: C("I approve every post", "You can post without asking"),
  pieces: C("4 pieces", "8 pieces", "12 pieces"),
  words: C("500 words", "1,000 words", "1,500 words"),
  tone: C("Formal", "Friendly", "Technical"),
  publishing: C("I will publish it", "You publish it"),
  formats: M("PNG", "SVG", "PDF", "JPG"),
  concepts: C("1 concept, 1 revision", "2 concepts, 2 revisions", "3 concepts, 3 revisions"),
  usage: C("I own all rights"),
};
/** These choices start an answer but do not finish it: the freelancer still needs to know which one, or how many. */
export const HALF = new Set(["I have brand colours", "I like another website", "More sales", "More enquiries", "More followers"]);
/** What is still missing after a half answer. The client is not asked the first question again. */
export const NEXT: [string, string][] = [
  ["I have brand colours", "Which brand colours should I use? Send the colour codes or name them."],
  ["I like another website", "Which website do you like, and what do you like about it?"],
  ["More sales", "How many more sales would make this a success, and by when?"],
  ["More enquiries", "How many enquiries would you like each month?"],
  ["More followers", "How many followers would you like, and by when?"],
];
const SEVERAL = "Which numbers would make this a success, and by when?";
export const FOLLOW_UPS = new Set([...NEXT.map(n => n[1]), SEVERAL]);
export const nextAsk = (rs: { text: string; status: string; why: string }[]): string | undefined => {
  const half = rs.find(r => r.status === "Unclear" && /answered this through the link/.test(r.why)), said = half ? NEXT.filter(([x]) => half.text.includes(x)) : [];
  return said.length > 1 ? SEVERAL : said[0]?.[1];
};
