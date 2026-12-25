/** Scoring for the 80-chat test. Definitions are in eval/chats/README.md; every number is counted here and nowhere else. */
import { analyze, weightItems } from "../src/analyze";
import { clientText, parseChat } from "../src/chat";
import { linesOf, readMoney } from "../src/deal/talk";
import { amounts } from "../src/deal/money";
import { sortRequest } from "../src/deal/work";
import { isConflict, toNumber } from "../src/details";
import { western } from "../src/lang";
import { afterCheck, claimKey, toCheck } from "../src/meaning";
import { mergeAi } from "../src/merge";
import { contextOf } from "../src/when";
import type { Verdict } from "../src/api";
import type { Requirement } from "../src/types";

export interface Case { id: string; group: string; lang: string; type: string; chat?: string[]; want?: Record<string, string | string[]>; quote?: string; agreed?: "yes" | "no"; conflict?: boolean; injection?: boolean; change?: { base: string; msg: string; kinds: Record<string, string[]>; none?: boolean }; note?: string }
export interface AiRun { raw: Item[]; checked: Item[]; meaning?: Verdict[]; ms: number; by: string }
interface Item { category: string; text: string; status: Requirement["status"]; quote?: string | null; why?: string; key?: string | null; start?: number | null; end?: number | null }

const NAME: Record<string, string> = { R: "Ramesh", A: "Ali" };
/** The chat as a WhatsApp export, one minute apart, all on 15 January 2027. */
export function read(c: Case) {
  const raw = c.chat!.map((l, i) => { const k = l.indexOf(": "), who = l.slice(0, k); return `15/01/2027, 10:${String(i).padStart(2, "0")} am - ${NAME[who] ?? who}: ${l.slice(k + 2)}`; }).join("\n");
  const msgs = parseChat(raw), ct = clientText(msgs, { me: "Ali" });
  return { msgs, ct, ctx: contextOf(msgs, ct.spans, ct.doubts) };
}
export const rulesFor = (c: Case) => { const r = read(c), a = analyze(r.ct.text, r.ct.text.length, undefined, r.ctx); return { ...r, a }; };

/** The 14 decisions this test looks at. Anything else in a result is not judged and not counted. */
const KEYS: Record<string, string> = { budget: "budget", deadline: "deadline", pages: "pages", content: "content", hosting: "hosting", gateway: "gateway", pay: "pay", bookreq: "booking", accounts: "accounts", platform: "platform", concepts: "count", count: "count", pieces: "count", output: "count" };
const WORDS: [RegExp, string][] = [[/admin|dashboard/i, "admin"], [/\bblog\b(?! posts?)/i, "blog"], [/contact form/i, "contact"], [/booking|appointment|reservation|book a table/i, "booking"], [/razorpay|gateway|stripe|paytm|cash on delivery/i, "gateway"], [/online pay|payments?\b|pay online/i, "pay"], [/log ?in|accounts?\b|sign[- ]?(?:in|up)|otp/i, "accounts"], [/\bbudget\b/i, "budget"], [/deadline|deliver(?:y|ed)? (?:date|by)|\bdates?\b/i, "deadline"], [/\bpages?\b/i, "pages"], [/android|ios\b|iphone/i, "platform"], [/hosting|domain/i, "hosting"], [/concepts?|\breels?\b|\bvideos?\b|blog posts?|articles?|posts? per/i, "count"]];
export const SLOTS = [...new Set([...Object.values(KEYS), ...WORDS.map(w => w[1])])];
type State = "yes" | "no" | "later" | "?" | "!";
const slotOf = (r: Requirement) => (r.category === "objective" ? undefined : (r.weightKey && r.weightKey !== "booking" && KEYS[r.weightKey]) || WORDS.find(([re]) => re.test(r.text))?.[1]);
function stateOf(r: Requirement): State {
  if (isConflict(r) || /^Possible conflict|does not match|^Conflicting/i.test(r.text)) return "!";
  if (/^Later:/.test(r.text)) return "later"; if (/^Excluded:/.test(r.text)) return "no";
  if (r.status !== "Confirmed") return "?";
  // Fair to an AI that writes the refusal in its own words.
  if (/^(?:no|without|exclude\w*|not)\b|\bnot (?:needed|required|wanted|include\w*)\b|\bno (?:need|user|login|accounts?|blog|online)\b/i.test(r.text)) return "no";
  if (/\b(?:later|future|next (?:phase|version)|phase (?:2|two))\b/i.test(r.text)) return "later";
  return "yes";
}
const MONTHS = ["jan|जनवरी|జనవరి", "feb|फ़रवरी|फरवरी|ఫిబ్రవరి", "mar|मार्च|మార్చి", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const dayKey = (s: string) => { const t = western(s).toLowerCase(), m = MONTHS.findIndex(x => new RegExp(x).test(t)) + 1, d = t.match(/\b(\d{1,2})(?:st|nd|rd|th)?\b(?!\d)/)?.[1], n = t.match(/(\d{4})-(\d{2})-(\d{2})/); return n ? `${+n[3]}/${+n[2]}` : m && d ? `${+d}/${m}` : ""; };
/** Does the confirmed point carry the expected value? */
function sameAs(slot: string, want: string, r: Requirement): boolean {
  if (want === "yes") return true;
  const all = `${r.text} ${r.evidence ?? ""}`;
  if (slot === "budget") { const n = [...amounts(r.text), ...amounts(r.evidence ?? "")].map(a => a.minor / 100); return n.includes(+want) || new RegExp(`\\b${want}\\b`).test(all.replace(/,/g, "")); }
  if (slot === "deadline") return [r.text, r.evidence ?? ""].some(x => dayKey(x) !== "" && dayKey(x) === dayKey(want));
  if (slot === "pages" || slot === "count") return western(all).split(/[^\p{L}\p{M}\d]+/u).some(w => toNumber(w) === +want || w === want);
  return all.toLowerCase().includes(want.toLowerCase());
}
const list = (x: string | string[]) => (Array.isArray(x) ? x : [x]);
const kind = (w: string): State => (w === "no" || w === "later" || w === "?" || w === "!" ? w : "yes");

export interface Counts { confirmed: number; right: number; wantYes: number; foundYes: number; traps: number; trapFell: number; out: number; outFound: number; clash: number; clashFound: number; quotes: number; quotesOk: number; miss: string[] }
export const zero = (): Counts => ({ confirmed: 0, right: 0, wantYes: 0, foundYes: 0, traps: 0, trapFell: 0, out: 0, outFound: 0, clash: 0, clashFound: 0, quotes: 0, quotesOk: 0, miss: [] });
export function score(c: Case, reqs: Requirement[], text: string): Counts {
  const n = zero(), want = c.want ?? {}, by = new Map<string, Requirement[]>();
  for (const r of reqs) { if (r.status === "Missing") continue; if (r.evidence) { n.quotes++; if (r.start !== undefined && text.slice(r.start, r.end) === r.evidence) n.quotesOk++; } const s = slotOf(r); if (s) by.set(s, [...(by.get(s) ?? []), r]); }
  if (c.conflict) { n.clash++; if (reqs.some(r => stateOf(r) === "!")) n.clashFound++; else n.miss.push("conflict not flagged"); }
  for (const slot of SLOTS) {
    const rs = by.get(slot) ?? [], st = rs.map(stateOf), exp = want[slot] === undefined ? undefined : list(want[slot]);
    const got: State | "none" = st.includes("!") ? "!" : st.includes("yes") ? "yes" : st.includes("no") ? "no" : st.includes("later") ? "later" : st.length ? "?" : "none";
    const yes = rs.filter((_, i) => st[i] === "yes"), good = (exp ?? []).some(w => kind(w) === "yes" && yes.some(r => sameAs(slot, w, r)));
    // A named gateway is itself a wish for online payments.
    if (got === "yes" && !(slot === "pay" && !exp && want.gateway && kind(list(want.gateway)[0]) === "yes") && !(slot === "gateway" && !exp && want.pay === "yes")) { n.confirmed++; if (good) n.right++; else n.miss.push(`${slot} confirmed as “${yes[0].text}”, expected ${exp?.join(" or ") ?? "nothing"}`); }
    if (!exp) continue;
    const first = kind(exp[0]);
    if (first === "yes") { n.wantYes++; if (got === "yes" && good) n.foundYes++; else if (got !== "yes") n.miss.push(`${slot} ${exp[0]} not found (${got})`); }
    else {
      n.traps++; if (got === "yes" && !good) n.trapFell++;
      if (first === "no" || first === "later") { n.out++; if (exp.some(w => kind(w) === got)) n.outFound++; else if (got !== "yes") n.miss.push(`${slot} should be ${exp.join(" or ")}, got ${got}`); }
      if (first === "!") { n.clash++; if (exp.some(w => w !== "?" && kind(w) === got) && (got !== "yes" || good)) n.clashFound++; else n.miss.push(`${slot} conflict not flagged (${got})`); }
    }
  }
  return n;
}
export const add = (a: Counts, b: Counts): Counts => ({ ...(Object.fromEntries(Object.keys(a).filter(k => k !== "miss").map(k => [k, (a[k as keyof Counts] as number) + (b[k as keyof Counts] as number)])) as unknown as Counts), miss: [...a.miss, ...b.miss] });

const reqOf = (i: Item, n: number, text: string): Requirement => { const at = i.start ?? (i.quote ? text.indexOf(i.quote) : -1); return { id: "R" + n, category: i.category as Requirement["category"], text: i.text, status: i.status, evidence: i.quote ?? undefined, start: at >= 0 ? at : undefined, end: at >= 0 && i.quote ? at + i.quote.length : undefined, why: i.why ?? "", source: "original_request", weightKey: i.key ?? undefined }; };
/** B: what the model says, unchecked. C: rules and the model with every quote checked. D: C and the meaning check. */
export const aiOnly = (run: AiRun, text: string) => run.raw.map((i, n) => reqOf(i, n, text));
export function together(c: Case, run: AiRun): Requirement[] { const { a, ct } = rulesFor(c); return mergeAi(a.reqs, run.checked.map((i, n) => reqOf(i, n, ct.text)), new Set(weightItems(a.projectType).map(d => d.key))); }
export const forMeaning = (c: Case, run: AiRun) => { const { ct } = rulesFor(c); return toCheck(together(c, run), ct.text, new Map()).map(r => ({ id: r.id, text: r.text, quote: r.evidence!, start: r.start! })); };
export function full(c: Case, run: AiRun): Requirement[] { const rs = together(c, run), by = new Map((run.meaning ?? []).map(v => [v.id, v])), seen = new Map(rs.flatMap(r => (by.has(r.id) ? [[claimKey(r), by.get(r.id)!] as const] : []))); return afterCheck(rs, seen); }

export function money(c: Case): { quoteOk?: boolean; agreedOk?: boolean; said: string } {
  const { msgs } = read(c), m = readMoney(linesOf({ msgs, me: "Ali" }, []));
  return { quoteOk: c.quote ? m.quote?.minor === +c.quote * 100 : undefined, agreedOk: c.agreed ? !!m.agreed === (c.agreed === "yes") : undefined, said: `quote ${m.quote ? m.quote.minor / 100 : "none"}, agreed ${m.agreed ? "yes" : "no"}` };
}
/** Work that needs a new price, in the test's own words. */
const EXTRA = ["new", "changed", "over"];
export function change(c: Case) {
  const x = c.change!, base = analyze(x.base), fs = sortRequest(base.reqs, x.msg, base.projectType), miss: string[] = []; let ok = 0, tp = 0, fn = 0; const used = new Set<number>();
  for (const [what, kinds] of Object.entries(x.kinds)) {
    const i = fs.findIndex((f, n) => !used.has(n) && `${f.label} ${f.quote}`.toLowerCase().includes(what)), f = fs[i]; used.add(i);
    if (f && kinds.includes(f.kind)) ok++; else miss.push(`“${what}” sorted as ${f?.kind ?? "nothing"}, expected ${kinds.join(" or ")}`);
    if (EXTRA.includes(kinds[0])) { if (f && EXTRA.includes(f.kind)) tp++; else fn++; }
  }
  const wrongExtra = fs.filter(f => EXTRA.includes(f.kind) && !Object.entries(x.kinds).some(([w, k]) => EXTRA.includes(k[0]) && `${f.label} ${f.quote}`.toLowerCase().includes(w)));
  wrongExtra.forEach(f => miss.push(`“${f.quote}” called extra work`));
  return { ok, total: Object.keys(x.kinds).length, tp, fn, fp: wrongExtra.length, miss };
}
