import { useSyncExternalStore } from "react";
import { MOST, typed } from "./money";

/**
 * What is being typed in the money boxes. It lives outside the boxes, so text that cannot be read is still there after
 * a look at another tab, and nothing about money can be sent while it is.
 */
interface Entry { text: string; label: string; bad: string }
let boxes: Record<string, Entry> = {};
const heard = new Set<() => void>();
const put = (next: Record<string, Entry>) => { boxes = next; heard.forEach(f => f()); };
export const setBox = (id: string, e: Entry) => put({ ...boxes, [id]: e });
export function dropBox(id: string) { if (id in boxes) { const { [id]: _, ...rest } = boxes; put(rest); } }
/** When another project opens, or after Undo. */
export const clearBoxes = () => { if (Object.keys(boxes).length) put({}); };
export const useBoxes = () => useSyncExternalStore(f => { heard.add(f); return () => { heard.delete(f); }; }, () => boxes);
/** The first box in this part of the page that cannot be read, in a sentence. "" when all can. */
export function unread(part: string, all = boxes): string {
  const e = Object.entries(all).find(([id, x]) => id.startsWith(part + ":") && x.bad)?.[1];
  return e ? `${e.label}: “${e.text.trim().slice(0, 30)}” is not an amount. ${e.bad}` : "";
}

export interface Rules { cur?: string; /** A credit is written with a minus. */ minus?: boolean; /** What to do instead of writing 0, where 0 means nothing. */ zero?: string }
/** The amount in what somebody typed, or why there is none. An empty box is neither. */
export function readBox(s: string, { cur, minus, zero }: Rules = {}): { minor?: number; bad: string } {
  if (!s.trim()) return { bad: "" };
  const neg = /^\s*[-−]/.test(s), bare = s.replace(/^\s*[-−]\s*/, ""), v = typed(bare, cur);
  if (v !== null && neg && !minus) return { bad: "Write it without a minus." };
  if (v === 0 && zero) return { bad: zero };
  if (v !== null) return { minor: neg ? 0 - v : v, bad: "" };
  if (cur && typed(bare) !== null) return { bad: `This box is in ${cur}.` };
  if (/^\D{0,3}[\d,]{13,}/.test(bare)) return { bad: `The most is ${(MOST / 100).toLocaleString("en-IN")}.` };
  return { bad: "Write a number, like 18000, 18k or 1.5 lakh." };
}
