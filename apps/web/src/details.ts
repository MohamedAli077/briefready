import { western } from "./lang";
import { sumsIn } from "./sums";
import type { Requirement } from "./types";

/** Separates the original message from each client reply in the analysed text. */
export const SEP = "\n\n— Client reply —\n\n";

const WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, ek: 1, do: 2, teen: 3, chaar: 4, char: 4, paanch: 5, panch: 5, chhe: 6, saat: 7, aath: 8, nau: 9, das: 10 };
/** "five" and "5" are the same number. Returns undefined for anything else. */
/** "Revisions: Two rounds of changes" in an agreed scope is a limit too, also when no number was typed under the price. */
export const saidRounds = (reqs: { status: string; text: string }[]): number | undefined => { const m = reqs.filter(r => r.status === "Confirmed").map(r => r.text.match(/^Revisions: (\w+)\b/)?.[1]).filter(Boolean).pop(); return m ? toNumber(m) : undefined; };
export const toNumber = (w: string): number | undefined => (/^\d+$/.test(w) ? +w : WORDS[w.toLowerCase()]);

/** The page names a quote lists: "five pages: Home, Shop and Cart", "Pages: home, shop" or "Home, Menu and Contact pages". */
export function pageNames(quote = ""): string[] {
  const list = quote.match(/pages?\b\s*(?::|,|-|–|are|should be|will be|like|such as)?\s*(.+)$/i)?.[1] ?? quote.match(/^(.+?)\s+pages?\.?$/i)?.[1] ?? "";
  if (!/,|&|\band\b/i.test(list)) return [];
  return list.split(/\s*(?:,|&|\band\b)\s*/i).map(s => s.trim().replace(/[.:]$/, "")).filter(s => s && toNumber(s) === undefined);
}

/** "It is done when all 5 pages are live" as a line for the agreement, in the client's own words. */
export const doneText = (quote: string) => `Definition of done: “${quote.replace(/\s+/g, " ").replace(/^(?:accept(?:ed)?\s+(?:it\s+|the (?:site|website|work)\s+)?|(?:done|finished|complete)\s+)/i, "").trim()}”`;

/** The claim with every detail the client gave, so "5 named pages" always shows which five. */
export function fullText(r: Requirement): string {
  // Projects saved before 26 December 2026 only noted that there was an answer, not which one.
  if (r.text === "Acceptance criteria stated" && r.evidence) return doneText(r.evidence);
  const names = r.weightKey === "pages" && !r.text.includes(":") ? pageNames(r.evidence) : [];
  return names.length > 1 && !names.every(n => r.text.toLowerCase().includes(n.toLowerCase())) ? `${r.text}: ${names.map(n => n[0].toUpperCase() + n.slice(1)).join(", ")}` : r.text;
}

const MONTH = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
/** One form for every way to write a date, so "20 Jan 2027" equals "January 20, 2027". */
export function dateKey(s: string): string | undefined {
  const m = s.toLowerCase().match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/); if (!m) return;
  const year = s.match(/\b\d{4}\b/)?.[0], day = s.replace(/\b\d{4}\b/, "").match(/\d{1,2}/)?.[0];
  return day && `${year ?? "?"}-${MONTH.indexOf(m[1]) + 1}-${+day}`;
}
/** True when two findings about one decision say the same thing. */
export const sameValue = (a: Requirement, b: Requirement) => fullText(a) === fullText(b) || (a.weightKey === "deadline" && !!dateKey(a.text) && dateKey(a.text) === dateKey(b.text));

const BUDGET = /\bbudget\b|बजट|బడ్జెట్/i, SUM = /[₹$€£]|\brs\.?|\binr\b|\b\d+(?:\.\d+)?\s?(?:k|lakhs?|lacs?|thousand|hazaa?r|velu)\b|\d[\d,]{2,}/i;
const digits = (s: string) => (s.match(/\d[\d,.]*/g) ?? []).map(x => x.replace(/\D/g, "")).join("|");
/** "Can stretch to ₹28,000", "28 hazaar tak de sakte hain": how far the client can go. "Free delivery above ₹500" is a rule of the shop. */
const LIMIT = /\b(?:can|could|will|able to|willing to|happy to|ready to|prepared to|max(?:imum)?|at most|not more than|no more than|up ?to|limit(?:ed)?|ceiling|cap(?:ped)?|afford|stretch\w*|spend\w*|within|under|budget\w*|fund\w*)\b|\btak\b|\bvaraku\b|तक|बजट|వరకు|బడ్జెట్/iu;
const OWN_COST = /\b(?:ads?|ad[- ]spend|advert\w*|hosting|domain|maintenance|deposit|advance|delivery|shipping|orders?|products?|customers?|coupons?|fee|per|each|monthly)\b/i;
/** The same amount as the client's budget, in any words, or the client's limit in another amount. */
function sameLimit(r: Requirement, all: Requirement[]): boolean {
  if (r.weightKey || r.manual !== undefined || r.source === "user_added") return false;
  const sums = sumsIn(western(r.text)); if (!sums.length) return false;
  const known = all.filter(b => b.weightKey === "budget" && b !== r).flatMap(b => sumsIn(western(b.text)));
  if (known.some(k => sums.includes(k)) && !OWN_COST.test(r.text)) return true;
  return !["feature", "deliverable"].includes(r.category) && LIMIT.test(r.text) && !OWN_COST.test(r.text) && /\b(?:client|we|i|they|can|could|stretch|spend|afford|budget|max|maximum|limit)\b|तक|వరకు|\btak\b|\bvaraku\b/i.test(r.text) && known.length > 0 && sums.every(s => s >= 1000);
}
/** What the client can spend, under whatever name or category it was found (the AI sometimes finds it a second time). It is for the freelancer only: never a part of the work, and never on the client's page. */
export const isBudget = (r: Requirement, all: Requirement[] = []): boolean => r.weightKey === "budget" || sameLimit(r, all) || (!r.weightKey && !/\b(?:ads?|advert\w*|marketing|media|campaign)\b/i.test(r.text) && (/^(?:(?:the|my|our|clients?|client['’]s|total|overall|max|maximum|project|website|estimated|approximate|confirmed|agreed|stated|conflicting|two|not the)\s+)*(?:budget|बजट|బడ్జెట్)(?!\s*[- ]?(?:friendly|tracker|planner|calculator|app|page|tool|section|feature))/i.test(r.text)
  || (BUDGET.test(r.text) && SUM.test(r.text))
  || (r.status === "Confirmed" && !["feature", "deliverable"].includes(r.category) && SUM.test(r.text) && /^[^\d]{0,40}[\d,.]+\s*(?:k|lakhs?|thousand|rupees|inr)?\W*$/i.test(r.text) && /\b(?:price|cost|amount|total|spend\w*|pay|money|limit)\b/i.test(r.text) && all.some(b => b.weightKey === "budget" && b.status === "Confirmed" && digits(b.text) === digits(r.text)))));
/** The delivery date a second time, found as a point of its own. It has its own line, which also follows a change. */
export const isDayAgain = (r: Requirement, all: Requirement[]): boolean => !r.weightKey && /^(?:the\s+)?(?:(?:final|project|website)\s+)?(?:delivery(?: date)?|deadline|due(?: date)?|ready|complet\w+|deliver|launch(?: date)?)\b/i.test(r.text) && !!dateKey(r.text) && all.some(b => b.weightKey === "deadline" && b.status === "Confirmed" && dateKey(b.text) === dateKey(r.text));

export const isConflict = (r: Requirement) => r.status === "Unclear" && /^(?:Conflicting|Possible conflict|Two different|Page count does not match)/i.test(r.text);
/** The last item. Array.at is missing on some older phones. */
export const last = <T,>(xs: T[]): T | undefined => xs[xs.length - 1];
export const STATUS_WORD = { Confirmed: "Clear", Unclear: "Vague", Missing: "Missing" } as const;
/** Makes a text box as tall as its text. */
export const fit = (el: HTMLTextAreaElement | null) => { if (el) { el.style.height = "auto"; el.style.height = el.scrollHeight + "px"; } };
/** "send the logo and photos" as the thing itself: "the logo and photos". Only for showing: what is stored and approved keeps the client's words. */
export const thing = (s: string) => s.replace(/^(?:will\s+)?(?:send|share|give|provide|upload|bring|email|whatsapp)s?\s+(?:you\s+)?/i, "").replace(/\s+(?:(?:main|mai|mein|hum|nenu|memu)\s+)?(?:bhej|de|pampi\w*|ist\w*)\s*(?:dunga|dungi|denge|du|doonga)?[.\s]*$/i, "").trim() || s;

/** These things are never the finished work, whatever verb stands next to them. "Deliver the draft" is still a draft. */
export const HALFWAY = /\b(?:first|initial|rough|1st)\s+(?:\w+\s+)?(?:drafts?|designs?|looks?|cuts?|previews?|concepts?|screens?)\b|\b(?:trial|beta|test|demo)\s+(?:versions?|builds?)\b|\b(?:drafts?|mock ?-?ups?|wire ?frames?|prototypes?|sketch(?:es)?)\b|\b(?:invoice|instal\w*|advance)\b|\b(?:i|we)(?:\s+(?:will|can|shall)|['’]ll)\s+(?:\w+\s+)?(?:send|share|give|provide|upload|pay|transfer|e-?mail)\b/i;
/** After one of those, the work itself is named again: "I'll send the photos so you can launch by 5 May". */
export const THEN_WORK = /\b(?:launch|deliver|finish|go live|live)\b/i;
