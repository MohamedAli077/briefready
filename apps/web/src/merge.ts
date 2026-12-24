import { covers } from "./change";
import { fullText, isConflict, pageNames, sameValue, toNumber } from "./details";
import type { Requirement, Status } from "./types";

/** Identifies an item across re-runs of the analysis, where ids are not stable. */
export const signature = (r: Requirement) => (r.weightKey ?? "") + "|" + (r.evidence ?? r.text).trim().toLowerCase();
const overlaps = (a: Requirement, b: Requirement) => a.start !== undefined && b.start !== undefined && a.start < b.end! && b.start < a.end!;

/** "Add a blog section" is a feature. Only a number of pages, a list of them, or a short answer like "5" settles the page count. */
const saysPages = (r: Requirement) => {
  const q = r.evidence ?? "", n = (w?: string) => !!w && toNumber(w) !== undefined;
  return pageNames(q).length > 1 || [...q.matchAll(/(\w+)[- ](?:\w+[- ])?pages?\b/gi)].some(m => n(m[1]) || m[0].split(/[- ]/).some(n)) || (q.trim().split(/\s+/).length <= 3 && q.split(/\W+/).some(n));
};

/**
 * Combines the built-in rules with a (later) AI result. The AI adds findings, but it can never
 * downgrade or drop a key decision that the rules confirmed with an exact quote.
 */
export function mergeAi(rules: Requirement[], ai: Requirement[], keys: Set<string>): Requirement[] {
  const kept = rules.filter(r => r.weightKey && (r.status === "Confirmed" || isConflict(r)));
  const keptKeys = new Set(kept.map(r => r.weightKey));
  const used = new Set(kept.map(r => r.id));
  const goal = rules.find(r => r.category === "objective" && r.status === "Confirmed");
  let n = 0;
  const fromAi = ai.map(a => (a.weightKey === "pages" && a.status === "Confirmed" && !saysPages(a) ? { ...a, weightKey: undefined } : a)).filter(a => {
    // The same point in other words ("Enable online payments" for "Online payments").
    if (a.status === "Confirmed" && kept.some(k => k.category === a.category && overlaps(a, k) && covers(a.text, k.text))) return false;
    if (a.weightKey && keptKeys.has(a.weightKey)) return false;
    if (a.status === "Missing" && a.weightKey && !keys.has(a.weightKey)) return false;
    return !(a.status !== "Confirmed" && kept.some(k => overlaps(a, k)));
  }).map(a => {
    // A clearly stated goal stays clear even when the AI objects to an adjective in it ("a simple logo").
    if (a.category === "objective" && a.status === "Unclear" && goal) a = { ...a, status: "Confirmed", why: goal.why };
    // Reuse the rule's id for the same finding, so questions already picked for it stay picked.
    const same = rules.find(r => !used.has(r.id) && (signature(r) === signature(a) || (!!a.weightKey && r.weightKey === a.weightKey)));
    if (same) used.add(same.id);
    return { ...a, ai: true, id: same?.id ?? "A" + String(++n).padStart(2, "0") };
  });
  const out = [...kept, ...fromAi];
  const have = new Set(out.map(r => r.weightKey).filter(Boolean));
  const rest = rules.filter(r => !used.has(r.id) && (
    r.status === "Missing" ? !have.has(r.weightKey) : r.status === "Confirmed" ? !fromAi.some(a => overlaps(a, r)) : isConflict(r) || !fromAi.some(a => a.status !== "Confirmed" && overlaps(a, r))));
  return [...out, ...rest].sort((a, b) => (a.start ?? 1e9) - (b.start ?? 1e9));
}

/**
 * Re-applies the user's own decisions, and answers the AI already found, on top of a fresh analysis.
 * A newer client reply about the same key decision wins over both.
 */
export function carryOver(prev: Requirement[], next: Requirement[], removed: string[] = [], keepAi = true): Requirement[] {
  const newer = (r: Requirement) => r.source === "client_clarification";
  let out = next.filter(r => newer(r) || !removed.includes(signature(r)));
  const prevReply = new Set(prev.filter(newer).map(signature));
  const answered = (p: Requirement) => !!p.weightKey && out.some(r => r.weightKey === p.weightKey && r.status === "Confirmed" && newer(r) && !prevReply.has(signature(r)));
  for (const q of prev) {
    const p = accepted(q);
    if (p.manual !== undefined) {
      if (answered(p)) continue;
      const i = out.findIndex(r => signature(r) === p.manual);
      if (i >= 0) out[i] = { ...p, id: out[i].id };
      else out.push(p);
      // An answered decision is no longer missing or conflicting.
      if (p.status === "Confirmed" && p.weightKey) out = out.filter(r => r === p || r.manual !== undefined || r.weightKey !== p.weightKey || r.status === "Confirmed");
    } else if (keepAi && p.ai && p.status === "Confirmed") {
      if (p.weightKey ? out.some(r => r.weightKey === p.weightKey && r.status === "Confirmed") : out.some(r => overlaps(r, p))) continue;
      out = out.filter(r => !p.weightKey || r.weightKey !== p.weightKey);
      out.push(p);
    }
  }
  const seen = new Set<string>();
  return out.map((r, i) => { const id = seen.has(r.id) ? `${r.id}-${i}` : r.id; seen.add(id); return id === r.id ? r : { ...r, id }; });
}

/** Extra work accepted before 0.7 was saved without the "decided by the user" mark. Its id still shows it. */
const accepted = (r: Requirement): Requirement => (r.manual === undefined && (/^[XU]/.test(r.id) || r.source === "user_added") ? { ...r, manual: signature(r) } : r);

export interface Correction { kind: "clear" | "resolved" | "add"; before?: Requirement; after?: Requirement }
/**
 * What an older saved analysis gets wrong or leaves out, compared with today's rules. It only suggests:
 * nothing the user decided, removed or already has as clear is ever part of it.
 */
export function corrections(saved: Requirement[], rules: Requirement[], removed: string[] = []): Correction[] {
  const out: Correction[] = [];
  const confirmed = (k?: string) => rules.find(r => k && r.weightKey === k && r.status === "Confirmed");
  for (const s of saved.map(accepted)) {
    if (s.manual !== undefined || s.status !== "Unclear" || !s.evidence) continue;
    const goal = s.category === "objective" ? rules.find(r => r.category === "objective" && r.status === "Confirmed" && s.evidence!.toLowerCase().includes((r.evidence ?? "").toLowerCase())) : undefined;
    if (goal) { out.push({ kind: "clear", before: s, after: { ...s, status: "Confirmed", why: goal.why } }); continue; }
    const r = s.weightKey === "design" ? undefined : confirmed(s.weightKey);
    if (!r) continue;
    out.push(saved.some(x => x !== s && x.weightKey === s.weightKey && x.status === "Confirmed") ? { kind: "resolved", before: s } : { kind: "clear", before: s, after: { ...r, id: s.id } });
  }
  const have = new Set(saved.map(r => r.weightKey).filter(Boolean));
  const ids = new Set(saved.map(r => r.id));
  for (const r of rules) {
    if (!r.weightKey || have.has(r.weightKey) || removed.includes(signature(r))) continue;
    // Already listed in other words ("Clean and friendly style" covers "clean").
    if (r.status === "Unclear" && saved.some(x => x.status === "Unclear" && x.category !== "objective" && overlaps(x, r))) continue;
    out.push({ kind: "add", after: ids.has(r.id) ? { ...r, id: "N-" + r.weightKey + "-" + r.id } : r });
  }
  return out;
}
export function applyCorrections(saved: Requirement[], cs: Correction[]): Requirement[] {
  const by = new Map(cs.filter(c => c.before).map(c => [c.before!.id, c]));
  return [...saved.flatMap(r => { const c = by.get(r.id); return !c ? [r] : c.after ? [c.after] : []; }), ...cs.filter(c => c.kind === "add").map(c => c.after!)];
}

export interface StatusChange { label: string; from: Status; to: Status; before?: string }
const RANK: Record<Status, number> = { Missing: 0, Confirmed: 1, Unclear: 2 };
/** One entry per decision. An unresolved conflict outranks a value, so a decision never counts as both. */
function byDecision(reqs: Requirement[]) {
  const m = new Map<string, Requirement>();
  for (const r of reqs) {
    const k = r.weightKey && r.weightKey !== "design" ? "k:" + r.weightKey : "t:" + r.text.toLowerCase();
    const p = m.get(k);
    if (!p || RANK[r.status] > RANK[p.status]) m.set(k, r);
  }
  return m;
}
/** What a reply changed, always worked out from the current state so it cannot disagree with it. */
export function diffReqs(before: Requirement[], after: Requirement[]): StatusChange[] {
  const a = byDecision(before), out: StatusChange[] = [];
  for (const [k, r] of byDecision(after)) {
    const p = a.get(k), from: Status = p?.status ?? "Missing";
    if (from !== r.status) out.push({ label: fullText(r), from, to: r.status });
    else if (p && r.status === "Confirmed" && !sameValue(p, r) && k.startsWith("k:")) out.push({ label: fullText(r), from, to: r.status, before: fullText(p) });
  }
  return out;
}
