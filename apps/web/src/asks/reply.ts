import { FRAMEWORK } from "../data";
import { english, known, spelled, western } from "../lang";
import { askFor } from "../questions";
import { dayKey } from "../settle";
import { standing } from "../standing";
import { sumOf } from "../sums";
import type { Question, Requirement } from "../types";
import { ANSWERS, FOLLOW_UPS, type Kind } from "./options";

/** One question as the client's page gets it. */
export interface Asked { id: string; key?: string; kind: Kind; text: string; options?: string[] }
export interface Given { id: string; picks: string[]; text: string; unsure: boolean }

export const OPENING = "Answers through the link from ";
const UNSURE = "Not sure yet";
const POINT = "▸ ";
const OTHER = "Question";
const DEFS = Object.values(FRAMEWORK).flat();
const labelOf = (key?: string) => DEFS.find(d => d.key === key)?.label ?? OTHER;
/** Several project types share a decision ("Revision rounds"), and it always means the same one. */
const keyOf = (label: string) => DEFS.find(d => d.label === label)?.key;

const YESNO = /^You wrote “[^]+”\. Should I plan for this: ([^]+)\?$/;
const ACCOUNTS = /^You said no customer accounts, but /;
/** Turns the chosen questions into what the client's page needs. */
export function askedFrom(qs: Question[], textOf: (q: Question) => string, reqs: Requirement[]): Asked[] {
  return qs.map(q => {
    const text = textOf(q).replace(/\s+/g, " ").trim().slice(0, 500);
    const r = reqs.find(x => x.id === q.reqId || q.id === "X-" + x.id);
    if (YESNO.test(text)) return { id: q.id, key: r?.weightKey, kind: "choice" as Kind, text, options: ["Yes", "No"] };
    if (ACCOUNTS.test(text)) return { id: q.id, key: "accounts", kind: "choice" as Kind, text, options: ["Yes", "No"] };
    const two = text.match(/^(?:Which amount should I plan for: |You gave two dates: )(.+?)[?.]/)?.[1].split(/\s+(?:or|and)\s+/) ?? [];
    const key = /^You gave two dates|^You mentioned “/.test(text) ? "deadline" : q.id.startsWith("Q-") ? q.id.slice(2) : /pages should it have/.test(text) ? "pages" : r?.weightKey;
    if (two.length > 1) return { id: q.id, key, kind: "choice" as Kind, text, options: two.slice(0, 6) };
    // A question about one vague word is answered in words, not with the choices for the whole decision.
    if (/^When you say “/.test(text)) return { id: q.id, key: key === "budget" ? "budget" : undefined, kind: key === "budget" ? "money" as Kind : "text" as Kind, text };
    // The choices were for the first question. What is left is answered in words.
    const a = key && !FOLLOW_UPS.has(text) ? ANSWERS[key] : undefined;
    return { id: q.id, key: q.id.startsWith("O-") ? undefined : key, kind: a?.kind ?? "text", text, ...(a?.options.length ? { options: a.options } : {}) };
  }).filter(q => q.text.length > 2);
}
/** Lines the page cannot translate by itself. */
export const ownLines = (asked: Asked[]) => asked.map(q => q.text).filter(t => known(t, "hi") === undefined || known(t, "te") === undefined);

/** Client text goes into the shared text, so it must not be able to look like one of our own markers. */
const plain = (s: string) => s.replace(/—\s*Client reply\s*—/g, " ").replace(/▸/g, " ").replace(/\s+/g, " ").trim();

/** The client's answers as a normal reply: every question with the client's own words under it. */
export function replyFrom(name: string, asked: Asked[], given: Given[]): string {
  const rows = asked.flatMap(q => {
    const g = given.find(x => x.id === q.id); if (!g) return [];
    const picks = g.picks.map(plain).filter(Boolean).join(", "), text = plain(g.text);
    const answer = [picks, text].filter(Boolean).join(". ") || (g.unsure ? UNSURE : "");
    return answer ? [`${POINT}${labelOf(q.key)}: ${plain(q.text)}\n${answer}`] : [];
  });
  return rows.length ? `${OPENING}${plain(name)}\n\n${rows.join("\n\n")}` : "";
}

export interface LinkAnswer { key?: string; question: string; answer: string; start: number; end: number; unsure: boolean; from: string }
/** Reads the link answers back out of the text, with the exact place of each one. */
export function linkAnswers(text: string): { answers: LinkAnswer[]; blocks: { start: number; end: number }[] } {
  const answers: LinkAnswer[] = [], blocks: { start: number; end: number }[] = [];
  const re = /(^|— Client reply —\n\n)Answers through the link from ([^\n]*)\n\n(?=▸ )/g;
  for (const m of text.matchAll(re)) {
    const start = m.index! + m[1].length, next = text.indexOf("\n\n— Client reply —", start), end = next < 0 ? text.length : next;
    blocks.push({ start, end });
    for (const a of text.slice(start, end).matchAll(/▸ ([^:\n]+): ([^\n]*)\n([^\n]+)/g)) {
      const s = start + a.index! + a[0].length - a[3].length;
      answers.push({ key: keyOf(a[1]), question: a[2], answer: a[3], start: s, end: s + a[3].length, unsure: a[3] === UNSURE, from: m[2] });
    }
  }
  return { answers, blocks };
}
/** The same text with the link answers blanked out. Positions do not move, so the rules can read the rest as usual. */
export const withoutLinks = (text: string, blocks: { start: number; end: number }[]) => blocks.reduce((t, b) => t.slice(0, b.start) + " ".repeat(b.end - b.start) + t.slice(b.end), text);

/** The answer in English where the client tapped a ready choice. */
export function inEnglish(answer: string): { text: string; tapped: boolean } {
  const whole = english(answer); if (whole) return { text: whole, tapped: true };
  const parts = answer.split(", ").map(english);
  return parts.length > 1 && parts.every(Boolean) ? { text: parts.join(", "), tapped: true } : { text: answer, tapped: false };
}
const MONTH_IN = "जनवरी|फ़रवरी|मार्च|अप्रैल|मई|जून|जुलाई|अगस्त|सितंबर|अक्टूबर|नवंबर|दिसंबर|జనవరి|ఫిబ్రవరి|మార్చి|ఏప్రిల్|మే|జూన్|జూలై|ఆగస్టు|సెప్టెంబర్|అక్టోబర్|నవంబర్|డిసెంబర్".split("|");
const MONTH_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
/** "20 जनवरी 2027" from the page's own date picker, in English. */
export const dateInEnglish = (s: string) => { const m = western(s).match(/^(\d{1,2}) (\S+) (\d{4})$/), i = m ? MONTH_IN.indexOf(m[2]) : -1; return i < 0 ? s : `${m![1]} ${MONTH_EN[i % 12]} ${m![3]}`; };

/**
 * The AI reads the link answers too, but the answers are already settled word for word. So from inside them it may
 * only add an extra wish ("and also a blog"), and it cannot bring back a point the client has just cleared up.
 */
export function aiBeside(found: Requirement[], text: string): Requirement[] {
  const { answers, blocks } = linkAnswers(text), stands = standing(spelled(western(withoutLinks(text, blocks))));
  const inBlock = (r: Requirement) => blocks.some(b => r.start !== undefined && r.start < b.end && r.end! > b.start);
  const ai = found.flatMap(r => {
    if (r.status === "Missing" || r.category === "objective" || inBlock(r)) return [r];
    const day = dayKey(r.text), sum = sumOf(r.text), at = day && stands("day", day) || sum && stands("sum", String(sum));
    return at === "out" ? [] : at === "open" && r.status === "Confirmed" ? [{ ...r, status: "Unclear" as const, why: "The client did not say this for certain. Ask before you count on it." }] : [r];
  });
  if (!blocks.length) return ai;
  const inside = (r: Requirement, b: { start: number; end: number }) => r.start !== undefined && r.start < b.end && r.end! > b.start;
  return ai.filter(r => {
    if (r.status !== "Confirmed" && answers.some(a => a.question === askFor(r) || (!!r.evidence && a.question.includes(`“${r.evidence.trim()}”`)) || (!!r.weightKey && r.weightKey === a.key))) return false;
    if (!blocks.some(b => inside(r, b))) return true;
    const a = answers.find(x => inside(r, x));
    return !!a && r.status === "Confirmed" && r.category === "feature" && !r.weightKey && r.end! - r.start! < a.answer.length * 0.9 && !inEnglish(a.answer).tapped;
  });
}
