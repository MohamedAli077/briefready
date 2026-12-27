import { parseChat } from "../chat";
import { arrivals, iso, longDate, METHOD, moneyOf, type Book, type Method } from "./book";
import { show } from "./money";

/** One thing that happened. "app" times were saved when it happened. "you" dates were typed by the freelancer, and nobody checked them. */
export interface Event { day: string; ts: number; text: string; source: "app" | "you" | "chat"; how?: string; v?: number }

export function eventsOf(book: Book, raw = ""): Event[] {
  const out: Event[] = [], cur = moneyOf(book.deal);
  const typed = (d: string | undefined, text: string) => { if (d) out.push({ day: d, ts: +new Date(d + "T12:00:00"), text, source: "you" }); };
  const first = parseChat(raw)[0], m = first?.date.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/);
  // Read as day first, like Indian phones write it. Left out when that is not possible.
  if (m && +m[2] <= 12) typed(`${m[3].length === 2 ? "20" + m[3] : m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`, "First message in the chat.");
  if (out[0]) out[0].source = "chat";
  for (const l of book.log) out.push({ day: iso(new Date(l.ts)), ts: l.ts, text: l.text, source: "app", how: l.how ? METHOD[l.how as Method] : undefined, v: l.v });
  for (const o of book.orders) if (o.sentAt) out.push({ day: iso(new Date(o.sentAt)), ts: o.sentAt, text: `Offer sent: ${o.title}${o.cost ? `, ${show(Math.abs(o.cost), moneyOf(o.next?.deal) || cur)} ${o.cost < 0 ? "less" : "more"}` : ""}.`, source: "app" });
  for (const p of book.deal.pays) if (p.state === "paid" || p.state === "partial") typed(p.on, `${p.title}: ${p.state === "paid" ? "paid" : "part paid"}${p.got ?? (p.state === "paid" ? p.minor : undefined) ? `, ${show((p.got ?? p.minor)!, cur)}` : ""}${p.ref ? `, reference ${p.ref}` : ""}.`);
  for (const x of book.cash ? arrivals(book.cash) : []) typed(x.on, `Money received: ${show(x.minor, cur)}.`);
  for (const w of book.waits) if (w.state === "received") typed(w.got, `Received: ${w.what}${w.due && w.got && w.got > w.due ? `, due ${longDate(w.due)}` : ""}.`);
  for (const r of book.rounds) typed(/^\d{4}-\d\d-\d\d$/.test(r.at) ? r.at : undefined, `Round of changes: ${r.what}.`);
  return out.sort((a, b) => a.ts - b.ts);
}

/** The record as plain text that a client can read too. */
export function recordText(name: string, who: string, book: Book, raw = ""): string {
  const L = [`Project record: ${name}`, `Client: ${who}`, `Made on ${longDate(iso(new Date()))}`, ""];
  for (const e of eventsOf(book, raw)) L.push(`${longDate(e.day)}: ${e.text}${e.how ? ` ${e.how}.` : ""}${e.source === "you" ? " (date typed by the freelancer)" : ""}`);
  L.push("", "This is the freelancer’s own record. Lines marked “date typed by the freelancer” were not checked by anyone. It is not a legal document.");
  return L.join("\n");
}
