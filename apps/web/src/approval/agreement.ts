import { assumptionsFrom, type Edits } from "../assume";
import { fullText, isBudget, isConflict, isDayAgain } from "../details";
import { dateIn, known, type Lang } from "../lang";
import { baseTotal, longDate, moneyOf, NO_DEAL, paySum, priced, priceText, totalOf, type Deal } from "../deal/book";
import { show } from "../deal/money";
import { veilAll } from "../privacy";
import { ANSWER } from "../noticed";
import type { Requirement } from "../types";

/** "when" is a condition, "due" is a day. A payment can have both, and neither of them replaces the other. Agreements from before had the day in "when". */
export interface PayLine { title: string; amount: string; when: string; due?: string }
export interface CostLine { what: string; amount: string; every: "" | "month" | "year"; who: "client" | "me" | ""; included: boolean; sure: "confirmed" | "estimated" | "unknown" }
/** What a change does to the approved version, for the client to decide on. */
export interface ChangeLines {
  from: number; to: number; added: string[]; removed: string[]; modified: { was: string; now: string }[];
  /** "₹8,000", or "" when there is no extra charge. */
  cost: string; less: boolean; oldTotal: string; newTotal: string; days: number; working: boolean; oldDate: string; newDate: string;
  /** Payments that become smaller. */
  pays?: { title: string; was: string; now: string; by: string }[];
}
/**
 * The one description of what is being agreed. The card, the client's page, the message, the brief, the PDF and
 * every saved version are all made from this, so none of them can leave something out that another one shows.
 * Links made before v 2 have only the first group of fields.
 */
export interface Agreement {
  v: 1 | 2; from: string; who: string; project: string;
  confirmed: string[]; provides: string[]; assumed: { label: string; text: string }[]; open: { text: string; note: string }[];
  /** The freelancer's price. In a v 1 link this could be the client's budget. */
  price: string; date: string;
  /** The language the client reads first, and the lines this website cannot translate by itself. */
  lang?: Lang; own?: string[];
  budget?: string; limits?: string[]; excluded?: string[]; later?: string[];
  added?: { title: string; amount: string }[]; total?: string; pays?: PayLine[]; costs?: CostLine[]; terms?: string[];
  n?: number; made?: string; change?: ChangeLines;
  /** The kind of project, in words, when this was made. */
  kind?: string;
  /** Worked out later from an approval that did not keep the client's page. Never set on a page a client has seen. */
  rebuilt?: boolean;
}
/** For approvals from before the client's page was kept. Assumptions and open points are left out: nobody knows whether the client saw them. */
export const rebuilt = (reqs: Requirement[], from: string, who: string, project: string, deal?: Deal): Agreement => ({ ...agreementOf(reqs, from, who, project, deal), assumed: [], open: [], rebuilt: true });
const costLines = (a: Agreement) => (a.costs ?? []).flatMap(c => [c.what]);
/** Every line on the page that is not fixed text. */
export const linesOf = (a: Agreement) => [...new Set([a.price, a.date, a.budget ?? "", ...a.confirmed, ...a.provides, ...(a.limits ?? []), ...(a.excluded ?? []), ...(a.later ?? []), ...a.assumed.flatMap(x => [x.label, x.text]), ...a.open.flatMap(x => [x.text, x.note]),
  ...(a.added ?? []).map(x => x.title), ...(a.pays ?? []).flatMap(p => [p.title, p.when, p.due ?? ""]), ...costLines(a), ...(a.terms ?? []), ...(a.change ? [...a.change.added, ...a.change.removed, ...a.change.modified.flatMap(m => [m.was, m.now])] : [])].filter(Boolean))];
export const withLang = (a: Agreement, lang: Lang): Agreement => ({ ...a, lang, own: linesOf(a).filter(l => known(l, "hi") === undefined || known(l, "te") === undefined) });
/** "2 jan" and "January 20, 2027" as "2 January" and "20 January 2027". Anything that is more than a date stays as it is. */
const oneDate = (t: string) => dateIn(t, "en") ?? t;
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const LATER = /^(?:Later|Only if):\s*/;
export const isLater = (r: Requirement) => LATER.test(r.text);
export const isExcluded = (r: Requirement) => /^Excluded:/i.test(r.text);

export function agreementOf(all0: Requirement[], from: string, who: string, project: string, deal: Deal = NO_DEAL, edits: Edits = {}): Agreement {
  // The budget may be here twice, under other names. Only its own line stays, and with a price there is nothing left to ask about it.
  const reqs = all0.filter(r => !(isBudget(r, all0) && (r.weightKey !== "budget" || r.status !== "Confirmed") && (r.status === "Confirmed" || priced(deal.price))) && !isDayAgain(r, all0));
  const ok = reqs.filter(r => r.status === "Confirmed");
  const val = (k: string, strip: RegExp) => ok.find(r => r.weightKey === k)?.text.replace(strip, "").trim() ?? "";
  const provides = (r: Requirement) => (r.weightKey === "content" && !/^Content:/.test(r.text)) || r.category === "responsibility";
  // Hosting with its own cost line needs no second line that only assumes it.
  const paidHost = deal.costs.some(c => /hosting|domain/i.test(c.what) && c.by), all = assumptionsFrom(reqs, edits).filter(a => !(a.key === "hosting" && paidHost && !a.mine)), assumed = all.filter(a => !a.firm), firm = all.filter(a => a.firm);
  const conflicts = reqs.filter(isConflict), vague = reqs.filter(r => r.status === "Unclear" && !isConflict(r) && !isLater(r));
  // Points with no standard assumption still need to be visible to the client. With a price set, the budget is no longer a question.
  const unsaid = reqs.filter(r => r.status === "Missing" && !all.some(a => a.id === r.id) && !edits[r.weightKey ?? ""]?.off && !(r.weightKey === "budget" && priced(deal.price)) && !(r.weightKey === "hosting" && paidHost));
  const clash = (f: (r: Requirement) => boolean) => conflicts.some(f);
  const main = ok.filter(r => !["budget", "deadline"].includes(r.weightKey ?? "") && !provides(r) && !isExcluded(r) && !isLater(r) && !ANSWER.test(r.text));
  const uniq = (xs: string[]) => [...new Set(xs)];
  const p = paySum(deal), t = totalOf(deal), cur = moneyOf(deal), money = (n?: number) => (n === undefined ? "" : show(n, cur));
  // A password or an account number in the chat never reaches the agreement, the link or the PDF.
  return veilAll<Agreement>({
    v: 2, from: from.trim(), who, project,
    confirmed: uniq(main.filter(r => r.category !== "constraint").map(r => cap(fullText(r).replace(/^Project objective:\s*/i, "")))),
    limits: uniq(main.filter(r => r.category === "constraint").map(r => cap(fullText(r)))),
    excluded: uniq(ok.filter(isExcluded).map(r => cap(r.text.replace(/^Excluded:\s*/i, "")))),
    later: uniq(reqs.filter(isLater).map(r => cap(r.text.replace(LATER, "")))),
    provides: uniq(ok.filter(r => provides(r) && !isExcluded(r)).map(r => r.text.replace(/^Client responsibility:\s*/i, "").replace(/^(?:will )?provides?\s+/i, "").replace(/^(?:(?:i|we)\s+)?(?:(?:will|can)\s+)?(?:handle|manage|arrange|take care of|pay for|buy)\s+(?:the\s+|my\s+|our\s+)?(?=(?:hosting|domain)\b)/i, "").replace(/^client (?:will )?(?:handles?|manages?|arranges?)\s+(?:the\s+)?(?=(?:hosting|domain)\b)/i, ""))),
    assumed: assumed.map(a => ({ label: a.label, text: a.text })),
    open: [...conflicts.map(r => ({ text: r.text, note: r.why })),
      ...vague.map(r => ({ text: r.text.replace(/^Vague wording:\s*/i, "").replace(/^Deadline wording:\s*/i, "Deadline "), note: "Meaning not agreed yet" })),
      ...firm.map(a => ({ text: a.label, note: "Suggestion, please confirm: " + a.text })),
      ...unsaid.map(r => ({ text: r.text, note: "Not discussed yet" })),
      ...deal.costs.filter(c => c.sure === "unknown" && !c.included).map(c => ({ text: c.what, note: "The cost is not known yet" }))],
    price: priceText(deal.price),
    budget: clash(r => r.weightKey === "budget") ? "" : val("budget", /^(?:the\s+)?budget(?::|\s+is\b|\s+of\b)\s*/i),
    date: clash(r => r.weightKey === "deadline" || /dates/i.test(r.text)) ? "" : oneDate(val("deadline", /^Delivery date:\s*/i)),
    added: deal.added.map(a => ({ title: a.title, amount: show(a.minor, cur) })),
    total: deal.added.length || baseTotal(deal.price).basis ? money(t.minor) : "",
    pays: p.rows.map(r => ({ title: r.pay.title, amount: r.minor === undefined ? (r.pay.pct !== undefined ? r.pay.pct + "%" : "") : money(r.minor) + (r.pay.pct !== undefined ? ` (${r.pay.pct}%${deal.added.length ? " of the original price" : ""})` : ""), when: r.pay.when?.trim() ?? "", ...(r.pay.due ? { due: longDate(r.pay.due) } : {}) })),
    costs: deal.costs.map(c => ({ what: c.what, amount: c.minor === undefined ? "" : show(c.minor, c.cur), every: c.every, who: c.by, included: c.included, sure: c.sure })),
    terms: [...(deal.rounds ? [`Rounds of changes included: ${deal.rounds.n}`, ...(deal.rounds.means ? [`One round means: ${deal.rounds.means}`] : []), ...(deal.rounds.extra ? [`Each extra round: ${show(deal.rounds.extra, cur)}`] : [])] : []),
      ...(deal.support ? [`Support after delivery: ${deal.support}`] : []), ...(deal.handover ? [`Ownership and handover: ${deal.handover}`] : []), ...(deal.terms ? [cap(deal.terms)] : [])],
  });
}
/** The price line in one form for v 1 and v 2: in old links the budget was shown as the price, and it stays what the client saw. */
export const hasPrice = (a: Agreement) => !!a.price;
export const costText = (c: CostLine) => `${c.what}: ${c.amount ? c.amount + (c.every ? " per " + c.every : "") : "cost not known yet"}${c.included ? ", included in the price" : c.who === "client" ? ", you pay this separately" : c.who === "me" ? ", paid by us" : ", who pays is open"}${c.sure === "estimated" ? " (estimate)" : ""}`;
export const payText = (p: PayLine) => [p.title, p.amount].filter(Boolean).join(": ") + (p.when ? `, ${p.when}` : "") + (p.due ? `, due ${p.due}` : "");
