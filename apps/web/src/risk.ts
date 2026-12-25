import { impactOf, NON_WEB } from "./analyze";
import type { Agreement } from "./approval/agreement";
import { moneyOf, paySum, priced as hasPrice, type Book, type Deal } from "./deal/book";
import { show, showSaid } from "./deal/money";
import type { Commercial } from "./deal/talk";
import { FRAMEWORK } from "./data";
import { isConflict } from "./details";
import { isClash } from "./people";
import { wantsPay } from "./stance";
import type { Requirement } from "./types";

/** Things that could go wrong with this agreement. Plain rules, no percentages: every line says what, why, and what to do about it. */
export type Level = "high" | "medium" | "low";
export type Act = "ask" | "price";
export interface Risk { id: string; level: Level; text: string; why: string; quote?: string; act: Act; /** A question that settles it, when the question list does not have one. */ ask?: string; clash?: boolean }
export const LEVEL: Record<Level, string> = { high: "Important", medium: "Worth settling", low: "Small" };
export interface About { reqs: Requirement[]; type: string; deal: Deal; card: Agreement; said: Commercial; waits: Book["waits"]; boss?: string; na: Book["na"] }

export function risksOf({ reqs, type, deal, card, said, waits, boss, na }: About): Risk[] {
  const out: Risk[] = [], add = (r: Risk) => { if (!(r.id in na)) out.push(r); }, p = deal.price, cur = moneyOf(deal), comparable = (c: string) => !c || !cur || c === cur;
  for (const r of reqs.filter(isConflict)) add({ id: "clash:" + r.text, level: "high", text: r.text.replace(/^Conflicting wishes: (.+)$/, "People on the client’s side disagree about $1"), why: r.why + (isClash(r) && boss ? ` You marked ${boss} as the one who decides, so ask ${boss}.` : ""), quote: r.evidence, act: "ask", clash: isClash(r) });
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
    if (seen.has(d.key) || d.key === "budget" || d.key === "revisions" || (d.key === "gateway" && !wantsPay(reqs))) continue; seen.add(d.key);
    const rs = reqs.filter(r => r.weightKey === d.key || (d.key === "menu" && r.weightKey === "content"));
    if (rs.some(r => r.status === "Confirmed" || isConflict(r)) || "d:" + d.key in na) continue;
    if (d.priority === 1) add({ id: "d:" + d.key, level: impactOf(d.weight) === "High" ? "high" : "medium", text: `${d.label}: ${rs.some(r => r.status === "Unclear") ? "not exact yet" : "not discussed"}`, why: impactOf(d.weight) === "High" ? "It changes the price or the time a lot." : "It can change the price or the time.", quote: rs.find(r => r.evidence)?.evidence, act: "ask" });
    else rest.push(d.label.toLowerCase());
  }
  if (!deal.rounds && !reqs.some(r => r.status === "Confirmed" && /revision|rounds? of changes/i.test(r.text)))
    add({ id: "rounds", level: "medium", text: "No limit on changes", why: "Without a number of rounds, the client can keep asking for changes inside the same price.", act: "price" });
  if (priced && p!.kind !== "free" && !deal.pays.length) add({ id: "plan", level: "medium", text: "No payment plan", why: "The agreement does not say when you get paid.", act: "price" });
  for (const c of deal.costs) if (!c.included && !c.by) add({ id: "cost:" + c.id, level: "medium", text: `Nobody is named to pay for: ${c.what}`, why: c.every ? "This cost comes back, so it should be clear who pays it." : "The client may think it is part of your price.", act: "price" });
  if (card.provides.length && !waits.some(w => w.due)) add({ id: "waits", level: "medium", text: "No date for what the client must send", why: "If it comes late, your delivery date slips too.", quote: card.provides[0], act: "ask", ask: `By which date can you send me this: ${card.provides.map(x => x.replace(/[.\s]+$/, "")).join("; ").slice(0, 200)}?` });
  if (rest.length) add({ id: "rest", level: "low", text: `Smaller open points: ${rest.join(", ")}`, why: "The agreement lists what you assume for these. Ask if one of them matters here.", act: "ask" });
  if (["website", "ecommerce", "restaurant", "app"].includes(type) && !deal.support) add({ id: "support", level: "low", text: "No support period after delivery", why: "Say how long you fix problems for free, or say that support costs extra.", act: "price" });
  const order: Level[] = ["high", "medium", "low"];
  return out.sort((a, b) => order.indexOf(a.level) - order.indexOf(b.level));
}

/** One plain word for where the project stands. How complete it is and whether it can start are two different things. */
export function standing(x: { signed: boolean; drifted: boolean; waiting: boolean; changing: boolean; risks: Risk[]; card: Agreement; empty: boolean }): string {
  if (x.signed) return x.drifted ? "Changed since the approval" : x.changing ? "A change waits for a yes" : x.card.open.length || !x.card.price ? "Some points are still open" : "Ready to start";
  if (x.empty) return "Draft";
  if (x.waiting) return "Waiting for the client’s yes";
  const high = x.risks.filter(r => r.level === "high");
  // When only the freelancer's own part is missing, no answer from the client will help.
  return !high.length ? "Ready to send" : high.every(r => r.act === "price") ? high[0].text : "Needs answers first";
}
