import { moneyOf, paySum, priced, totalOf, type Deal, type Pay } from "./book";
import { show } from "./money";

/** Where a credit is taken from: the last payment first, or a share of every payment that is still open. */
export type Spread = "last" | "share";

/** The agreed terms of each payment, with what has really come in so far. Money that was recorded is never changed by new terms. */
export function withRecords(terms: Pay[], now: Pay[], amount: (id: string) => number | undefined): Pay[] {
  const by = new Map(now.map(p => [p.id, p]));
  return terms.map(p => { const x = by.get(p.id); return x ? { ...p, state: x.state, got: x.got ?? (x.state === "paid" ? amount(x.id) : undefined), on: x.on, parts: x.parts, ref: x.ref, note: x.note } : p; });
}
/** What each payment comes to, so "paid" keeps meaning the amount that was paid when the terms change later. */
export const amountsOf = (d: Deal) => { const m = new Map(paySum(d).rows.map(r => [r.pay.id, r.minor])); return (id: string) => m.get(id); };

/**
 * The payment plan after a change of price. Extra money gets its own payment. A credit makes payments that are still open smaller.
 * What has been received is never touched. "rest" is the part of a credit that no open payment can carry.
 */
export function replan(d: Deal, cost: number, extra: Pay, spread: Spread = "last"): { pays: Pay[]; rest: number } {
  if (!d.pays.length || !cost) return { pays: d.pays, rest: 0 };
  if (cost > 0) return { pays: [...d.pays, extra], rest: 0 };
  // "50%" of the first price would no longer be half of the new one, so the amounts are written out.
  const pays = paySum(d).rows.map(r => ({ ...r.pay, minor: r.minor, pct: r.minor === undefined ? r.pay.pct : undefined }));
  const room = (p: Pay) => (p.minor === undefined || p.state === "paid" || p.state === "refunded" ? 0 : p.state === "partial" ? Math.max(0, p.minor - (p.got ?? 0)) : p.minor);
  const take = (p: Pay, n: number) => { p.minor! -= n; rest -= n; };
  let rest = -cost;
  const open = pays.filter(p => room(p) > 0 && p.state !== "waived"), all = open.reduce((n, p) => n + room(p), 0);
  if (spread === "share" && all > 0) { const part = Math.min(rest, all); for (const [p, n] of open.map(p => [p, Math.floor((room(p) / all) * part)] as const)) take(p, n); }
  for (const p of [...open].reverse()) take(p, Math.min(rest, room(p)));
  // A payment that was already let go can cover the rest: nobody expects that money.
  for (const p of pays.filter(p => p.state === "waived").reverse()) take(p, Math.min(rest, room(p)));
  return { pays, rest };
}

/** Why this price and plan cannot go into an agreement yet. "" when nothing is wrong. Points that are only open do not stop anything. */
export function moneyStop(d: Deal): string {
  const p = d.price, cur = moneyOf(d), t = totalOf(d).minor, s = paySum(d);
  if (p && priced(p)) {
    if (p.guess) return `Nobody has said which currency this is. Choose the currency of your price, or confirm ${p.cur}.`;
    if (p.kind === "range" && (p.max === undefined || p.max <= p.minor)) return "The highest price must be more than the lowest price.";
    if (p.count && p.kind !== "range" && p.kind !== "fixed" && p.kind !== "estimate" && p.kind !== "free" && t === undefined) return "This price is too large to work out. Check the amount and the number.";
  }
  const guess = d.costs.find(c => c.guess && c.minor !== undefined);
  if (guess) return `Nobody has said which currency “${guess.what}” is in. Choose it under Other costs.`;
  if (t !== undefined && t < 0) return `The price cannot go below zero. It would be ${show(t, cur)}.`;
  // A range or a rate has no total, so a credit is held against what is known.
  const plus = d.added.reduce((n, a) => n + a.minor, 0);
  if (t === undefined && plus < 0) {
    if (p?.kind === "range") { if (p.minor + plus < 0) return `This takes off ${show(-plus, cur)}, which is more than the lowest price of ${show(p.minor, cur)}. The price cannot go below zero.`; }
    else return "There is no total price yet, so nothing can be taken off it. Enter the price, and how many hours, days or pieces, first.";
  }
  if (t !== undefined && s.rows.length) {
    const sum = s.rows.reduce((n, r) => n + (r.minor ?? 0), 0);
    // Money that already came in cannot be planned away. The agreement says so in its own line.
    const paidOver = s.diff !== undefined && s.diff > 0 && s.rows.every(r => r.left === 0) && s.over >= s.diff;
    if ((s.diff !== undefined ? s.diff !== 0 && !paidOver : sum > t)) return `The payments add up to ${show(sum, cur)}, but the price is ${show(t, cur)}. Correct the payments first.`;
  }
  return "";
}
