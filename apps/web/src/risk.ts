import { impactOf, NON_WEB } from "./analyze";
import type { Agreement } from "./approval/agreement";
import { moneyOf, paySum, priced as hasPrice, type Book, type Deal } from "./deal/book";
import { show, showSaid } from "./deal/money";
import type { Commercial, Line } from "./deal/talk";
import { FRAMEWORK } from "./data";
import { isConflict } from "./details";
import { isClash } from "./people";
import { noBooking, wantsPay } from "./stance";
import type { Requirement } from "./types";

/** Things that could go wrong with this agreement. Plain rules, no percentages: every line says what, why, and what to do about it. */
export type Level = "high" | "medium" | "low";
export type Act = "ask" | "price";
export interface Risk { id: string; level: Level; text: string; why: string; quote?: string; act: Act; /** A question that settles it, when the question list does not have one. */ ask?: string; clash?: boolean }
export const LEVEL: Record<Level, string> = { high: "Important", medium: "Worth settling", low: "Small" };
export interface About { reqs: Requirement[]; type: string; deal: Deal; card: Agreement; said: Commercial; waits: Book["waits"]; boss?: string; na: Book["na"]; /** The whole chat, also what the freelancer wrote. */ lines?: Line[] }

/** "Sure, a logo and 10 templates": a number only the freelancer wrote. It is not the client's word, so it is asked and never filled in. */
function offered(lines: Line[], reqs: Requirement[]): { n: string; what: string; quote: string }[] {
  const out = new Map<string, { n: string; what: string; quote: string }>();
  for (const l of lines) if (l.who === "me") for (const m of l.text.matchAll(/(?<![\d,.₹$/-])(\d{1,3})\s+((?:[a-z]+\s+)?([a-z]{3,}s))\b/gi)) {
    if (/^(?:days?|weeks?|months?|years?|hours?|minutes?|seconds?|rupees|dollars|times|parts?|rounds?|revisions|changes|percent|lakhs|working days)$/i.test(m[3])) continue;
    const about = new RegExp("\\b" + m[3].replace(/s$/i, "") + "s?\\b", "i"), rs = reqs.filter(r => r.status === "Confirmed" && about.test(r.text));
    if (rs.length && !rs.some(r => /\d/.test(r.text))) out.set(m[3].toLowerCase(), { n: m[1], what: m[3].toLowerCase(), quote: l.text });
  }
  return [...out.values()];
}
export function risksOf({ reqs, type, deal, card, said, waits, boss, na, lines = [] }: About): Risk[] {
  const out: Risk[] = [], add = (r: Risk) => { if (!(r.id in na)) out.push(r); }, p = deal.price, cur = moneyOf(deal), comparable = (c: string) => !c || !cur || c === cur;
  for (const r of reqs.filter(isConflict)) add({ id: "clash:" + r.text, level: "high", text: r.text.replace(/^Conflicting wishes: (.+)$/, "People on the client’s side disagree about $1"), why: r.why + (isClash(r) && boss ? ` You marked ${boss} as the one who decides, so ask ${boss}.` : ""), quote: r.evidence, act: "ask", clash: isClash(r) });
  for (const x of offered(lines, reqs)) add({ id: "n:" + x.what, level: "medium", text: `You wrote ${x.n} ${x.what}, the client gave no number`, why: "The number is not in the agreement yet. Without it, the client can ask for more at the same price.", quote: x.quote, act: "ask", ask: `I have planned ${x.n} ${x.what}. Is that right?` });
  const priced = hasPrice(p);
  if (!priced) add({ id: "price", level: "high", text: "Your price is not set", why: said.budget && !said.quote ? "The client gave a budget. A budget is not a price, so nothing is agreed about money yet." : "Without a price, the client’s yes does not settle the money.", act: "price" });
  const agreed = said.agreed?.money ?? said.quote;
  if (priced && p!.kind === "fixed" && agreed && agreed.min === undefined && !agreed.every && !agreed.unit && (agreed.minor !== p!.minor || !comparable(agreed.cur)))
    add({ id: "quote", level: said.agreed ? "high" : "medium", text: `Your price is not the one ${said.agreed ? "agreed" : "you gave"} in the chat`, why: `The chat says ${showSaid(agreed)} and the agreement says ${show(p!.minor, cur)}. The client may expect the first one.`, quote: agreed.quote, act: "price" });
  if (priced && p!.kind === "fixed" && said.budget && !said.budget.every && comparable(said.budget.cur) && !said.agreed && p!.minor > said.budget.max)
    add({ id: "over", level: "medium", text: "Your price is above their budget", why: `They said ${show(said.budget.max, said.budget.cur)}${said.budget.cur ? "" : ", without a currency"}. Say why it costs more, or make the scope smaller.`, act: "price" });
  if (priced && p!.guess) add({ id: "currency", level: "high", text: "The currency is not confirmed", why: `The chat never says which currency. The agreement would say ${p!.cur}.`, act: "price" });
  const sum = paySum(deal);
  if (deal.pays.length && sum.diff && !(sum.over >= sum.diff && sum.rows.every(r => !r.left))) add({ id: "pays", level: "high", text: "The payments do not add up to the price", why: "The client would see two different totals.", act: "price" });

  // Decisions this kind of project needs. The heavy ones are named one by one, the rest in one line.
  const items = [...FRAMEWORK.general, ...(!NON_WEB.includes(type) ? FRAMEWORK.website : []), ...(FRAMEWORK[type] ?? [])];
  const seen = new Set<string>(), rest: string[] = [];
  for (const d of items) {
    if (seen.has(d.key) || d.key === "menu" || d.key === "budget" || d.key === "revisions" || (d.key === "gateway" && !wantsPay(reqs)) || (d.key === "booking" && noBooking(reqs))) continue; seen.add(d.key);
    const rs = reqs.filter(r => r.weightKey === d.key || (d.key === "menu" && r.weightKey === "content"));
    if (rs.some(r => r.status === "Confirmed" || isConflict(r)) || "d:" + d.key in na) continue;
    if (d.priority === 1) add({ id: "d:" + d.key, level: impactOf(d.weight) === "High" ? "high" : "medium", text: `${d.label}: ${rs.some(r => r.status === "Unclear") ? "not exact yet" : "not discussed"}`, why: impactOf(d.weight) === "High" ? "It changes the price or the time a lot." : "It can change the price or the time.", quote: rs.find(r => r.evidence)?.evidence, act: "ask" });
    else rest.push(d.label.toLowerCase());
  }
  if (!deal.rounds && !reqs.some(r => r.status === "Confirmed" && /revision|rounds? of changes/i.test(r.text)))
    add({ id: "rounds", level: "medium", text: "No limit on changes", why: "Without a number of rounds, the client can keep asking for changes inside the same price.", act: "price" });
  if (priced && p!.kind !== "free" && !deal.pays.length) add({ id: "plan", level: "medium", text: "No payment plan", why: "The agreement does not say when you get paid. You can still note money that comes in after the yes.", act: "price" });
  for (const c of deal.costs) if (!c.included && !c.by) add({ id: "cost:" + c.id, level: "medium", text: `Nobody is named to pay for: ${c.what}`, why: c.every ? "This cost comes back, so it should be clear who pays it." : "The client may think it is part of your price.", act: "price" });
  if (card.provides.length && !waits.some(w => w.due)) add({ id: "waits", level: "medium", text: "No date for what the client must send", why: "If it comes late, your delivery date slips too.", quote: card.provides[0], act: "ask", ask: `By which date can you send me this: ${card.provides.map(x => x.replace(/[.\s]+$/, "")).join("; ").slice(0, 200)}?` });
  if (rest.length) add({ id: "rest", level: "low", text: `Smaller open points: ${rest.join(", ")}`, why: "The agreement lists what you assume for these. Ask if one of them matters here.", act: "ask" });
  if (["website", "ecommerce", "restaurant", "app"].includes(type) && !deal.support) add({ id: "support", level: "low", text: "No support period after delivery", why: "Say how long you fix problems for free, or say that support costs extra.", act: "price" });
  const order: Level[] = ["high", "medium", "low"];
  return out.sort((a, b) => order.indexOf(a.level) - order.indexOf(b.level));
}

/** One plain word for where the project stands. How complete it is and whether it can start are two different things. */
export function standing(x: { signed: boolean; drifted: boolean; waiting: boolean; changing: boolean; risks: Risk[]; card: Agreement; empty: boolean; /** How far the approved work is. */ work?: { all: number; sent: number; accepted: number } }): string {
  const w = x.work, busy = x.signed && !x.drifted && !x.changing && w && w.all > 0 && w.sent + w.accepted > 0;
  if (busy) return w.accepted === w.all ? "All work accepted" : w.sent + w.accepted === w.all ? "All work delivered" : "Work in progress";
  if (x.signed) return x.drifted ? "Changed since the approval" : x.changing ? "A change waits for a yes" : x.card.open.length || !x.card.price ? "Some points are still open" : "Ready to start";
  if (x.empty) return "Draft";
  if (x.waiting) return "Waiting for the client’s yes";
  const high = x.risks.filter(r => r.level === "high");
  // When only the freelancer's own part is missing, no answer from the client will help.
  return !high.length ? "Ready to send" : high.every(r => r.act === "price") ? high[0].text : "Needs answers first";
}
