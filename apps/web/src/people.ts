import { FEATURES, stancesOf, type Stance } from "./stance";
import type { Requirement } from "./types";

/** Two people on the client's side want different things. The newest message does not win by itself: somebody has to decide. */
export interface Clash { label: string; a: Side; b: Side }
interface Side { who: string; at: number; len: number; words: string; stance: Stance }
const same = (a: Stance, b: Stance) => a === b || (a === "only" && b === "later") || (a === "later" && b === "only");

const ROLE = /^[ \t]*((?:the |our |my )?(?:shop |store |business |project |marketing |office )?(?:owner|manager|accountant|designer|boss|partner|co-?founder|founder|director|ceo|cto|cfo|wife|husband|brother|sister|father|mother|son|daughter))[ \t]*:[ \t]*(?=\S)/gim;
/** "Owner: no payments. Manager: add Razorpay." typed or pasted without times: who wrote which line. Nothing when fewer than two people are named. */
export function labelled(text: string): ((i: number) => string | undefined) | undefined {
  const at = [...text.matchAll(ROLE)].map(m => ({ i: m.index!, who: m[1].trim().replace(/^(?:the|our|my) /i, "") }));
  if (new Set(at.map(x => x.who.toLowerCase())).size < 2) return;
  return i => { const last = at.filter(x => x.i <= i).pop(); return last && !text.slice(last.i, i).includes("\n\n") ? last.who : undefined; };
}
/** `who` gives the sender of a place in the text, or nothing for replies added later. Those are the client's final answers. */
export function clashes(text: string, who: (i: number) => string | undefined): Clash[] {
  const out: Clash[] = [], paras: { start: number; text: string; who?: string }[] = [];
  let at = 0; for (const p of text.split("\n\n")) { let from = 0; for (const c of [...[...p.matchAll(ROLE)].map(m => m.index!).filter(i => i > 0), p.length]) { paras.push({ start: at + from, text: p.slice(from, c), who: who(at + from) }); from = c; } at += p.length + 2; }
  if (new Set(paras.map(p => p.who).filter(Boolean)).size < 2) return [];
  for (const [re, label] of FEATURES) {
    const last = new Map<string, Side>();
    for (const p of paras) for (const s of stancesOf(p.text, re)) {
      if (/\?\s*$/.test(p.text.slice(s.from, s.to + 1))) continue; // a question is not a wish
      if (!p.who) { last.clear(); continue; } // answered afterwards
      last.set(p.who, { who: p.who, at: p.start + s.from, len: s.to - s.from, words: p.text.slice(s.from, s.to).trim(), stance: s.stance });
    }
    const sides = [...last.values()].sort((x, y) => x.at - y.at), b = sides[sides.length - 1], a = b && sides.find(x => !same(x.stance, b.stance));
    if (a) out.push({ label, a, b });
  }
  return out;
}
export const CLASH = /^Conflicting wishes: /;
export const clashText = (c: Clash) => `Conflicting wishes: ${c.label.toLowerCase()}`;
export const clashWhy = (c: Clash) => `${c.a.who} wrote “${c.a.words.slice(0, 120)}”, and ${c.b.who} wrote “${c.b.words.slice(0, 120)}”. Ask who decides. The later message does not settle it.`;
/** The person the freelancer marked as having the final word. Nobody is guessed from a name or a job title. */
export const FINAL = "final";
export const bossOf = (people: { name: string; role: string }[]) => people.find(p => p.role === FINAL)?.name;
export const isClash = (r: Requirement) => CLASH.test(r.text);
