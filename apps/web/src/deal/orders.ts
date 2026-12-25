import { agreementOf, isExcluded, type Agreement } from "../approval/agreement";
import { covers, name, type Change } from "../change";
import { SEP } from "../details";
import type { Requirement } from "../types";
import type { Edits } from "../assume";
import { active, addVersion, iso, longDate, say2, totalOf, type Book, type Deal, type Method, type Order } from "./book";
import { show } from "./money";
import type { Finding } from "./work";

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
/** "20 Jan 2027" as 2027-01-20. Without a year, or in a form that can be read two ways, there is no answer. */
export function dayOf(s: string): string | undefined {
  const m = s.toLowerCase().match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/), y = s.match(/\b20\d\d\b/)?.[0], d = s.replace(/\b20\d\d\b/, "").match(/\d{1,2}/)?.[0];
  if (/^\d{4}-\d{2}-\d{2}$/.test(s.trim())) return s.trim();
  if (!m || !y || !d) return;
  const day = new Date(+y, MONTHS.indexOf(m[1]), +d); return day.getDate() === +d ? iso(day) : undefined;
}
/** Working days are Monday to Friday. Holidays are not known here, so they are never guessed. */
export function plusDays(date: string, n: number, working = false): string {
  const d = new Date(date + "T00:00:00");
  if (!working) { d.setDate(d.getDate() + n); return iso(d); }
  for (let left = n; left > 0;) { d.setDate(d.getDate() + 1); if (d.getDay() % 6) left--; }
  return iso(d);
}

const LINK = (r: Requirement) => ["budget", "deadline"].includes(r.weightKey ?? "");
/** The scope as it would be after the change. Pure: the approved version it starts from is not touched. */
export function afterChange(base: Requirement[], fs: Finding[], id: string, newDate?: string): Requirement[] {
  let rs = base.map(r => ({ ...r }));
  const own = (text: string, f?: Finding, more: Partial<Requirement> = {}): Requirement => ({ id: `${id}-${rs.length}`, category: "feature", text, status: "Confirmed", why: "Part of a change the client agreed to.", source: "user_added", manual: "|" + text.toLowerCase(), evidence: f?.quote.trim() || undefined, ...more });
  for (const f of fs) {
    if (f.kind === "removed") { rs = rs.filter(r => !(r.status === "Confirmed" && r.text === f.signed)); rs.push(own("Excluded: " + (f.signed ?? f.label).toLowerCase(), f)); }
    else if (f.kind === "new" || f.kind === "over" || f.kind === "maintenance") {
      const t = name(f as Change); rs = rs.filter(r => !(isExcluded(r) && covers(t, r.text.replace(/^Excluded:\s*/i, ""))) && !(/^(?:Later|Only if):/.test(r.text) && covers(t, r.text)));
      if (!rs.some(r => r.status === "Confirmed" && covers(r.text, t))) rs.push(own(t, f));
    } else if (f.kind === "changed" || f.kind === "settled") {
      const old = f.signed ? rs.find(r => r.status === "Confirmed" && r.text === f.signed) : undefined, key = old?.weightKey ?? (f.kind === "settled" ? f.about : undefined);
      if (old && !f.label.startsWith("Redo: ")) rs = rs.filter(r => r !== old && !(key && r.weightKey === key));
      else if (f.kind === "settled") rs = rs.filter(r => !(r.status !== "Confirmed" && covers(f.label, r.text)));
      rs.push(own(f.label, f, { category: old?.category ?? "decision", weightKey: f.label.startsWith("Redo: ") ? undefined : old?.weightKey }));
    }
  }
  if (newDate) { rs = rs.filter(r => r.weightKey !== "deadline"); rs.push(own("Delivery date: " + longDate(newDate), undefined, { category: "date", weightKey: "deadline", id: id + "-date" })); }
  return rs;
}

export interface Draft { cost?: number; free: boolean; days?: number; working: boolean; date?: string; hours?: number }
/** What is still missing before the client can be asked to agree. "" when nothing is. */
export function missing(d: Draft, oldDate: string): string {
  if (!d.free && d.cost === undefined) return "Enter the extra cost, or tick “No extra charge”.";
  if (d.days === undefined && !d.date) return "Enter the extra time. Write 0 if the date stays the same.";
  if (d.days && !d.date && !dayOf(oldDate)) return "The agreed delivery date is not exact, so choose the new date yourself.";
  return "";
}
export const newDateOf = (d: Draft, oldDate: string) => d.date || (d.days ? (dayOf(oldDate) ? plusDays(dayOf(oldDate)!, d.days, d.working) : undefined) : undefined);
export const titleOf = (fs: Finding[]) => { const main = fs.filter(f => ["new", "changed", "over", "maintenance", "urgent", "removed", "settled"].includes(f.kind) && !/^Budget/.test(f.label)), n = main.map(f => (f.kind === "removed" ? "without " : "") + name(f as Change).replace(/^(?:Needed fast|Redo): /, "")); return n.length ? n.slice(0, 3).join(", ") + (n.length > 3 ? ` and ${n.length - 3} more` : "") : "Change"; };

/** Everything the client decides on: the new full agreement, and what is different from the approved one. */
export function propose(b: Book, fs: Finding[], msg: string, d: Draft, who: { from: string; who: string; project: string }, edits: Edits = {}, id = "o" + Date.now().toString(36)): Order {
  const v = active(b)!, was: Agreement = v.agreement ?? agreementOf(v.reqs, who.from, who.who, who.project, v.deal, edits);
  const cost = d.free ? 0 : d.cost ?? 0, date = newDateOf(d, was.date), reqs = afterChange(v.reqs, fs, id, date), title = titleOf(fs);
  const old = v.deal ?? { pays: [], costs: [], added: [] };
  const deal: Deal = { ...old, added: cost ? [...old.added, { id, title, minor: cost }] : old.added,
    // The new amount gets its own line in the payment plan, so the plan still adds up. A credit is for the freelancer to place.
    pays: cost > 0 && old.pays.length ? [...old.pays, { id: "p-" + id, title: "Extra: " + title, minor: cost, when: "When the change is delivered", state: "unpaid", order: id }] : old.pays };
  const next = agreementOf(reqs, who.from, who.who, who.project, deal, edits), cur = old.price?.cur ?? "INR", t0 = totalOf(old), t1 = totalOf(deal);
  const changed = fs.filter(f => f.kind === "changed" && !(f.signed && LINK({ weightKey: v.reqs.find(r => r.text === f.signed)?.weightKey } as Requirement)));
  next.n = v.n + 1;
  next.change = { from: v.n, to: v.n + 1, added: fs.filter(f => ["new", "over", "maintenance", "settled"].includes(f.kind)).map(f => name(f as Change)), removed: fs.filter(f => f.kind === "removed").map(f => f.signed ?? f.label),
    modified: changed.map(f => ({ was: f.signed && !f.label.startsWith("Redo: ") ? f.signed : "", now: f.label.replace(/^Change of decision: /, "") })),
    cost: cost ? show(Math.abs(cost), cur) : "", less: cost < 0, oldTotal: t0.minor === undefined ? "" : show(t0.minor, cur), newTotal: t1.minor === undefined ? "" : show(t1.minor, cur),
    days: d.days ?? 0, working: d.working, oldDate: was.date, newDate: date ? longDate(date) : was.date };
  return { id, ts: Date.now(), msg, title, items: fs.map(f => ({ kind: f.kind, label: f.label, quote: f.quote.trim(), was: f.signed, start: f.start })), base: v.id, cost: d.free ? 0 : d.cost, free: d.free, days: d.days, working: d.working, date, hours: d.hours, state: "draft", next: { reqs, deal, agreement: next } };
}

export interface Settled { book: Book; /** Set when a new version is now in force. */ now?: { reqs: Requirement[]; deal: Deal; agreement: Agreement }; result: "active" | "declined" | "asked" | "old" | "same" }
/** Records the client's answer. Only a yes to the version that is still in force makes a new version. */
export function settle(b: Book, orderId: string, a: { status: "yes" | "no" | "change" | "partial"; by?: string; note?: string; at: string; how: Method }): Settled {
  const o = b.orders.find(x => x.id === orderId);
  if (!o || ["approved", "declined", "old"].includes(o.state)) return { book: b, result: "same" };
  const put = (patch: Partial<Order>): Book => ({ ...b, orders: b.orders.map(x => (x.id === orderId ? { ...x, by: a.by, at: a.at, note: a.note, ...patch } : x)) });
  const name1 = a.by ?? "The client";
  if (a.status === "no") return { book: say2(put({ state: "declined" }), `${name1} kept the original plan instead of “${o.title}”.`, "client", a.how), result: "declined" };
  if (a.status !== "yes") return { book: say2(put({ state: "asked" }), `${name1} asked to change the offer for “${o.title}”.`, "client", a.how), result: "asked" };
  if (!o.next || o.base !== active(b)?.id) return { book: say2(put({ state: "old" }), `${name1} said yes to “${o.title}”, but the agreement had changed since. Nothing was updated.`, "client", a.how), result: "old" };
  const book = addVersion(put({ state: "approved" }), { id: "o-" + o.id, at: a.at, ts: Date.now(), by: a.by, method: a.how, note: a.note, reqs: o.next.reqs, deal: o.next.deal, agreement: o.next.agreement, what: o.title, order: o.id });
  // Payments the freelancer has ticked since the offer was made stay ticked.
  const now = new Map(b.deal.pays.map(p => [p.id, p])), deal = { ...o.next.deal, pays: o.next.deal.pays.map(p => { const x = now.get(p.id); return x ? { ...p, state: x.state, got: x.got, on: x.on, ref: x.ref, note: x.note } : p; }) };
  return { book: say2({ ...book, deal }, `Version ${active(book)!.n} approved: ${o.title}.`, "client", a.how), now: { ...o.next, deal }, result: "active" };
}
/** Puts the request into the project's text and points each new item at its own quote there. */
export function placed(full: string, reqs: Requirement[], o: Order): Requirement[] {
  const at = full.length + SEP.length;
  return reqs.map(r => { if (!r.id.startsWith(o.id) || !r.evidence) return r; const it = o.items.find(i => i.quote === r.evidence), i = o.msg.indexOf(r.evidence, Math.max(0, (it?.start ?? 0) - 2)); return i < 0 ? { ...r, evidence: undefined } : { ...r, start: at + i, end: at + i + r.evidence.length }; });
}

export interface Creep { offered: Order[]; approved: Order[]; declined: Order[]; free: Order[]; hours: number; hoursOpen: number; billed: number; hoursFree: number; worth?: number }
/** What small requests add up to. The money is only an estimate from the freelancer's own hourly rate, and each change counts once. */
export function creep(b: Book): Creep {
  const ok = b.orders.filter(o => o.state === "approved"), free = ok.filter(o => !o.cost), wait = b.orders.filter(o => o.state === "sent" || o.state === "asked" || o.state === "draft"), sum = (xs: Order[]) => xs.reduce((n, o) => n + (o.hours ?? 0), 0);
  return { offered: wait, approved: ok, declined: b.orders.filter(o => o.state === "declined"), free, hours: sum(ok), hoursOpen: sum(wait), hoursFree: sum(free), billed: ok.reduce((n, o) => n + Math.max(0, o.cost ?? 0), 0), worth: b.rate ? Math.round(sum(ok) * b.rate) : undefined };
}
