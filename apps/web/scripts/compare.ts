/**
 * Compares the four ways of reading a chat, from answers that were already saved. It asks the AI nothing and changes no label.
 * Points are counted by score2.ts, exactly as in the other reports. This file only adds the pairs, the coverage and the times.
 */
import type { Verdict } from "../src/api";
import type { Requirement } from "../src/types";
import { add, aiOnly, forMeaning, full, read, rulesFor, score, slotOf, stateOf, together, wrongValue, zero, type Counts } from "./score2";
import type { AiRun, Case } from "./chat80";

interface Call { service: string; model: string; status: number; ms: number; in?: number; out?: number; modelMs?: number; queueMs?: number; version?: string }
interface Fail { step: string; error: string; calls: Call[]; ms: number; at: string }
export interface Saved extends AiRun { checkMs: number; readCalls: Call[]; meaningCalls?: Call[]; meaningMs?: number; meaningBy?: string; points?: { id: string }[]; failures?: Fail[] }
export type Store = Record<string, Saved>;

const list = (x: string | string[]) => (Array.isArray(x) ? x : [x]), sort = (w: string) => (["no", "later", "?", "!"].includes(w) ? w : "yes");
/** What the labels say about one confirmed point, by the same rules as the scorer. */
export function judge(c: Case, r: Requirement): "right" | "wrong" | "no label" {
  const s = slotOf(r), st = stateOf(r), want = c.want ?? {}; if (!s || st === "?" || st === "!") return "no label";
  const exp = want[s] === undefined ? undefined : list(want[s]);
  if (st !== "yes") return exp?.some(w => sort(w) === st) ? "right" : "no label"; // the scorer counts only wishes as wrong confirmations
  if (exp?.some(w => sort(w) === "yes" && wrongValue(s, w, r.text) === "")) return "right";
  if (!exp && ((s === "pay" && list(want.gateway ?? "?").some(w => sort(w) === "yes")) || (s === "gateway" && want.pay === "yes"))) return "no label";
  return "wrong";
}
const label = (c: Case, r: Requirement) => { const s = slotOf(r); return !s ? "this kind of point has no label" : c.want?.[s] === undefined ? `${s}: not asked for by any label` : `${s}: ${list(c.want[s]).join(" or ")}`; };
export const LANG: Record<string, string> = { en: "English", "hi-Latn": "Hindi in English letters", "te-Latn": "Telugu in English letters", hi: "Hindi script", te: "Telugu script" };
export const MODES = ["Rules", "AI only", "Combined", "Full BriefReady"] as const;

const mid = (xs: number[], p = 0.5) => { const s = [...xs].sort((a, b) => a - b); if (!s.length) return null; if (p === 0.5 && s.length % 2 === 0) return (s[s.length / 2 - 1] + s[s.length / 2]) / 2; return s[Math.min(s.length - 1, Math.ceil(p * s.length) - 1)]; };
export const spread = (xs: number[]) => ({ n: xs.length, median: mid(xs), p95: xs.length >= 20 ? mid(xs, 0.95) : null, most: xs.length ? Math.max(...xs) : null });
const timed = (f: () => unknown) => { const xs: number[] = []; for (let i = 0; i < 7; i++) { const t = performance.now(); f(); xs.push(performance.now() - t); } return mid(xs.slice(2))!; };
const groups = (names: string[]) => [...names.reduce((m, n) => m.set(n, (m.get(n) ?? 0) + 1), new Map<string, number>())].sort((a, b) => b[1] - a[1]);

export function compare(cases: Case[], ai: Store) {
  const chats = cases.filter(c => c.chat), done = chats.filter(c => ai[c.id]?.raw && ai[c.id]?.meaning), text = (c: Case) => read(c).ct.text;
  const get: ((c: Case) => Requirement[])[] = [c => rulesFor(c).a.reqs, c => aiOnly(ai[c.id], text(c)), c => together(c, ai[c.id]), c => full(c, ai[c.id])];
  const count = (cs: Case[], m: number): Counts => cs.map(c => score(c, get[m](c), text(c))).reduce(add, zero());
  // One decision on its own: how many labelled values were read right, and how many confirmed ones were wrong.
  const part = (slot: string, m: number) => { let of = 0, right = 0, wrong = 0; for (const c of done) { const rs = get[m](c).filter(r => r.status === "Confirmed" && slotOf(r) === slot && stateOf(r) === "yes"); if (c.want?.[slot] !== undefined && sort(list(c.want[slot])[0]) === "yes") { of++; if (rs.some(r => judge(c, r) === "right")) right++; } wrong += rs.filter(r => judge(c, r) === "wrong").length; } return { of, right, wrong }; };

  const pairs = done.flatMap(c => { const before = get[2](c), after = get[3](c), by = new Map((ai[c.id].meaning ?? []).map((v: Verdict) => [v.id, v])); return before.flatMap((r, i) => { if (r.status !== "Confirmed" || after[i].status === "Confirmed") return []; const v = judge(c, r); return [{ id: c.id, lang: LANG[c.lang] ?? c.lang, message: c.chat!.join(" / "), claim: r.text, quote: r.evidence, before: "Clear", after: "Ask the client", reason: by.get(r.id)?.reason ?? "", says: by.get(r.id)?.says, label: label(c, r), judged: v, effect: v === "wrong" ? "beneficial" : v === "right" ? "harmful" : "not known, no label" }]; }); });
  const kept = done.flatMap(c => { const before = get[2](c), after = get[3](c); return before.filter((r, i) => r.status === "Confirmed" && after[i].status === "Confirmed").map(r => judge(c, r)); });

  // EvidenceGuard: the same answers of the AI, before and after its quotes were checked. No rules involved.
  const guard = done.flatMap(c => { const t = text(c), a = aiOnly(ai[c.id], t), b = aiOnly({ ...ai[c.id], raw: ai[c.id].checked }, t); return a.flatMap((r, i) => (r.status === "Confirmed" && b[i].status !== "Confirmed" ? [{ id: c.id, claim: r.text, quote: r.evidence ?? null, why: ((ai[c.id].checked[i] as unknown as { notes?: string[] }).notes ?? []).join(" "), judged: judge(c, r), label: label(c, r) }] : [])); });
  const checkedOnly = done.map(c => score(c, aiOnly({ ...ai[c.id], raw: ai[c.id].checked }, text(c)), text(c))).reduce(add, zero());

  // A check of the scorer itself: the AI names a decision for each point ("key"). Here the name is left out and only its words are read.
  const noKey = done.map(c => score(c, aiOnly({ ...ai[c.id], raw: ai[c.id].raw.map(i => ({ ...i, key: null })) }, text(c)), text(c))).reduce(add, zero());

  const modes = MODES.map((name, m) => { const t = count(done, m); return { name, eligible: chats.length, completed: m ? done.length : chats.length, same: done.length, counts: { ...t, miss: undefined, unjudged: undefined }, unsupported: t.claims - t.words, labelled: t.claims - t.outside - t.implied, unlabelled: groups(t.unjudged.map(u => u.split(":")[0].slice(0, 60))), budget: part("budget", m), deadline: part("deadline", m),
    langs: Object.fromEntries(Object.keys(LANG).map(l => { const cs = done.filter(c => c.lang === l), x = count(cs, m); return [LANG[l], { chats: cs.length, tp: x.tp, fp: x.fp, fn: x.fn, traps: x.traps, trapFell: x.trapFell }]; })), miss: done.flatMap(c => score(c, get[m](c), text(c)).miss.map(w => `${c.id}: ${w}`)) }; });

  const calls = chats.flatMap(c => { const s = ai[c.id]; return s ? [...(s.readCalls ?? []).map(x => ({ step: "read", ...x })), ...(s.meaningCalls ?? []).map(x => ({ step: "meaning", ...x })), ...(s.failures ?? []).flatMap(f => f.calls.map(x => ({ ...x, step: f.step })))] : []; });
  const failures = chats.flatMap(c => (ai[c.id]?.failures ?? []).map(f => ({ id: c.id, step: f.step, error: f.error, at: f.at }))), ok = (cs?: Call[]) => cs?.find(x => x.status === 200), wall = (cs: Call[] | undefined, ms?: number) => Math.max(0, (ms ?? 0) - (cs ?? []).reduce((n, x) => n + x.ms, 0));
  const local = done.map(c => { const { a, ct } = rulesFor(c); void ct; void a; return { rules: timed(() => rulesFor(c)), merge: timed(() => together(c, ai[c.id])) - timed(() => rulesFor(c)), points: timed(() => forMeaning(c, ai[c.id])) }; });
  const asked = done.reduce((n, c) => n + (ai[c.id].points?.length ?? 0), 0), answered = done.reduce((n, c) => n + (ai[c.id].meaning?.length ?? 0), 0), need = done.filter(c => ai[c.id].points?.length);
  return { eligible: chats.length, completed: done.length, changeCases: cases.length - chats.length, left: chats.filter(c => !done.includes(c)).map(c => c.id), modes, pairs, kept: { right: kept.filter(x => x === "right").length, wrong: kept.filter(x => x === "wrong").length, noLabel: kept.filter(x => x === "no label").length }, guard, checkedOnly: { ...checkedOnly, miss: undefined, unjudged: undefined }, noKey: { ...noKey, miss: undefined, unjudged: undefined },
    run: { requests: calls.length, byStep: groups(calls.map(x => x.step)), byModel: groups(calls.map(x => `${x.service === "googleapis" ? "gemini" : x.service} ${x.model}${x.version ? ` (answered as ${x.version})` : ""}`)), status: groups(calls.map(x => (x.status ? String(x.status) : "no answer"))), tokensIn: calls.reduce((n, x) => n + (x.in ?? 0), 0), tokensOut: calls.reduce((n, x) => n + (x.out ?? 0), 0), failures, readBy: groups(done.map(c => ai[c.id].by)), checkedBy: groups(done.map(c => ai[c.id].meaningBy ?? "no point to check")), repeated: done.filter(c => (ai[c.id].readCalls?.length ?? 0) > 1 || (ai[c.id].meaningCalls?.length ?? 0) > 1).length, pointsAsked: asked, pointsAnswered: answered, chatsChecked: need.length },
    times: { rules: spread(local.map(x => x.rules)), merge: spread(local.map(x => Math.max(0, x.merge))), evidence: spread(done.map(c => ai[c.id].checkMs)), reading: spread(done.map(c => ok(ai[c.id].readCalls)!.ms)), meaning: spread(need.map(c => ok(ai[c.id].meaningCalls)!.ms)), meaningModel: spread(need.flatMap(c => ok(ai[c.id].meaningCalls)!.modelMs ?? [])), meaningQueue: spread(need.flatMap(c => ok(ai[c.id].meaningCalls)!.queueMs ?? [])),
      waited: spread(done.map(c => wall(ai[c.id].readCalls, ai[c.id].ms) + wall(ai[c.id].meaningCalls, ai[c.id].meaningMs))), combined: spread(done.map((c, i) => ai[c.id].ms + local[i].rules + Math.max(0, local[i].merge))), full: spread(done.map((c, i) => ai[c.id].ms + (ai[c.id].meaningMs ?? 0) + local[i].rules + Math.max(0, local[i].merge))) } };
}
export type Result = ReturnType<typeof compare>;
