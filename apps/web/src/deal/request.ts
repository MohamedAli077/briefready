import type { Draft } from "./orders";
import type { Finding } from "./work";

/** An estimate, with the request it was made for. */
export interface Estimate { d: Draft; sig: string; words: string[] }
export const NONE: Draft = { free: false, working: false };
export const isBlank = (d: Draft) => d.cost === undefined && !d.free && d.days === undefined && !d.date && !d.working && d.hours === undefined && !d.spread;

/*
 * Is this still the request that was priced? A wrong "yes" sends an old price for new work. A wrong "no" costs one click.
 * So nothing here knows which words matter, like OTP or analytics. It is the other way round: every word matters,
 * in its place, except greetings and small grammar words. "No", "without", "only", "if" and "later" are never small.
 */
const POLITE = [
  /\b(?:hi|hello|hey|dear|namaste|namaskaram)\b(?: +(?!(?:no|not|only|if|add|remove|make|stop)\b)\p{L}{2,20}(?= *[,!\n]))?/gu, /\bgood (?:morning|afternoon|evening|night)\b/g, /\b(?:hope you(?:'re| are)(?: doing)? (?:well|fine|good)|how are you)\b/g,
  /\b(?:thank you|thanks|many thanks|regards|best regards|dhanyavad|dhanyavaadalu)(?: so much| very much| a lot| in advance)?\b/g, /धन्यवाद|नमस्ते|ధన్యవాదాలు|నమస్కారం|నమస్తే/g,
  /\b(?:can|could|would|will) you\b/g, /\b(?:i|we)(?:'d| would)? (?:want|need|like)(?: you)?(?: to)?\b/g,
];
const SMALL = new Set("please pls plz kindly sir madam mam maam ji garu bhai a an the is are am be to of in on at and also with that which it this so okay ok have like want need कृपया जी దయచేసి గారు".split(" "));
const COUNT: Record<string, string> = { one: "1", two: "2", three: "3", four: "4", five: "5", six: "6", seven: "7", eight: "8", nine: "9", ten: "10", twelve: "12" };
/** The words that carry the request, in their order. */
export function wordsOf(msg: string): string[] {
  let t = msg.normalize("NFKC").toLowerCase().replace(/[’‘`´]/g, "'").replace(/[ \t\u00a0]+/g, " ");
  for (const p of POLITE) t = t.replace(p, " ");
  t = t.replace(/(\p{L})[-‐‑](?=\p{L})/gu, "$1").replace(/(\d),(?=\d)/g, "$1");
  const all = (t.match(/[₹$€£%]|\d+(?:[.:]\d+)*(?:[\p{L}\p{M}]+)?|[\p{L}\p{M}][\p{L}\p{M}\p{N}]*(?:'\p{L}+)?/gu) ?? []).map(w => COUNT[w] ?? w).filter(w => !SMALL.has(w));
  return all.filter((w, i) => w !== all[i - 1] || /\d/.test(w)); // "add add a page" is a slip of the hand
}
/** One letter wrong, missing, extra or swapped with its neighbour. */
function slip(a: string, b: string): boolean {
  if (a.length > b.length) [a, b] = [b, a]; if (b.length - a.length > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  if (a.length < b.length) return a.slice(i) === b.slice(i + 1);
  return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
}
/** The same word with its spelling corrected. Short words are names of things, like OTP and SMS, so there every letter counts.
    So it does in Hindi and Telugu script, where one letter can turn "do" into "do not". One or many is a different amount of work. */
const same = (a: string, b: string, before: string) => a === b || (/^[a-z]{5,30}$/.test(a) && /^[a-z]{5,30}$/.test(b) && a[0] === b[0] && slip(a, b) && ((a !== b + "s" && b !== a + "s") || (/^\d+$/.test(before) && before !== "1")));
/** The same request, with nothing more than its punctuation, its politeness or a spelling corrected. */
export function sameWords(a: string[], b: string[]): boolean {
  if (a.length === b.length && a.every((w, i) => same(w, b[i], b[i - 1] ?? ""))) return true;
  const glue = (ws: string[]) => ws.map(w => (/\d/.test(w) ? ` ${w} ` : w)).join(""); // "sign up" and "signup"
  return Math.abs(a.length - b.length) <= 2 && glue(a) === glue(b);
}
/** What is priced, and against which agreement. */
export const sigOf = (fs: Finding[], base = "", date = "") => JSON.stringify([base, date, ...fs.map(f => [f.kind, f.signed ?? ""])]);
/** The approved version an estimate was made for. */
export const baseOf = (sig: string): string => { try { return String((JSON.parse(sig) as unknown[])[0] ?? ""); } catch { return ""; } };
/** True while an estimate belongs to what is on the screen now. */
export const fits = (e: Estimate, sig: string, words: string[]) => e.sig === sig && sameWords(e.words, words);
