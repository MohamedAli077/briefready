import type { Draft } from "./orders";
import type { Finding } from "./work";

/** An estimate, with the request it was made for. */
export interface Estimate { d: Draft; sig: string; words: string[] }
export const NONE: Draft = { free: false, working: false };
export const isBlank = (d: Draft) => d.cost === undefined && !d.free && d.days === undefined && !d.date && !d.working && d.hours === undefined && !d.spread;

const FILLER = /^(?:please|thanks?|thank|hello|dear|also|just|kindly|with|would|could|want|need|like|that|this|have)$/;
export const wordsOf = (msg: string) => [...new Set(msg.toLowerCase().match(/[\p{L}\p{M}]{4,}|\d[\d.,]*\d|\d/gu) ?? [])].filter(w => !FILLER.test(w));
/** How many letters differ, up to 3. */
function off(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 3;
  let row = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); row = next; }
  return Math.min(3, row[b.length]);
}
const near = (a: string, b: string) => a === b || (!/\d/.test(a + b) && off(a, b) <= (Math.min(a.length, b.length) > 5 ? 2 : 1));
/** The same request with a comma or a spelling corrected. A new number or two new words make it another request. */
export function sameWords(a: string[], b: string[]): boolean {
  const lost = a.filter(x => !b.some(y => near(x, y))), extra = b.filter(x => !a.some(y => near(x, y)));
  return lost.length + extra.length <= 1 && ![...lost, ...extra].some(w => /\d/.test(w));
}
/** What is priced, and against which agreement. */
export const sigOf = (fs: Finding[], base = "", date = "") => JSON.stringify([base, date, ...fs.map(f => [f.kind, f.signed ?? ""])]);
/** True while an estimate belongs to what is on the screen now. */
export const fits = (e: Estimate, sig: string, words: string[]) => e.sig === sig && sameWords(e.words, words);
