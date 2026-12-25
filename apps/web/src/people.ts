import { FEATURES, stancesOf, type Stance } from "./stance";
import type { Requirement } from "./types";

/** Two people on the client's side want different things. The newest message does not win by itself: somebody has to decide. */
export interface Clash { label: string; a: Side; b: Side }
interface Side { who: string; at: number; len: number; words: string; stance: Stance }
const same = (a: Stance, b: Stance) => a === b || (a === "only" && b === "later") || (a === "later" && b === "only");

/** `who` gives the sender of a place in the text, or nothing for replies added later. Those are the client's final answers. */
export function clashes(text: string, who: (i: number) => string | undefined): Clash[] {
  const out: Clash[] = [], paras: { start: number; text: string; who?: string }[] = [];
  let at = 0; for (const p of text.split("\n\n")) { paras.push({ start: at, text: p, who: who(at) }); at += p.length + 2; }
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
