import { analyze, readiness } from "./analyze";
import { dateKey, SEP } from "./details";
import type { Requirement, Status } from "./types";

export interface Step { label: string; text: string; reply?: boolean }
export interface Event { kind: "settled" | "changed" | "unclear" | "added" | "removed"; label: string; before?: string; quote?: string }
export interface Version { step: Step; score: number; events: Event[] }

type Snap = Map<string, { status: Status; text: string; quote?: string }>;
function snap(reqs: Requirement[]): Snap {
  const m: Snap = new Map();
  for (const r of reqs) {
    if (r.status === "Missing") continue;
    const k = r.weightKey && !r.text.startsWith("Excluded") ? "k:" + r.weightKey : "t:" + r.text;
    const prev = m.get(k);
    if (!prev || (prev.status !== "Confirmed" && r.status === "Confirmed")) m.set(k, { status: r.status, text: r.text, quote: r.evidence });
  }
  return m;
}

/**
 * Re-runs the deterministic analysis after every message and records what each message changed.
 * Same messages in, same history and scores out. No AI is involved.
 */
export function scopeHistory(steps: Step[], type: string, W: Record<string, number> = {}): Version[] {
  const out: Version[] = [];
  let prev: Snap = new Map();
  let text = "", replyAt = 0;
  for (const step of steps) {
    if (step.reply && !replyAt) replyAt = text.length + 1;
    text = text ? text + (step.reply ? SEP : "\n\n") + step.text : step.text;
    const a = analyze(text, replyAt || text.length, type);
    const now = snap(a.reqs);
    const events: Event[] = [];
    for (const [k, v] of now) {
      const p = prev.get(k);
      const ex = v.text.match(/^Excluded:\s*(.+)$/i);
      if (!p) {
        if (ex) events.push({ kind: "removed", label: ex[1], quote: v.quote });
        else events.push({ kind: v.status === "Confirmed" ? (k.startsWith("k:") ? "settled" : "added") : "unclear", label: v.text, quote: v.quote });
      } else if (p.text !== v.text && !(k === "k:deadline" && dateKey(p.text) && dateKey(p.text) === dateKey(v.text))) events.push({ kind: "changed", label: v.text, before: p.text, quote: v.quote });
      else if (p.status !== v.status) events.push({ kind: v.status === "Confirmed" ? "settled" : "unclear", label: v.text, quote: v.quote });
    }
    out.push({ step, score: readiness(a.reqs, type, W).value, events });
    prev = now;
  }
  return out;
}
