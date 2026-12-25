import { analyze } from "./analyze";
import { agreementOf } from "./approval/agreement";
import { clientText, parseChat } from "./chat";
import { iso, longDate, newBook, type Book, type Deal } from "./deal/book";
import type { Project } from "./store";
import { contextOf } from "./when";

/** A whole made-up project for showing the app: agreed, waiting for late photos, and with a new wish in the box. Nobody in it is real. */
const TAG = "demo-";
export const isExample = (id: string) => id.startsWith(TAG);
export const EXAMPLE_CLIENT = "Sunita";
export const EXAMPLE_EXTRA = "Bhai bas ek chhota sa admin dashboard bhi add kar dena. Same budget mein ho jayega na?\nThe agreed payment button isn't working.";

export function exampleProject(today = new Date()): Project {
  const day = (n: number, h = 10, m = 0) => new Date(today.getFullYear(), today.getMonth(), today.getDate() + n, h, m);
  const chatDay = (d: Date) => `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
  const START = -16, DUE = -13, CAME = -1, END = 2;
  const line = (n: number, time: string, who: string, text: string) => `${chatDay(day(n))}, ${time} am - ${who}: ${text}`;
  const raw = [
    line(START, "10:02", EXAMPLE_CLIENT, "Bhai mujhe ek clothing website chahiye. 5 pages hona chahiye. Budget 25k tak hai."),
    line(START, "10:03", EXAMPLE_CLIENT, `${longDate(iso(day(END)))} tak complete chahiye. Logo aur images main bhej dunga.`),
    line(START, "10:04", EXAMPLE_CLIENT, "Payment online chahiye."),
    line(START, "10:05", EXAMPLE_CLIENT, "Login abhi nahi chahiye. Baad mein add karenge."),
    line(START, "11:20", "Ali", `Development cost will be ₹20,000. ₹5,000 advance and remaining ₹15,000 on delivery. Hosting is separate. Two design revisions included. All images required by ${longDate(iso(day(DUE)))}.`),
    line(START, "11:31", EXAMPLE_CLIENT, "₹20,000 is okay, confirmed. Start kar do."),
  ].join("\n");
  const msgs = parseChat(raw), ct = clientText(msgs, { me: "Ali" }), a = analyze(ct.text, ct.text.length, undefined, contextOf(msgs, ct.spans, ct.doubts));
  const name = "Example: clothing shop", id = TAG + today.getTime().toString(36);
  const deal: Deal = {
    price: { kind: "fixed", minor: 20000_00, cur: "INR" }, added: [], rounds: { n: 2 },
    pays: [{ id: "p1", title: "Advance", minor: 5000_00, when: "Before work starts", state: "paid", on: iso(day(START + 1)) }, { id: "p2", title: "Final payment", minor: 15000_00, when: "On delivery", state: "unpaid" }],
    costs: [{ id: "c1", what: "Hosting", cur: "INR", every: "year", by: "client", included: false, sure: "unknown" }],
  };
  const agreement = { ...agreementOf(a.reqs, "Ali", EXAMPLE_CLIENT, name, deal), n: 1, kind: "Website" }, at = day(START + 1, 9, 30);
  const said = at.toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
  const book: Book = { ...newBook(), deal,
    versions: [{ id: "demo-v1", n: 1, at: said, ts: +at, by: EXAMPLE_CLIENT, method: "message", reqs: a.reqs, deal, agreement, what: "First approved scope" }],
    waits: [{ id: "w1", what: "Logo and images", who: EXAMPLE_CLIENT, due: iso(day(DUE)), got: iso(day(CAME)), state: "received", blocks: true, quote: "Logo aur images main bhej dunga" }],
    log: [{ ts: +at, who: "client", text: "Version 1 approved.", how: "message", v: 1 }, { ts: +day(CAME, 9), who: "client", text: "Wrote: “Images bhejne mein thoda delay ho gaya.”", v: 1 }] };
  return { id, name, updated: Date.now(), score: 0, raw, me: "Ali", exclude: [], from: "", replies: [], weights: {}, reqs: a.reqs, removed: [], done: [], book,
    signed: { at: said, reqs: a.reqs, by: EXAMPLE_CLIENT, how: "message", deal, agreement, n: 1 } };
}
