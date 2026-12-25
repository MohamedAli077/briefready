import { veilAll } from "../privacy";
import { longDate, iso, type Book, type Mark } from "./book";

/**
 * Finished work that a client checks through a link. This is about the work only: it never approves a scope, a price or a payment.
 * "Submitted" is what the freelancer says. Only an answer that came through the link counts as the client's own.
 */
export type Verdict = "ok" | "fix" | "none";
export interface HandItem { id: string; text: string }
export interface Handin { token: string; key: string; at: number; items: HandItem[]; /** Where the client can look at it. */ where?: string;
  state: "sent" | "yes" | "partial" | "change" | "withdrawn"; by?: string; note?: string; parts?: string[]; on?: number }
/** What the client's page gets. Nothing else about the project is in it. */
export interface HandPayload { delivery: { items: string[]; where?: string }; project: string; from: string; lang: string; own: string[] }

export const handPayload = (items: HandItem[], where: string, project: string, from: string, lang: string): HandPayload =>
  veilAll({ delivery: { items: items.map(i => i.text), ...(where.trim() ? { where: where.trim() } : {}) }, project, from, lang, own: items.map(i => i.text) });

/** "fix:2" for the third item. Every item gets exactly one answer. */
export const code = (v: Verdict, i: number) => `${v}:${i}`;
export function verdicts(n: number, status: string, parts: string[] = []): (Verdict | undefined)[] {
  return Array.from({ length: n }, (_, i) => (status === "yes" ? "ok" : (["ok", "fix", "none"] as const).find(v => parts.includes(code(v, i)))));
}
/** The status that fits the answers, or nothing while some are still missing. */
export const statusOf = (vs: (Verdict | undefined)[]) => (!vs.length || vs.some(v => !v) ? undefined : vs.every(v => v === "ok") ? "yes" : vs.some(v => v === "ok") ? "partial" : "change");

export interface HandAnswer { status: string; by: string; note?: string; parts?: string[]; ts: number }
/** Puts the client's answer into the project. An item that was reworded after the link was made keeps its own state, because the client did not see it. */
export function takeHandin(book: Book, token: string, a: HandAnswer, now: HandItem[]): { book: Book; marks: Record<string, Mark>; skipped: string[] } | undefined {
  const h = (book.handins ?? []).find(x => x.token === token && x.state === "sent"); if (!h || !["yes", "partial", "change"].includes(a.status)) return;
  const vs = verdicts(h.items.length, a.status, a.parts), day = iso(new Date(a.ts)), marks: Record<string, Mark> = {}, skipped: string[] = [], said: Record<Verdict, string[]> = { ok: [], fix: [], none: [] };
  h.items.forEach((it, i) => {
    const v = vs[i]; if (!v) return; said[v].push(it.text);
    if (now.find(x => x.id === it.id)?.text !== it.text) { skipped.push(it.text); return; }
    marks[it.id] = { state: v === "ok" ? "accepted" : "changes", at: day, how: "link", by: a.by, ...(v === "none" ? { missing: true } : {}) };
  });
  const parts = [said.ok.length && `Accepted: ${said.ok.join("; ")}.`, said.fix.length && `Should change: ${said.fix.join("; ")}.`, said.none.length && `Not there yet: ${said.none.join("; ")}.`].filter(Boolean).join(" ");
  const text = `${a.by} checked the finished work through the link. ${parts}${a.note ? ` Note: “${a.note}”` : ""}`;
  return { marks, skipped, book: { ...book, marks: { ...book.marks, ...marks }, log: [...book.log, { ts: a.ts, who: "client", how: "link", text }],
    handins: book.handins!.map(x => (x === h ? { ...x, state: a.status as Handin["state"], by: a.by, note: a.note, parts: a.parts, on: a.ts } : x)) } };
}
/** Who says so, in words. A tick by the freelancer never looks like the client's own answer. */
export function saidBy(m: Mark | undefined, who: string): string {
  if (!m) return "";
  if (m.how === "link") return m.state === "accepted" ? `${m.by} accepted this through the link, ${longDate(m.at)}` : `${m.by} says ${m.missing ? "this is not there yet" : "this needs a change"}, ${longDate(m.at)}`;
  return m.state === "accepted" ? `You noted that ${who} accepted this, ${longDate(m.at)}` : "";
}
