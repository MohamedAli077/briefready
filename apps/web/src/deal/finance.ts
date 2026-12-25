import type { Project } from "../store";
import { active, bookOf, iso, moneyOf, paySum, priced, totalOf, withOldApproval, type Book, type Deal } from "./book";
import { creep } from "./orders";
import { amountsOf, withRecords } from "./plan";
import { dayOf, between } from "./schedule";

/**
 * The money of all projects together. It adds up what each project already says with the same functions the project page uses,
 * so there is no second set of books. Currencies are never mixed, and nothing that was not agreed counts as agreed.
 */
export interface Receipt { id: string; client: string; title: string; minor: number; on?: string }
export interface Due { id: string; client: string; title: string; minor: number; due?: string; when?: string; late: boolean }
export interface Extra { id: string; client: string; title: string; minor: number }
export interface Line { id: string; client: string; project: string; /** Undefined when the agreed price has no fixed total. */ agreed?: number; received: number; left: number; late: number; state: "agreed" | "draft" | "cancelled" }
export interface Client { name: string; agreed: number; received: number; left: number; late: number; /** Part of all money received, 0 to 100. */ share: number; ids: string[] }
export interface Purse {
  cur: string; agreed: number; /** Projects with an agreed price. */ deals: number; received: number; left: number; late: number;
  /** Money received for agreed work above or outside the plan. It is not taken off what others owe. */
  over: number;
  receipts: Receipt[]; dues: Due[]; lines: Line[]; clients: Client[];
  extra: { paid: Extra[]; waiting: Extra[]; credit: number };
  /** Prices typed in projects that nobody has agreed to yet. */
  quotes: Extra[];
}
export interface Finances {
  purses: Purse[]; /** Small extras, whatever the currency. */ free: { id: string; client: string; title: string; hours: number }[]; hoursFree: number;
  /** Free hours at the hourly rate of their own project, by currency. */ worth: Record<string, number>;
  declined: number; asked: number;
  /** Agreed, but by the hour, as a range, or without a price. No total can be given for these. */
  open: { id: string; client: string; why: string }[];
  /** The same project a second time, for example an older version that was restored. */
  copies: number; cancelled: number;
  soon: { id: string; client: string; day: string; days: number }[];
}
export interface Item { p: Project; client: string; project: string }

/** The same agreement kept twice would count twice. The newest one counts. */
export function once(items: Item[]): { list: Item[]; copies: number } {
  const seen = new Set<string>(), list: Item[] = [];
  for (const x of [...items].sort((a, b) => b.p.updated - a.p.updated)) {
    const v = x.p.book?.versions?.[0], key = v ? `${v.id}|${v.ts}|${v.at}|${x.p.raw}` : x.p.signed ? `s|${x.p.signed.at}|${x.p.raw}` : /\((?:version of .+|from another device)\)$/.test(x.p.name) ? "c|" + x.p.raw : "";
    // A copy without an approval is only a copy when the original is there too.
    if (key && (seen.has(key) || (key.startsWith("c|") && items.some(y => y !== x && y.p.raw === x.p.raw)))) continue;
    if (key) seen.add(key); list.push(x);
  }
  return { list, copies: items.length - list.length };
}
const ended = (b: Book) => { const l = b.life[b.life.length - 1]; return l && (l.kind === "cancelled" || l.kind === "closed") ? l.kind : ""; };
/** The agreed terms with the payments as they are noted now. Money noted for a payment that is not in the agreement is kept too. */
function agreedDeal(b: Book): Deal | undefined {
  const v = active(b); if (!v) return;
  const d = v.deal ?? b.deal, have = new Set(d.pays.map(p => p.id)), at = amountsOf(b.deal);
  return { ...d, pays: [...withRecords(d.pays, b.deal.pays, at), ...b.deal.pays.filter(p => !have.has(p.id) && (p.state === "paid" || p.state === "partial")).map(p => ({ ...p, pct: undefined, minor: p.got ?? at(p.id) }))] };
}

export function finances(items: Item[], today = new Date()): Finances {
  const { list, copies } = once(items), now = iso(today), purses = new Map<string, Purse>();
  const out: Finances = { purses: [], free: [], hoursFree: 0, worth: {}, declined: 0, asked: 0, open: [], copies, cancelled: 0, soon: [] };
  const purse = (cur: string) => { let x = purses.get(cur); if (!x) purses.set(cur, (x = { cur, agreed: 0, deals: 0, received: 0, left: 0, late: 0, over: 0, receipts: [], dues: [], lines: [], clients: [], extra: { paid: [], waiting: [], credit: 0 }, quotes: [] })); return x; };
  for (const { p, client, project } of list) {
    const b = withOldApproval(bookOf(p.book), p.signed), who = { id: p.id, client }, ok = agreedDeal(b), end = ended(b), gone = end === "cancelled";
    const deal = ok ?? b.deal, cur = moneyOf(deal) || moneyOf(b.deal), s = paySum(deal, today), total = totalOf(deal).minor;
    if (gone) out.cancelled++;
    const c = creep(b);
    out.asked += b.orders.filter(o => o.state !== "withdrawn" && o.state !== "old").length; out.declined += c.declined.length;
    for (const o of c.free) out.free.push({ ...who, title: o.title, hours: o.hours ?? 0 });
    out.hoursFree += c.hoursFree; if (b.rate && c.hoursFree && cur) out.worth[cur] = (out.worth[cur] ?? 0) + Math.round(c.hoursFree * b.rate);
    if (ok && !gone && total === undefined) out.open.push({ ...who, why: !deal.price || !priced(deal.price) ? "No price in the agreement" : deal.price.kind === "range" ? "The price is a range" : `Priced per ${deal.price.unit || deal.price.kind}, and the number is not known` });
    const v = active(b), day = v?.agreement?.date ? dayOf(v.agreement.date) : undefined;
    if (day && !end) { const days = between(now, day); if (days <= 14) out.soon.push({ ...who, day, days }); }
    if (!cur) continue;
    const q = purse(cur), line: Line = { ...who, project, received: s.received, left: 0, late: 0, state: gone ? "cancelled" : ok ? "agreed" : "draft" };
    q.received += s.received;
    for (const r of s.rows) { const got = r.pay.state === "paid" ? r.pay.got ?? r.minor ?? 0 : r.pay.state === "partial" ? r.pay.got ?? 0 : 0; if (got) q.receipts.push({ ...who, title: r.pay.title, minor: got, on: r.pay.on }); }
    if (ok && !gone) {
      if (total !== undefined && (priced(deal.price) || total)) { line.agreed = total; q.agreed += total; q.deals++; }
      const open = s.rows.filter(r => r.left > 0), planned = open.reduce((n, r) => n + r.left, 0);
      // With a total, what is left is the total less what came in. Without one, only payments with their own amount can be owed.
      line.left = total !== undefined ? s.left ?? 0 : planned; line.late = Math.min(line.left, open.filter(r => r.late).reduce((n, r) => n + r.left, 0));
      q.left += line.left; q.late += line.late; q.over += s.over;
      let room = line.left; for (const r of open) { const m = Math.min(room, r.left); room -= m; if (m > 0) q.dues.push({ ...who, title: r.pay.title, minor: m, due: r.pay.due, when: r.pay.when, late: r.late }); }
      if (room > 0) q.dues.push({ ...who, title: "Not in the payment plan", minor: room, late: false });
      for (const o of c.approved) if ((o.cost ?? 0) > 0) q.extra.paid.push({ ...who, title: o.title, minor: o.cost! });
      q.extra.credit += c.credit;
    } else if (!ok && total) q.quotes.push({ ...who, title: project, minor: total });
    if (!gone) for (const o of c.offered) if ((o.cost ?? 0) > 0) q.extra.waiting.push({ ...who, title: o.title, minor: o.cost! });
    if (line.agreed !== undefined || line.received || line.left || (!ok && total)) q.lines.push(line);
  }
  for (const q of purses.values()) {
    const by = new Map<string, Client>();
    for (const l of q.lines) { const k = l.client.trim().toLowerCase(), c = by.get(k) ?? { name: l.client.trim(), agreed: 0, received: 0, left: 0, late: 0, share: 0, ids: [] }; c.agreed += l.agreed ?? 0; c.received += l.received; c.left += l.left; c.late += l.late; c.ids.push(l.id); by.set(k, c); }
    q.clients = [...by.values()].map(c => ({ ...c, share: q.received ? (c.received / q.received) * 100 : 0 })).sort((a, b) => b.received - a.received || b.agreed - a.agreed || a.name.localeCompare(b.name));
    q.dues.sort((a, b) => Number(b.late) - Number(a.late) || (a.due ?? "9999").localeCompare(b.due ?? "9999"));
    q.receipts.sort((a, b) => (b.on ?? "").localeCompare(a.on ?? ""));
  }
  out.purses = [...purses.values()].filter(q => q.lines.length || q.extra.waiting.length || q.extra.paid.length).sort((a, b) => b.lines.length - a.lines.length || a.cur.localeCompare(b.cur));
  out.soon.sort((a, b) => a.days - b.days);
  return out;
}

export interface Month { key: string; label: string; minor: number; list: Receipt[] }
/** What came in during the last months, this one included. A payment without a date belongs to no month. */
export function months(rs: Receipt[], n = 6, today = new Date()): Month[] {
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(today.getFullYear(), today.getMonth() - (n - 1 - i), 1), key = iso(d).slice(0, 7), list = rs.filter(r => r.on?.startsWith(key));
    return { key, label: d.toLocaleDateString("en-GB", { month: "short" }), minor: list.reduce((a, r) => a + r.minor, 0), list };
  });
}
/** Whole percents that always make 100 together. */
export function percents(ns: number[]): number[] {
  const all = ns.reduce((a, n) => a + n, 0); if (!all) return ns.map(() => 0);
  const raw = ns.map(n => (n / all) * 100), out = raw.map(Math.floor); let left = 100 - out.reduce((a, n) => a + n, 0);
  for (const i of raw.map((r, i) => [r - Math.floor(r), i]).sort((a, b) => b[0] - a[0]).map(x => x[1])) { if (left <= 0) break; out[i]++; left--; }
  return out;
}
