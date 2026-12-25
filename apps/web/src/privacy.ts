/** Private details that do not belong in a brief, a link or an AI request. Found by rules, so it lowers the risk and does not remove it. */
export interface Secret { kind: string; start: number; end: number; /** Can open an account or move money. */ hard: boolean }
const luhn = (s: string) => { const d = s.replace(/\D/g, ""); if (d.length < 13 || d.length > 19) return false; let n = 0; for (let i = 0; i < d.length; i++) { let x = +d[d.length - 1 - i]; if (i % 2) { x *= 2; if (x > 9) x -= 9; } n += x; } return n % 10 === 0; };
const RULES: [string, RegExp, boolean, ((m: string) => boolean)?][] = [
  ["password", /\b(?:passwords?|passwd|pwd|passcode|pass ?word)\b\s*(?:is|are|:|=|-|–|hai)\s*(?!(?:reset|required|needed|protected|field|page|not|to|for|and|or)\b)(\S{4,})/gi, true],
  ["one-time code", /\b(?:otp|verification code|one[- ]time (?:code|password))\b\D{0,12}(\d{4,8})\b/gi, true],
  ["access key", /\b(?:sk|pk|rk)_(?:live|test)_[A-Za-z0-9]{8,}|\brzp_(?:live|test)_[A-Za-z0-9]{8,}|\bsk-[A-Za-z0-9_-]{16,}|\bAIza[A-Za-z0-9_-]{30,}|\bAKIA[A-Z0-9]{16}\b|\bgh[pousr]_[A-Za-z0-9]{30,}|\bgsk_[A-Za-z0-9]{20,}|\b(?:api|secret|access)[ _-]?(?:key|token)\s*(?:is|:|=)\s*\S{8,}/gi, true],
  ["card number", /(?<![\d,.])\d(?:[ -]?\d){12,18}(?![\d,])/g, true, luhn],
  ["card code", /\b(?:cvv|cvc)\b\D{0,6}\d{3,4}\b/gi, true],
  ["bank account", /\b(?:a\/?c|acc(?:oun)?t)\.?\s*(?:no|num|number|#)?\.?\s*(?:is|:|-)?\s*\d{9,18}\b|\b[A-Z]{4}0[A-Z0-9]{6}\b/gi, true],
  ["Aadhaar number", /(?<!\d)(?:aadhaa?r\D{0,12})\d{4}[ -]?\d{4}[ -]?\d{4}(?!\d)/gi, true], ["PAN", /\b[A-Z]{5}\d{4}[A-Z]\b/g, true],
  ["email", /[\w.+-]+@[\w-]+\.[\w.-]*\w/g, false], ["UPI ID", /\b[\w.-]{3,}@(?:ok\w+|ybl|ibl|axl|paytm|upi|apl|sbi|icici|hdfc\w*)\b/gi, false],
  ["phone number", /(?<![\d,.₹$-])(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}(?!\d|,\d)|(?<![\d,.])\+\d{1,3}(?:[\s-]?\d){8,12}(?!\d)/g, false],
  ["address", /\b(?:flat|house|plot|door|h\.?\s?no|d\.?\s?no)\.?\s*(?:no\.?)?\s*[\w/-]{1,10},?\s[^\n.]{5,80}?(?:road|rd|street|st|nagar|colony|layout|lane|marg|sector|block|apartments?|society|\d{6})\b/gi, false],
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
/** "a password and 2 phone numbers" */
export function named(xs: Secret[]): string {
  const n = new Map<string, number>(); for (const s of xs) n.set(s.kind, (n.get(s.kind) ?? 0) + 1);
  const w = [...n].map(([k, c]) => (c > 1 ? `${c} ${k === "address" ? "addresses" : k + "s"}` : `${/^[aeiouA]/.test(k) ? "an" : "a"} ${k}`));
  return w.length > 1 ? w.slice(0, -1).join(", ") + " and " + w[w.length - 1] : w[0] ?? "";
}
