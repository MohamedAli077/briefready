import { thing } from "../details";
import type { Agreement } from "./agreement";

/**
 * The single points of an agreement a client can agree to one by one. A key is the list and the place in it, "confirmed:2",
 * so an answer always belongs to the exact agreement that was sent. Answers from before had only "scope", "price" and "date".
 */
export interface Point { key: string; group: string; text: string; /** An amount, or what an assumption says. */ more: string }
const list = (group: string, key: string, xs: { text: string; more?: string }[]): Point[] => xs.map((x, i) => ({ key: `${key}:${i}`, group, text: x.text, more: x.more ?? "" }));
export function pointsOf(a: Agreement): Point[] {
  const own = (xs: string[] = []) => xs.map(text => ({ text }));
  return [
    ...list("What you will get", "confirmed", own(a.confirmed)), ...list("What you will get", "limits", own(a.limits)),
    ...list("What you provide", "provides", own(a.provides)), ...list("Not included", "excluded", own(a.excluded)),
    ...(a.price ? [{ key: "price", group: "Price", text: a.total || a.price, more: "" }] : []),
    ...list("Payments", "pays", (a.pays ?? []).map(p => ({ text: p.title, more: p.amount }))), ...list("Other costs", "costs", (a.costs ?? []).map(c => ({ text: c.what, more: c.amount }))),
    ...(a.date ? [{ key: "date", group: "Ready by", text: a.date, more: "" }] : []),
    ...list("Terms", "terms", own(a.terms)), ...list("Assumed, unless you say otherwise", "assumed", a.assumed.map(x => ({ text: x.label, more: x.text }))),
  ];
}
/** What a client agreed to, and everything they did not tick. The second list stays open: nothing is agreed by silence. */
export function split(a: Agreement, parts: string[]): { yes: Point[]; no: Point[] } {
  const ps = pointsOf(a), old = parts.includes("scope") || !parts.some(p => p.includes(":"));
  const on = (p: Point) => parts.includes(p.key) || (old && parts.includes("scope") && p.group === "What you will get");
  return { yes: ps.filter(on), no: ps.filter(p => !on(p)) };
}
export const pointText = (p: Point) => (p.group === "Price" || p.group === "Ready by" ? `${p.group}: ${p.text}` : p.group === "What you provide" ? `The client provides: ${thing(p.text)}` : p.more ? `${p.text}: ${p.more}` : p.text);
