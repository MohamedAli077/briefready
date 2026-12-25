import { readiness, weightItems } from "../analyze";
import type { Version } from "../history";
import type { Question, Requirement } from "../types";

export interface Stair { key: string; question: string; id: string; score: number }
/** The open decisions as steps: the answer that adds most to the score comes first, each step building on the one before. */
export function stairs(reqs: Requirement[], type: string, questions: Question[], weights: Record<string, number> = {}): { now: number; steps: Stair[] } {
  const now = readiness(reqs, type, weights).value;
  const forKey = (k: string) => questions.find(q => q.id === "Q-" + k) ?? questions.find(q => q.reqId && reqs.some(r => r.id === q.reqId && r.weightKey === k));
  const answer = (k: string): Requirement => ({ id: "?" + k, category: "decision", text: k, status: "Confirmed", why: "", source: "user_added", weightKey: k });
  const open = weightItems(type).flatMap(d => {
    const q = forKey(d.key), rs = reqs.filter(r => r.weightKey === d.key);
    if (!q || rs.some(r => r.status === "Confirmed")) return [];
    return [{ d, q, gain: (weights[d.key] ?? d.weight) * (rs.some(r => r.status === "Unclear") ? 0.5 : 1) }];
  }).filter(x => x.gain > 0).sort((a, b) => b.gain - a.gain || a.d.priority - b.d.priority);
  const known = [...reqs];
  return { now, steps: open.map(({ d, q }) => { known.push(answer(d.key)); return { key: d.key, id: q.id, question: q.text, score: readiness(known, type, weights).value }; }) };
}

export interface Moment { score: number; when: string; title: string; detail: string; version: Version }
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const ORDER = [/^budget/i, /pages/i, /^delivery date/i, /^payment gateway/i, /^fulfilment/i];
const big = (label: string) => { const i = ORDER.findIndex(r => r.test(label)); return i < 0 ? ORDER.length : i; };
/** The messages that moved the project. Small talk is left out, and long chats keep the biggest moves. */
export function moments(vs: Version[], max = 7): Moment[] {
  let list = vs.map((v, i) => ({ v, i, jump: v.score - (vs[i - 1]?.score ?? 0) })).filter(x => x.i === 0 || x.v.events.length > 0);
  if (list.length > max) {
    const keep = new Set([list[0], list[list.length - 1], ...[...list].sort((a, b) => Math.abs(b.jump) - Math.abs(a.jump) || b.v.events.length - a.v.events.length)].slice(0, max));
    list = list.filter(x => keep.has(x));
  }
  return list.map(({ v, i }) => {
    // Name the message after its biggest decision: what it settled if the score rose, otherwise what it changed.
    const settled = v.events.filter(x => x.kind === "settled" && !/objective/i.test(x.label)).sort((a, b) => big(a.label) - big(b.label))[0];
    const changed = v.events.find(x => x.kind === "changed");
    const e = (v.score > (vs[i - 1]?.score ?? 0) ? settled ?? changed : changed ?? settled) ?? v.events[0];
    const d = v.step.label.match(/^(\d{1,2})[/.](\d{1,2})[/.]\d{2,4}/);
    const val = (s = "") => s.replace(/^[^:]+:\s*/, "");
    return { version: v, score: v.score, when: d ? `${+d[1]} ${MON[+d[2] - 1] ?? ""}`.trim() : v.step.label === "Original request" ? "Request" : v.step.label,
      title: i === 0 ? "First message" : e?.kind === "changed" ? `${e.label.split(":")[0]} changed` : e?.label.split(":")[0] ?? "",
      detail: e?.kind === "changed" ? `${val(e.before)} to ${val(e.label)}` : v.events.length > 1 ? `${v.events.length} points` : i === 0 || !/:/.test(e?.label ?? "") ? "" : val(e?.label).slice(0, 26) };
  });
}
