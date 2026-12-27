import { agreementOf, isExcluded, type Agreement } from "../approval/agreement";
import { covers, name, type Change } from "../change";
import { isBudget, SEP } from "../details";
import type { Requirement } from "../types";
import type { Edits } from "../assume";
import { active, addVersion, longDate, moneyOf, paySum, say2 as say, totalOf, type Book, type Deal, type Method, type Order } from "./book";
import { amountsOf, moneyStop, replan, withRecords, type Spread } from "./plan";
import { amounts, show } from "./money";
import { dayOf, longDay, newDay, oneWay, spanOf, timeStop, twoTimes } from "./schedule";
import { isDay, type Finding } from "./work";

export { dayOf, plusDays } from "./schedule";

const LINK = (r: Requirement) => ["budget", "deadline"].includes(r.weightKey ?? "");
/** The scope as it would be after the change. Pure: the approved version it starts from is not touched. */
export function afterChange(base: Requirement[], fs: Finding[], id: string, newDate?: string): Requirement[] {
  let rs = base.map(r => ({ ...r })), n = base.length; // counts up only, so two changes never share an id
  const own = (text: string, f?: Finding, more: Partial<Requirement> = {}): Requirement => ({ id: `${id}-${n++}`, category: "feature", text, status: "Confirmed", why: "Part of a change the client agreed to.", source: "user_added", manual: "|" + text.toLowerCase(), evidence: f?.quote.trim() || undefined, ...more });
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

export interface Draft { cost?: number; free: boolean; days?: number; working: boolean; date?: string; hours?: number; /** Only asked when the agreement has no price yet. */ cur?: string; /** Where a credit comes off. */ spread?: Spread }
/** What is still missing before the client can be asked to agree. "" when nothing is. */
export function missing(d: Draft, oldDate: string, asked?: string): string {
  if (!d.free && d.cost === undefined) return "Enter the extra cost, or tick “No extra charge”.";
  if (asked && !d.date && !d.days) return `The client asks for ${asked}. Choose the delivery date: that one, or the agreed one to keep it.`;
  return timeStop(oneWay(d), oldDate);
}
const SAVING = /\b(?:save|saving|saves|discount|off|cheaper by|reduce\w*|less by|bach\w*)\b/i;
/** "Only if you can deliver by 15 January 2027": true when the date in this offer is later. */
const overdue = (c: string, date?: string) => { const want = /\b(?:by|before|on|until|till)\b/i.test(c) ? dayOf(c.replace(/\b(?:only )?if\b/gi, " ")) : undefined, now = date && dayOf(date); return !!want && !!now && (/\bbefore\b/i.test(c) ? now >= want : now > want); };
const MEASURED = /\d{1,2}(?:st|nd|rd|th)?\s+[a-z]{3}|[a-z]{3}\w*\s+\d{1,2}\b|\b(?:free|charges?|costs?|price|fees?|budget|delay|deadline|delivery|on time|same date|extra (?:time|days?|money))\b|दाम|पैसे|पैसा|खर्च|कीमत|चार्ज|అదనపు|ఖర్చు|ఛార్జ|చార్జ|ధర/i;
const FREE = /\bfree\b|\b(?:no|without|zero|any)(?: an?| any)? (?:extra|additional|more|added|further) (?:charges?|costs?|money|price|fees?|payments?|amount|charging)|\bno (?:charges?|fees?|cost)\b|(?:extra|additional|zyada|jyada)\b[^]*\b(?:na?hi+n?|lek\w+)\b|\bfree\b|(?:दाम|पैसे|पैसा|खर्च|कीमत|चार्ज)[^]*(?:नहीं|न )|(?:అదనపు|ఖర్చు|ఛార్జ|చార్జ|ధర)[^]*(?:లేక|పెరగ)|same (?:price|budget|cost)|(?:not|n['’]?t) (?:cost|charge|increase the (?:price|cost|budget))|(?:price|cost|budget|total)\b[^]*\b(?:not|never|\w+n['’]?t)\s+(?:go up|rise|increase|change|get (?:higher|bigger))|(?:price|cost|budget|total) (?:stays?|remains?|is) the same/i;
/** Somebody has to say yes. No price or date can answer that. */
const SAYS_YES = /\b(?:approv\w*|agree[sd]?|accepts?|permission|says? (?:yes|ok(?:ay)?)|is (?:ok(?:ay)?|happy|fine) with|confirms?|allows?|likes?|partner|boss|manager|wife|husband|father|investor|board)\b/i;
/** "It is free and my partner agrees" has two parts, and each one has to be true. */
const partsOf = (c: string) => c.split(/\s*(?:[,;](?!\d)|\s(?:and|plus|aur|mariyu)\s|\s&\s|और|మరియు)\s*/i).filter(x => /[\p{L}\d]/u.test(x));
/** True when the price or the date in the offer answers the whole condition. Anything else, like a partner's yes, stays open in the agreement. */
const counted = (c: string) => partsOf(c).every(p => !SAYS_YES.test(p) && (limitOf(p) !== undefined || (!amounts(p).length && MEASURED.test(p))));
const CAP = /\b(?:under|below|within|(?:less|cheaper|lower|more|higher) than|or (?:less|below|under|lower)|at (?:the )?most|max\w*|limit|up ?to|keep (?:it|this|that) (?:to|at|around)|cross\w*|exceed\w*|over|above|se (?:\w+ ){0,3}(?:zyada|jyada|upar|kam)|minchak\w*|lopu|price|costs?|charges?|fees?|rate|amount|total|budget)\b|से (?:ज्यादा|कम)|మించ|లోపు/i;
const WHOLE = /\b(?:total|overall|whole|everything|all together|(?:new|revised|final|updated|full|complete|entire|project) (?:project )?(?:price|cost|amount|budget|quote|quotation|fee))\b/i;
/** The amount in one part of a condition, and which way it works. Undefined when there is no amount, or nobody can tell what it means. */
function limitOf(p: string): { minor: number; cur: string; save: boolean; strict: boolean } | undefined {
  const a = amounts(p)[0]; if (!a) return;
  if (SAVING.test(p)) return { minor: a.minor, cur: a.cur, save: true, strict: false };
  if (!CAP.test(p) || /\b(?:at least|minimum|advance|upfront|deposit|refund)\b/i.test(p)) return;
  // "Under 5,000" is not met by exactly 5,000. "Up to 5,000" and "5,000 or less" are.
  return { minor: a.minor, cur: a.cur, save: false, strict: /\b(?:under|below|less than|cheaper than|lower than)\b/i.test(p) && !/\bor (?:less|below|under|lower)\b/i.test(p) && !/\b(?:not|n['’]?t|never)\b[^]*\b(?:under|below|less|lower)\b/i.test(p) };
}
/** Conditions of the client that this price or date does not meet. Only what can be compared is listed. */
export function unmet(fs: Finding[], x: { cost: number; later: boolean; total?: number; date?: string; cur?: string }): string[] {
  return fs.flatMap(f => {
    const c = f.cond; if (!c) return [];
    if (FREE.test(c) && x.cost > 0) return [c];
    if (/\b(?:delay|same (?:delivery )?(?:date|day|deadline)|on time|(?:extra|more|additional) (?:time|days?)|deadline|delivery)\b/i.test(c) && x.later || overdue(c, x.date)) return [c];
    return partsOf(c).some(p => {
      const l = limitOf(p); if (!l) return false;
      if (l.cur && x.cur && l.cur !== x.cur) return true; // dollars and rupees cannot be compared here
      if (l.save) return -x.cost < l.minor;
      // "The price is below 42,000" on a job of 40,000 can only mean the whole price.
      const was = x.total === undefined ? 0 : x.total - x.cost, all = WHOLE.test(p) || (was > 0 && l.minor >= was && /\b(?:price|amount|budget)\b/i.test(p) && !/\b(?:extra|additional|its|more)\b/i.test(p));
      const sum = all ? x.total : x.cost;
      return sum === undefined || (l.strict ? sum >= l.minor : sum > l.minor); // no whole price yet: the freelancer has to look
    }) ? [c] : [];
  });
}
export const titleOf = (fs: Finding[]) => { const main = fs.filter(f => ["new", "changed", "over", "maintenance", "urgent", "removed", "settled"].includes(f.kind) && !/^Budget/.test(f.label)), n = main.map(f => (f.kind === "removed" ? "without " : "") + name(f as Change).replace(/^(?:Needed fast|Redo): /, "")); return n.length ? n.slice(0, 3).join(", ") + (n.length > 3 ? ` and ${n.length - 3} more` : "") : "Change"; };

/** Everything the client decides on: the new full agreement, and what is different from the approved one. */
export function propose(b: Book, asked: Finding[], msg: string, typed: Draft, who: { from: string; who: string; project: string; kind?: string }, edits: Edits = {}, id = "o" + Date.now().toString(36)): Order {
  const v = active(b)!, was: Agreement = v.agreement ?? agreementOf(v.reqs, who.from, who.who, who.project, v.deal, edits);
  const d = oneWay(typed), cost = d.free ? 0 : d.cost ?? 0, date = newDay(d, was.date), newDate = longDay(date) || was.date, span = spanOf({ days: d.days, working: d.working, oldDate: was.date, newDate }), // One date for the agreement, the comparison and the title: the one the freelancer chose, never the one that was only asked for.
    fs = asked.flatMap(f => (!isDay(f) ? [f] : newDate === was.date ? [] : [{ ...f, label: "Delivery date: " + newDate }])),
    reqs = afterChange(v.reqs, fs, id, date), title = titleOf(fs);
  const agreed = v.deal ?? { pays: [], costs: [], added: [] }, cur = moneyOf(agreed) || d.cur || "";
  // The approved terms, with the payments that have come in since.
  const old: Deal = { ...agreed, pays: withRecords(agreed.pays, b.deal.pays, amountsOf(b.deal)) };
  const plan = replan(old, cost, { id: "p-" + id, title: "Extra: " + title, minor: cost, when: "When the change is delivered", state: "unpaid", order: id }, d.spread);
  // "On delivery, due 7 January" follows the delivery to its new day. A payment with a day of its own stays where it is.
  const oldDay = dayOf(was.date), newDay1 = dayOf(newDate), follows = (p: Deal["pays"][number]) => (oldDay && newDay1 && oldDay !== newDay1 && p.due === oldDay && p.state === "unpaid" && /\b(?:deliver\w*|completion|handover)\b/i.test(p.when ?? "") ? { ...p, due: newDay1 } : p);
  const deal: Deal = { ...old, ...(old.price || !cost ? {} : { cur }), added: cost ? [...old.added, { id, title, minor: cost }] : old.added, pays: plan.pays.map(follows) };
  const next = agreementOf(reqs, who.from, who.who, who.project, deal, edits), t0 = totalOf(old), t1 = totalOf(deal);
  // A new budget is for the freelancer. The client decides on the price.
  const seen = fs.filter(f => !isBudget({ text: f.label } as Requirement) && !isBudget({ text: f.signed ?? "" } as Requirement));
  const changed = seen.filter(f => f.kind === "changed" && !(f.signed && LINK({ weightKey: v.reqs.find(r => r.text === f.signed)?.weightKey } as Requirement)));
  next.n = v.n + 1; if (who.kind) next.kind = who.kind;
  const s0 = paySum(old), s1 = paySum(deal), cut = s1.rows.filter((r, i) => s0.rows[i] && s0.rows[i].minor !== r.minor);
  // Nobody promises money back here. It only says that this still has to be settled.
  if (cost < 0 && s1.over > 0) next.open.push({ text: "Money already paid", note: `Paid so far: ${show(s1.received, cur)}. That is ${show(s1.over, cur)} more than the new total. What happens with it is not agreed yet.` });
  // A price and a date can be compared. "Only if my partner approves" cannot, so both sides keep seeing it.
  const noSum = (c: string) => !!old.price?.kind && t1.minor === undefined && partsOf(c).some(p => WHOLE.test(p) && !!limitOf(p)); // a limit for the whole price, and there is no whole price yet
  const tie = (f: Finding) => (f.cond && (!counted(f.cond) || noSum(f.cond)) ? ` (${f.cond})` : "");
  for (const f of fs) if (tie(f)) next.open.push({ text: name(f as Change), note: `The client's condition: “${f.cond}”. Not confirmed yet.` });
  next.change = { from: v.n, to: v.n + 1, added: seen.filter(f => ["new", "over", "maintenance", "settled"].includes(f.kind)).map(f => name(f as Change) + tie(f)), removed: seen.filter(f => f.kind === "removed").map(f => (f.signed ?? f.label) + tie(f)),
    modified: changed.map(f => ({ was: f.signed && !f.label.startsWith("Redo: ") ? f.signed : "", now: f.label.replace(/^Change of decision: /, "") })),
    cost: cost ? show(Math.abs(cost), cur) : "", less: cost < 0, oldTotal: t0.minor === undefined ? "" : show(t0.minor, cur), newTotal: t1.minor === undefined ? "" : show(t1.minor, cur),
    ...(cut.length ? { pays: cut.map(r => ({ title: r.pay.title, was: show(s0.rows.find(x => x.pay.id === r.pay.id)!.minor!, cur), now: show(r.minor!, cur), by: show(s0.rows.find(x => x.pay.id === r.pay.id)!.minor! - r.minor!, cur) })) } : {}),
    days: span.way === "earlier" ? -span.n : span.n, working: span.working, oldDate: was.date, newDate };
  return { id, ts: Date.now(), msg, title, items: asked.map(f => ({ kind: f.kind, label: f.label, quote: f.quote.trim(), was: f.signed, start: f.start })), base: v.id, cost: d.free ? 0 : d.cost, free: d.free, days: d.days, working: d.working, date, hours: d.hours, state: "draft", next: { reqs, deal, agreement: next } };
}

/** Why this offer cannot be sent or recorded now. "" when it can. */
export function offerStop(b: Book, o: Order): string {
  if (!o.next) return "This offer is incomplete. Make it again.";
  if (o.base !== active(b)?.id) return "The agreement changed after this was made. Check the price and the time again.";
  if (twoTimes(o, o.next.agreement.change?.oldDate ?? "")) return "The extra days and the new date in this offer do not fit together. Check the time again.";
  const ch = o.next.agreement.change; if (ch && ch.newDate !== o.next.agreement.date && (!dayOf(ch.newDate) || dayOf(ch.newDate) !== dayOf(o.next.agreement.date))) return "The new agreement and the comparison show two different delivery dates. Make this offer again.";
  const at = amountsOf(b.deal), then = new Map(o.next.deal.pays.map(p => [p.id, p]));
  const more = b.deal.pays.some(p => { const x = then.get(p.id), got = p.state === "paid" ? p.got ?? at(p.id) ?? 0 : p.state === "partial" ? p.got ?? 0 : 0, had = x?.state === "paid" ? x.got ?? x.minor ?? 0 : x?.state === "partial" ? x.got ?? 0 : 0; return !!x && (got !== had || (p.state !== x.state && [p.state, x.state].some(s => s === "waived" || s === "refunded"))); });
  if (more && (o.cost ?? 0) < 0) return "The payments you noted have changed since you prepared this. Make the offer again, so the credit comes off the right payment.";
  return moneyStop(o.next.deal);
}

export interface Settled { book: Book; /** Set when a new version is now in force. */ now?: { reqs: Requirement[]; deal: Deal; agreement: Agreement }; result: "active" | "declined" | "asked" | "old" | "same" }
/** Records the client's answer. Only a yes to the version that is still in force makes a new version. */
export function settle(b: Book, orderId: string, a: { status: "yes" | "no" | "change" | "partial"; by?: string; note?: string; at: string; /** When the server saved it. The same on every device. */ ts?: number; how: Method }): Settled {
  const o = b.orders.find(x => x.id === orderId);
  const say2 = (x: Book, t: string, w: "client", h?: string) => say(x, t, w, h, a.ts);
  // Whatever the client says to an offer that was taken back or overtaken, it changes nothing.
  if (!o || ["approved", "declined", "old", "withdrawn"].includes(o.state)) return { book: b, result: "same" };
  const put = (patch: Partial<Order>): Book => ({ ...b, orders: b.orders.map(x => (x.id === orderId ? { ...x, by: a.by, at: a.at, note: a.note, ...patch } : x)) });
  const name1 = a.by ?? "The client";
  if (a.status === "no") return { book: say2(put({ state: "declined" }), `${name1} kept the original plan instead of “${o.title}”.`, "client", a.how), result: "declined" };
  if (a.status !== "yes") return { book: say2(put({ state: "asked" }), `${name1} asked to change the offer for “${o.title}”.`, "client", a.how), result: "asked" };
  if (!o.next || o.base !== active(b)?.id) return { book: say2(put({ state: "old" }), `${name1} said yes to “${o.title}”, but the agreement had changed since. Nothing was updated.`, "client", a.how), result: "old" };
  const book = addVersion(put({ state: "approved" }), { id: "o-" + o.id, at: a.at, ts: a.ts ?? Date.now(), by: a.by, method: a.how, note: a.note, reqs: o.next.reqs, deal: o.next.deal, agreement: o.next.agreement, what: o.title, order: o.id });
  // Payments the freelancer has ticked since the offer was made stay ticked.
  const deal = { ...o.next.deal, pays: withRecords(o.next.deal.pays, b.deal.pays, amountsOf(b.deal)) };
  const waits = b.waits.map(w => { const x = o.lost?.find(l => l.id === w.id); return x && x.to > (w.counted ?? "") ? { ...w, counted: x.to } : w; });
  return { book: say2({ ...book, deal, waits }, `Version ${active(book)!.n} approved: ${o.title}.`, "client", a.how), now: { ...o.next, deal }, result: "active" };
}
/** Puts the request into the project's text and points each new item at its own quote there. */
export function placed(full: string, reqs: Requirement[], o: Order): Requirement[] {
  const at = full.length + SEP.length;
  return reqs.map(r => { if (!r.id.startsWith(o.id) || !r.evidence) return r; const it = o.items.find(i => i.quote === r.evidence), i = o.msg.indexOf(r.evidence, Math.max(0, (it?.start ?? 0) - 2)); return i < 0 ? { ...r, evidence: undefined } : { ...r, start: at + i, end: at + i + r.evidence.length }; });
}

export interface Creep { offered: Order[]; approved: Order[]; declined: Order[]; free: Order[]; hours: number; hoursOpen: number; billed: number; /** Taken off by approved credits. */ credit: number; hoursFree: number; worth?: number }
/** What small requests add up to. The money is only an estimate from the freelancer's own hourly rate, and each change counts once. */
export function creep(b: Book): Creep {
  const ok = b.orders.filter(o => o.state === "approved"), free = ok.filter(o => !o.cost), wait = b.orders.filter(o => o.state === "sent" || o.state === "asked" || o.state === "draft"), sum = (xs: Order[]) => xs.reduce((n, o) => n + (o.hours ?? 0), 0);
  return { offered: wait, approved: ok, declined: b.orders.filter(o => o.state === "declined"), free, hours: sum(ok), hoursOpen: sum(wait), hoursFree: sum(free), billed: ok.reduce((n, o) => n + Math.max(0, o.cost ?? 0), 0), credit: ok.reduce((n, o) => n + Math.max(0, -(o.cost ?? 0)), 0), worth: b.rate ? Math.round(sum(ok) * b.rate) : undefined };
}
