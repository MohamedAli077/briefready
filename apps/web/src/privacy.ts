/** Private details that do not belong in a brief, a link or an AI request. Found by rules, so it lowers the risk and does not remove it. */
export interface Secret { kind: string; start: number; end: number; /** Can open an account or move money. */ hard: boolean }
const luhn = (s: string) => { const d = s.replace(/\D/g, ""); if (d.length < 13 || d.length > 19) return false; let n = 0; for (let i = 0; i < d.length; i++) { let x = +d[d.length - 1 - i]; if (i % 2) { x *= 2; if (x > 9) x -= 9; } n += x; } return n % 10 === 0; };
const RULES: [string, RegExp, boolean, ((m: string) => boolean)?][] = [
  ["password", /\b(?:passwords?|passwd|pwd|passcode|pass ?word)\b\s*(?:is|are|:|=|-|–|hai)\s*(?!(?:reset|required|needed|protected|field|page|not|to|for|and|or)\b)(\S{4,})/gi, true],
  ["one-time code", /\b(?:otp|verification code|one[- ]time (?:code|password))\b\D{0,12}(\d{4,8})\b/gi, true],
  ["access key", /\b(?:sk|pk|rk)_(?:live|test)_[A-Za-z0-9]{8,}|\brzp_(?:live|test)_[A-Za-z0-9]{8,}|\bsk-[A-Za-z0-9_-]{16,}|\bAIza[A-Za-z0-9_-]{30,}|\bAKIA[A-Z0-9]{16}\b|\bgh[pousr]_[A-Za-z0-9]{30,}|\bgsk_[A-Za-z0-9]{20,}|\b(?:api|secret|access)[ _-]?(?:key|token)\s*(?:is|:|=)\s*\S{8,}/gi, true],
  ["card number", /(?<![\d,.])\d(?:[ -]?\d){12,18}(?![\d,])/g, true, luhn],
  ["card code", /\b(?:cvv|cvc)\b\D{0,6}\d{3,4}\b/gi, true],
  ["bank account", /\b(?:a\/?c|acc(?:oun)?t)\.?\s*(?:(?:(?:no|num|number|#)\.?|\.)\s*)?(?:(?:is|:|-)\s*)?\d{9,18}\b|\b[A-Z]{4}0[A-Z0-9]{6}\b/gi, true],
  ["Aadhaar number", /(?<!\d)(?:aadhaa?r\D{0,12})\d{4}[ -]?\d{4}[ -]?\d{4}(?!\d)/gi, true], ["PAN", /\b[A-Z]{5}\d{4}[A-Z]\b/g, true],
  ["email", /[\w.+-]{1,64}@[\w-]+\.[\w.-]*\w/g, false], ["UPI ID", /\b[\w.-]{3,64}@(?:ok\w+|ybl|ibl|axl|paytm|upi|apl|sbi|icici|hdfc\w*)\b/gi, false],
  ["phone number", /(?<![\d,.₹$-])(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}(?!\d|,\d)|(?<![\d,.])\+\d{1,3}(?:[\s-]?\d){8,12}(?!\d)/g, false],
  ["address", /\b(?:flat|house|plot|door|h\.?\s?no|d\.?\s?no)\.?\s*(?:no\.?\s*)?(?=[\w/-]{0,9}\d)[\w/-]{1,10},?\s[^\n.]{5,80}?(?:road|rd|street|st|nagar|colony|layout|lane|marg|sector|block|apartments?|society|\d{6})\b/gi, false],
  // The name of a building. After the street rule, so it can only hide more.
  ["address", /\b(?:flat|house|plot|door|h\.?\s?no|d\.?\s?no)\.?\s*(?:no\.?\s*)?(?=[\w/-]{0,9}\d)[\w/-]{1,10},?\s[^\n.]{5,80}?(?:road|rd|street|st|nagar|colony|layout|lane|marg|sector|block|apartments?|society|residency|residences?|towers?|heights|enclave|villas?|complex|plaza|bhavan|nivas|garden(?:s)?|\d{6})\b(?:,\s?[A-Z][a-z]+){0,2}(?:,?\s{1,2}(?:mumbai|delhi|new delhi|bengaluru|bangalore|hyderabad|secunderabad|chennai|kolkata|pune|ahmedabad|jaipur|surat|lucknow|kanpur|nagpur|indore|bhopal|patna|vadodara|noida|gurgaon|gurugram|ghaziabad|faridabad|thane|nashik|coimbatore|kochi|mysore|mysuru|vizag|visakhapatnam|vijayawada|guntur|tirupati|warangal|chandigarh|ranchi|raipur|agra|varanasi|udaipur|goa|madurai|mangalore|hubli|amritsar|ludhiana|dehradun|guwahati|bhubaneswar)\b)?(?:\s?-?\s?\d{6}\b)?/gi, false],
  // "Flat 402, Silver Fern, Pune": no word says it is a building, but a door number with two names after it is an address.
  ["address", /\b(?:[Ff]lat|[Hh]ouse|[Pp]lot|[Dd]oor|FLAT|[HhDd]\.?\s?[Nn]o)\.?\s{0,3}(?:[Nn]o\.?\s{0,3})?(?=[\w/-]{0,9}\d)[\w/-]{1,10},\s?(?!(?:Budget|Price|Advance|Total|Need|Want|Deliver|Final|Please|Website|Logo|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\b)[A-Z][A-Za-z']{1,20}(?:\s[A-Z][a-z]{1,20}){0,3}(?:,\s?(?!(?:Budget|Price|Advance|Total|Need|Want|Deliver|Please|Website)[a-z]*\b)[A-Z][a-z]{1,20}){1,2}/g, false],
];
export function secrets(text: string): Secret[] {
  const out: Secret[] = [];
  for (const [kind, re, hard, ok] of RULES) for (const m of text.matchAll(re)) {
    const start = m[1] ? m.index! + m[0].lastIndexOf(m[1]) : m.index!, end = m.index! + m[0].length;
    if ((!ok || ok(m[0])) && !out.some(s => s.start < end && start < s.end)) out.push({ kind, start, end, hard });
  }
  return out.sort((a, b) => a.start - b.start);
}
/** Replaces private details with their kind. Prices, dates and everything else stay as they are. */
export function mask(text: string, onlyHard = false): string {
  let out = "", at = 0;
  for (const s of secrets(text)) { if (onlyHard && !s.hard) continue; out += text.slice(at, s.start) + `[${s.kind} hidden]`; at = s.end; }
  return out + text.slice(at);
}
/** Dots of the same length, so every quote in the text keeps its place. Only for what can open an account or move money. */
export const veil = (text: string) => { let out = "", at = 0; for (const s of secrets(text)) if (s.hard) { out += text.slice(at, s.start) + text.slice(s.start, s.end).replace(/[^\s]/g, "•"); at = s.end; } return out + text.slice(at); };
/** The same for everything inside an agreement or a list of questions. */
export const veilAll = <T,>(x: T): T => (typeof x === "string" ? veil(x) : Array.isArray(x) ? x.map(veilAll) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, veilAll(v)])) : x) as T;
/** Not the client's words: an id or a link's key must stay as it is. */
const FIXED = new Set(["id", "key", "token", "base", "order", "item", "done", "gone"]);
/**
 * Hides what can open an account or move money in everything a project keeps. The same detail can be there again without the word
 * that gives it away ("password:"), in a quote for example, so what was found once is hidden wherever it is. Lengths never change.
 */
export function purger(full: string, all: unknown): <T>(x: T) => T {
  const safe = veil(full), known = new Set<string>();
  const learn = (t: string) => { for (const s of secrets(t)) if (s.hard) { const x = t.slice(s.start, s.end).replace(/[.,;:!?)]+$/, "");
    for (const w of [x, ...x.split(/[\s:=]+/), ...(x.match(/\d[\d -]{4,}\d/g) ?? [])]) if (/^[\d -]+$/.test(w) ? w.replace(/\D/g, "").length > 5 : w.length > 3 && /[\d@#$%^&*!+]/.test(w)) known.add(w); } };
  const look = (x: unknown): void => { if (typeof x === "string") learn(x); else if (x && typeof x === "object") Object.values(x).forEach(look); };
  learn(full); look(all);
  const words = [...known].sort((a, b) => b.length - a.length).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), re = words.length ? new RegExp(words.join("|"), "gi") : null;
  const one = (t: string) => { const v = veil(t); return re ? v.replace(re, m => m.replace(/\S/g, "•")) : v; };
  const go = (x: unknown): unknown => {
    if (typeof x === "string") return one(x);
    if (Array.isArray(x)) return x.map(go);
    if (!x || typeof x !== "object") return x;
    const r = x as Record<string, unknown>, out = Object.fromEntries(Object.entries(r).map(([k, v]) => [one(k), FIXED.has(k) ? v : go(v)]));
    // A quote keeps its place in the message, so take it from the hidden message.
    if (typeof r.evidence === "string" && typeof r.start === "number" && typeof r.end === "number" && r.evidence && full.slice(r.start, r.end) === r.evidence) out.evidence = one(safe.slice(r.start, r.end));
    return out;
  };
  return go as <T>(x: T) => T;
}
/** "a password and 2 phone numbers" */
export function named(xs: Secret[]): string {
  const n = new Map<string, number>(); for (const s of xs) n.set(s.kind, (n.get(s.kind) ?? 0) + 1);
  const w = [...n].map(([k, c]) => (c > 1 ? `${c} ${k === "address" ? "addresses" : k + "s"}` : `${/^[aeiouA]/.test(k) ? "an" : "a"} ${k}`));
  return w.length > 1 ? w.slice(0, -1).join(", ") + " and " + w[w.length - 1] : w[0] ?? "";
}
