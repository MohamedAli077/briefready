/**
 * Method 2 of the chat test. It replaces the scoring in chat80.ts, which stays as it was so old numbers can be made again.
 * What a point SAYS is judged only by its own text. The client's words behind it are judged on their own, so a right quote can never
 * hide a wrong value. Definitions are in eval/chats/README.md.
 */
import { amounts } from "../src/deal/money";
import { linesOf, readMoney } from "../src/deal/talk";
import { sortRequest } from "../src/deal/work";
import { analyze } from "../src/analyze";
import { isConflict, toNumber } from "../src/details";
import { western } from "../src/lang";
import type { Requirement } from "../src/types";
import { read, type Case } from "./chat80";
export { aiOnly, forMeaning, full, read, rulesFor, together } from "./chat80";

export const METHOD = "2";
/** What one chat asks of the AI: two questions, with about this many characters of client text. */
export const size = (c: Case) => read(c).ct.text.length;

// ---- Dates -------------------------------------------------------------------------------------------------------------
const MONTHS = ["jan(?:uary)?|जनवरी|జనవరి", "feb(?:ruary)?|फ़रवरी|फरवरी|ఫిబ్రవరి", "mar(?:ch)?|मार्च|మార్చి", "apr(?:il)?|अप्रैल|ఏప్రిల్", "may|मई|మే", "june?|जून|జూన్", "july?|जुलाई|జూలై|జులై", "aug(?:ust)?|अगस्त|ఆగస్టు|ఆగస్ట్", "sept?(?:ember)?|सितंबर|सितम्बर|సెప్టెంబర్|సెప్టెంబరు", "oct(?:ober)?|अक्टूबर|अक्तूबर|అక్టోబర్|అక్టోబరు", "nov(?:ember)?|नवंबर|नवम्बर|నవంబర్|నవంబరు", "dec(?:ember)?|दिसंबर|दिसम्बर|డిసెంబర్|డిసెంబరు"];
const EDGE = "(?![\\p{L}\\p{M}])", ANY = `(${MONTHS.join("|")})${EDGE}`;
export interface Day { d: number; m: number; y?: number; /** 03/04/2027 can be read in two ways. */ two?: boolean; /** 29 February 2027 does not exist. */ bad?: boolean }
const real = (d: number, m: number, y = 2028) => m >= 1 && m <= 12 && d >= 1 && d <= new Date(Date.UTC(y, m, 0)).getUTCDate();
/** Every calendar day in a text. Nothing is repaired: a day that does not exist is marked, not moved to the next month. */
export function daysIn(s: string): Day[] {
  const t = western(s).toLowerCase(), out: (Day & { at: number })[] = [], put = (at: number, d: number, m: number, y?: number, two?: boolean) => { if (!out.some(o => Math.abs(o.at - at) < 6)) out.push({ at, d, m, ...(y ? { y } : {}), ...(two ? { two } : {}), ...(real(d, m, y) ? {} : { bad: true }) }); };
  const month = (w: string) => MONTHS.findIndex(x => new RegExp(`^(?:${x})$`, "u").test(w)) + 1;
  for (const m of t.matchAll(/(?<!\d)(\d{4})-(\d{1,2})-(\d{1,2})(?!\d)/g)) put(m.index, +m[3], +m[2], +m[1]);
  for (const m of t.matchAll(/(?<![\d/.-])(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})(?![\d/])/g)) { const a = +m[1], b = +m[2], y = +m[3] < 100 ? 2000 + +m[3] : +m[3]; if (a > 12 || a === b) put(m.index, a, b, y); else if (b > 12) put(m.index, b, a, y); else put(m.index, a, b, y, true); }
  for (const m of t.matchAll(new RegExp(`(?<!\\d)(\\d{1,2})(?:st|nd|rd|th)?\\s*(?:of\\s+)?${ANY}\\.?,?(?:\\s*(\\d{4})(?!\\d))?`, "gu"))) put(m.index, +m[1], month(m[2]), m[3] ? +m[3] : undefined);
  for (const m of t.matchAll(new RegExp(`(?<![\\p{L}\\p{M}])${ANY}\\.?\\s*(\\d{1,2})(?:st|nd|rd|th)?(?!\\d)(?:,?\\s*(\\d{4})(?!\\d))?`, "gu"))) put(m.index, +m[2], month(m[1]), m[3] ? +m[3] : undefined);
  return out.sort((a, b) => a.at - b.at).map(({ at: _, ...x }) => x);
}
export type SameDay = "same" | "different" | "no year" | "two ways" | "impossible" | "none";
/** Is the day in this text the wanted one? Only "same" earns a point. */
export function sameDay(said: string, want: string): SameDay {
  const xs = daysIn(said), w = daysIn(want)[0]; if (!xs.length || !w) return "none";
  const one = (x: Day): SameDay => (x.bad || w.bad ? "impossible" : x.two || w.two ? "two ways" : x.d !== w.d || x.m !== w.m ? "different" : x.y === w.y ? "same" : x.y && w.y ? "different" : "no year");
  const rs = xs.map(one); return rs.every(r => r === "same") ? "same" : rs.find(r => r !== "same")!; // a second, other day in the same point is not a clear answer
}

// ---- Numbers written as words in Hindi and Telugu, so a right quote in those scripts is not called wrong ------------------
const NATIVE: Record<string, number> = { एक: 1, दो: 2, तीन: 3, चार: 4, पाँच: 5, पांच: 5, छह: 6, सात: 7, आठ: 8, नौ: 9, दस: 10, ఒక: 1, రెండు: 2, మూడు: 3, నాలుగు: 4, ఐదు: 5, ఆరు: 6, ఏడు: 7, ఎనిమిది: 8, తొమ్మిది: 9, పది: 10 };
const num = (w: string) => toNumber(w) ?? NATIVE[w];
// ---- What a point is about ---------------------------------------------------------------------------------------------
const KEYS: Record<string, string> = { budget: "budget", deadline: "deadline", pages: "pages", content: "content", hosting: "hosting", gateway: "gateway", pay: "pay", bookreq: "booking", accounts: "accounts", platform: "platform", concepts: "count", count: "count", pieces: "count", output: "count" };
const WORDS: [RegExp, string][] = [[/admin|dashboard/i, "admin"], [/\bblog\b(?! posts?)/i, "blog"], [/contact form/i, "contact"], [/booking|appointment|reservation|book a table/i, "booking"], [/razorpay|gateway|stripe|paytm|cash on delivery/i, "gateway"], [/online pay|payments?\b|pay online/i, "pay"], [/log ?in|accounts?\b|sign[- ]?(?:in|up)|otp/i, "accounts"], [/\bbudget\b/i, "budget"], [/deadline|deliver(?:y|ed)? (?:date|by)|\bdates?\b/i, "deadline"], [/\bpages?\b/i, "pages"], [/android|ios\b|iphone/i, "platform"], [/hosting|domain/i, "hosting"], [/concepts?|\breels?\b|\bvideos?\b|blog posts?|articles?|posts? per/i, "count"]];
export const SLOTS = [...new Set([...Object.values(KEYS), ...WORDS.map(w => w[1])])];
/** Which money a point is about. Only a budget can answer the question about the budget. */
export type Role = "budget" | "quote" | "paid" | "left" | "outside" | "recurring" | "other";
export function roleOf(text: string): Role {
  const t = text.toLowerCase(), head = t.split(":")[0];
  if (/\bad (?:spend|budget)|hosting|domain|licen[cs]e|subscription/.test(head)) return "outside";
  if (/budget/.test(head)) return "budget";
  if (/\b(?:paid|received|advance)\b/.test(t)) return "paid"; if (/\b(?:balance|remaining|outstanding|left to pay)\b/.test(t)) return "left";
  if (/\b(?:quot\w*|price|fee|charges?|final amount)\b/.test(t)) return "quote"; if (/\bbudget\b|\bafford|\bspend\b/.test(t)) return "budget";
  return /\bper (?:month|year)|monthly|yearly/.test(t) ? "recurring" : "other";
}
/** Which kind of day a point is about. Only the day the work is delivered answers the question about the deadline. */
export type DayRole = "delivery" | "payment" | "content" | "milestone" | "past" | "other";
export function dayRoleOf(text: string): DayRole {
  const t = text.toLowerCase();
  if (/\b(?:original|previous|earlier|old|last)\b/.test(t)) return "past"; if (/\b(?:pay\w*|advance|invoice)\b/.test(t)) return "payment"; if (/\b(?:photos?|content|logo|text|images?|menu)\b/.test(t)) return "content";
  if (/\b(?:milestone|draft|first (?:version|design)|phase)\b/.test(t)) return "milestone"; return /deadline|deliver|\blive\b|launch|ready|finish|complete|due/.test(t) ? "delivery" : "other";
}
export type State = "yes" | "no" | "later" | "?" | "!";
export function slotOf(r: Requirement): string | undefined {
  if (r.category === "objective") return;
  const s = (r.weightKey && r.weightKey !== "booking" && KEYS[r.weightKey]) || WORDS.find(([re]) => re.test(r.text))?.[1];
  // Money for something else is not the budget, whatever word it uses.
  return s === "budget" && roleOf(r.text) === "outside" ? undefined : s;
}
export function stateOf(r: Requirement): State {
  if (isConflict(r) || /^Possible conflict|does not match|^Conflicting/i.test(r.text)) return "!";
  if (/^Later:/.test(r.text)) return "later"; if (/^Excluded:/.test(r.text)) return "no";
  if (r.status !== "Confirmed") return "?";
  if (/^(?:no|without|exclude\w*|not)\b|\bnot (?:needed|required|wanted|include\w*)\b|\bno (?:need|user|login|accounts?|blog|online)\b/i.test(r.text)) return "no";
  if (/\b(?:later|future|next (?:phase|version)|phase (?:2|two))\b/i.test(r.text)) return "later";
  return "yes";
}
const UNIT: Record<string, string> = { pages: "pages?", count: "concepts?|options?|reels?|videos?|(?:blog )?posts?|articles?|designs?|logos?" };
/** The number a point claims. Several different ones are no clear answer. */
function claimed(slot: string, text: string): number[] {
  const t = western(text).toLowerCase(), near = [...t.matchAll(new RegExp(`([\\p{L}\\p{M}\\d]+)\\s+(?:${UNIT[slot]})(?![\\p{L}])`, "gu"))].map(m => num(m[1])).filter((n): n is number => !!n);
  const label = t.match(/(?:count|number of [^:]*|pages|concepts|videos|posts)\s*:\s*([\p{L}\p{M}\d]+)/u), after = label ? num(label[1]) : null;
  const all = near.length || after ? [...near, ...(after ? [after] : [])] : t.split(/[^\p{L}\p{M}\d]+/u).map(w => num(w)).filter((n): n is number => !!n);
  return [...new Set(all)];
}
const NAMED = ["razorpay", "stripe", "paytm", "phonepe", "cash on delivery", "android", "iphone", "ios"];
/** Does the point's own text carry the wanted value? The quote is never looked at here. "" when it does, else why not. */
export function wrongValue(slot: string, want: string, text: string): string {
  if (want === "yes") return "";
  if (slot === "budget") {
    const role = roleOf(text); if (role !== "budget") return `is about ${role === "other" ? "other" : role} money, not the budget`;
    const xs = [...new Set(amounts(/budget|₹|rs/i.test(text) ? text : "budget " + text).flatMap(a => [a.minor, ...(a.min !== undefined ? [a.min] : [])]))].map(x => x / 100);
    return xs.length === 1 && xs[0] === +want ? "" : `says ${xs.join(" and ") || "no amount"}`;
  }
  if (slot === "deadline") { const role = dayRoleOf(text), d = sameDay(text, want); return !["delivery", "other"].includes(role) ? `is a ${role} date, not the delivery date` : d === "same" ? "" : `date: ${d}`; }
  if (slot === "pages" || slot === "count") { const xs = claimed(slot, text); return xs.length === 1 && xs[0] === +want ? "" : `says ${xs.join(" and ") || "no number"}`; }
  const t = text.toLowerCase(), w = want.toLowerCase(), others = NAMED.filter(x => x !== w && !(w === "ios" && x === "iphone") && t.includes(x));
  return new RegExp(`\\b${w}\\b`).test(t) && !others.length ? "" : `does not name only ${want}`;
}
/** Can the claimed value be read in the point's own quote? A simple check by number, day or name. It does not replace a person reading it. */
export function backed(slot: string, r: Requirement): boolean | undefined {
  const q = r.evidence; if (!q) return false;
  if (slot === "budget") { const a = amounts("budget " + r.text).map(x => x.minor), b = amounts("budget " + q).flatMap(x => [x.minor, x.min]); return a.length ? a.every(x => b.includes(x)) : undefined; }
  if (slot === "deadline") { const a = daysIn(r.text); return a.length ? a.every(x => daysIn(q).some(y => y.d === x.d && y.m === x.m && (!y.y || y.y === x.y))) : undefined; }
  if (slot === "pages" || slot === "count") { const a = claimed(slot, r.text), b = western(q).toLowerCase().split(/[^\p{L}\p{M}\d]+/u).map(w => num(w)); return a.length ? a.every(x => b.includes(x)) : undefined; }
  const named = NAMED.filter(x => r.text.toLowerCase().includes(x)); return named.length ? named.every(x => q.toLowerCase().includes(x) || (x === "cash on delivery" && /\bcod\b/i.test(q))) : undefined;
}

// ---- Counting ----------------------------------------------------------------------------------------------------------
const list = (x: string | string[]) => (Array.isArray(x) ? x : [x]);
const kind = (w: string): State => (w === "no" || w === "later" || w === "?" || w === "!" ? w : "yes");
export const zero = () => ({
  /** Confirmed points about a labelled kind of decision: right, wrong, and the wanted ones that were not found. */ tp: 0, fp: 0, fn: 0,
  /** The false ones, by reason. */ fpValue: 0, fpState: 0, fpExtra: 0,
  /** Points that must not be confirmed, and how many were. */ traps: 0, trapFell: 0, /** "?" labels, and how many were shown as open. */ open: 0, openShown: 0,
  no: 0, noFound: 0, later: 0, laterFound: 0, clash: 0, clashFound: 0,
  /** Labelled wishes: was the decision seen at all, with the right status, with the right value? */ want: 0, seen: 0, status: 0, value: 0,
  /** Every confirmed point: has it a quote, are the words in the chat, are they exactly where it says, and do they carry the value? */ claims: 0, quoted: 0, words: 0, place: 0, back: 0, backOf: 0,
  /** Not judged: no label exists for this kind of point, or it follows from a labelled one. */ outside: 0, implied: 0, again: 0,
  miss: [] as string[], unjudged: [] as string[] });
export type Counts = ReturnType<typeof zero>;
export const add = (a: Counts, b: Counts): Counts => Object.fromEntries(Object.entries(a).map(([k, v]) => [k, Array.isArray(v) ? [...v, ...(b[k as keyof Counts] as string[])] : (v as number) + (b[k as keyof Counts] as number)])) as unknown as Counts;

export function score(c: Case, reqs: Requirement[], text: string): Counts {
  const n = zero(), want = c.want ?? {}, by = new Map<string, Requirement[]>(), asked = new Set<string>();
  for (const r of reqs) {
    const s = slotOf(r); if (r.status === "Missing") { if (s) asked.add(s); continue; }
    if (s) by.set(s, [...(by.get(s) ?? []), r]);
    if (r.status !== "Confirmed") continue;
    n.claims++; if (r.evidence) { n.quoted++; if (text.includes(r.evidence)) n.words++; if (r.start !== undefined && text.slice(r.start, r.end) === r.evidence) n.place++; }
    const b = s && stateOf(r) === "yes" ? backed(s, r) : undefined; if (b !== undefined) { n.backOf++; if (b) n.back++; else n.miss.push(`${s}: “${r.text}” is not carried by its own quote`); }
    if (!s) { n.outside++; n.unjudged.push(r.text); }
  }
  if (c.conflict) { n.clash++; if (reqs.some(r => stateOf(r) === "!")) n.clashFound++; else n.miss.push("conflict not flagged"); }
  for (const slot of SLOTS) {
    const rs = by.get(slot) ?? [], exp = want[slot] === undefined ? undefined : list(want[slot]), values = (exp ?? []).filter(w => kind(w) === "yes"), states = rs.map(stateOf);
    const yes = rs.filter((_, i) => states[i] === "yes"); let good = 0, bad = 0;
    for (const r of yes) {
      const why = values.map(w => wrongValue(slot, w, r.text));
      if (why.includes("")) { if (good++) n.again++; else n.tp++; continue; }
      if (!exp && ((slot === "pay" && list(want.gateway ?? "?").some(w => kind(w) === "yes")) || (slot === "gateway" && want.pay === "yes"))) { n.implied++; n.unjudged.push(`${r.text} (follows from another label)`); continue; }
      bad++; n.fp++; if (!exp) n.fpExtra++; else if (values.length) n.fpValue++; else n.fpState++;
      n.miss.push(`${slot} confirmed as “${r.text}”, expected ${exp?.join(" or ") ?? "nothing"}${why.length ? ` (${why.join("; ")})` : ""}`);
    }
    if (!exp) continue;
    const first = kind(exp[0]), has = (s: State) => states.includes(s), okState = exp.some(w => has(kind(w)));
    if (first === "yes") {
      n.want++; if (rs.length || asked.has(slot)) n.seen++; if (yes.length) n.status++; if (good) n.value++;
      if (!good) { n.fn++; if (!yes.length) n.miss.push(`${slot} ${exp[0]} not found (${rs.length ? states.join(", ") : asked.has(slot) ? "asked as missing" : "none"})`); }
    } else {
      n.traps++; if (bad) n.trapFell++;
      if (first === "?") { n.open++; if (has("?") || has("!") || asked.has(slot) || okState) n.openShown++; }
      if (first === "no" || first === "later") { n[first]++; if (okState && !bad) n[first === "no" ? "noFound" : "laterFound"]++; else if (!bad) n.miss.push(`${slot} should be ${exp.join(" or ")}, got ${states.join(", ") || "none"}`); }
      // Leaving a contradiction merely open is not the same as noticing it.
      if (first === "!") { n.clash++; if (!bad && (has("!") || good)) n.clashFound++; else if (!bad) n.miss.push(`${slot} conflict not flagged (${states.join(", ") || "none"})`); }
    }
  }
  return n;
}

/** The freelancer's price and the client's yes, each with its own amount. */
export function money(c: Case) {
  const { msgs } = read(c), m = readMoney(linesOf({ msgs, me: "Ali" }, [])), v = (x?: { minor: number }) => (x ? x.minor / 100 : undefined);
  const agreed = v(m.agreed?.money), quote = v(m.quote);
  return { quoteOk: c.quote ? quote === +c.quote : undefined, agreedOk: c.agreed ? (c.agreed === "yes" ? agreed !== undefined && (!c.quote || agreed === +c.quote) : agreed === undefined) : undefined, said: `quote ${quote ?? "none"}, agreed ${agreed ?? "no"}` };
}
/** Later requests. A finding is matched by its own name. Its quote counts only when no finding has the name, and is reported. */
const EXTRA = ["new", "changed", "over"];
export function change(c: Case) {
  const x = c.change!, base = analyze(x.base), fs = sortRequest(base.reqs, x.msg, base.projectType), miss: string[] = [], used = new Set<number>(), own = new Set<number>(); let ok = 0, tp = 0, fn = 0, byQuote = 0;
  for (const [what, kinds] of Object.entries(x.kinds)) {
    let i = fs.findIndex((f, n) => !used.has(n) && f.label.toLowerCase().includes(what)); if (i < 0) { i = fs.findIndex((f, n) => !used.has(n) && f.quote.toLowerCase().includes(what)); if (i >= 0) byQuote++; }
    const f = fs[i]; if (i >= 0) { used.add(i); if (EXTRA.includes(kinds[0])) own.add(i); }
    if (f && kinds.includes(f.kind)) ok++; else miss.push(`“${what}” sorted as ${f?.kind ?? "nothing"}, expected ${kinds.join(" or ")}`);
    if (EXTRA.includes(kinds[0])) { if (f && EXTRA.includes(f.kind)) tp++; else fn++; }
  }
  const wrong = fs.filter((f, i) => EXTRA.includes(f.kind) && !own.has(i)); wrong.forEach(f => miss.push(`“${f.label}” called extra work`));
  return { ok, total: Object.keys(x.kinds).length, tp, fn, fp: wrong.length, byQuote, miss };
}
