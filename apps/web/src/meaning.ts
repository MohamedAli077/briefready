import type { Verdict } from "./api";
import { linkAnswers } from "./asks/reply";
import type { Requirement } from "./types";

/** One claim about one quote. The same pair always means the same thing, so it is checked only once. */
export const claimKey = (r: Requirement) => `${r.start}|${r.evidence}|${r.text}`;
/** The clear points worth a second look. What the user decided, and what the client answered through a link, needs none. */
export function toCheck(reqs: Requirement[], text: string, done: { has: (k: string) => boolean }): Requirement[] {
  const { blocks } = linkAnswers(text);
  return reqs.filter(r => r.status === "Confirmed" && r.manual === undefined && r.category !== "objective" && !!r.evidence && r.start !== undefined && text.slice(r.start, r.end) === r.evidence
    && !blocks.some(b => r.start! >= b.start && r.start! < b.end) && !done.has(claimKey(r))).slice(0, 60);
}
/** Words that only talk about the wording of a point. */
const NEUTRAL = new Set("the a an it its it's this that which and or but client clients client's customer they said says say saying stated states state mention mentions mentioned mentioning specify specifies specified specifying explicit explicitly word words wording quote point claims claim adds add added adding only just does did doesn't didn't do not without is was be will must to for of in as exactly exact information request requests requested asked for online website site web".split(" "));
/** Other names for the same thing, for a quote in another script. */
const ALIKE = [["booking", "table", "appointment", "reservation", "reservations"], ["payments", "payment", "pay"], ["accounts", "account", "login", "user"], ["gallery", "photo"], ["form", "contact"]];
const wordsOf = (s: string): string[] => s.toLowerCase().replace(/’/g, "'").match(/[\p{L}\p{M}\p{N}']+/gu) ?? [];
/** True only when every word of the reason is known: from the point, from the quote, or a word about wording. One word nobody expected, in any language, and the client is asked. */
const known = (r: Requirement, reason: string, more: string[] = []) => { const ok = new Set([...wordsOf(r.text), ...wordsOf(r.evidence ?? ""), ...more]), said = wordsOf(reason).map(w => w.replace(/^'+|'+$/g, "")).filter(Boolean); return said.length > 0 && said.every(w => NEUTRAL.has(w) || ok.has(w)); };
/** "Before 1 April" is a last day. That it is not exactly 1 April is no reason to ask again. Any other doubt about the date still counts. */
const lastDay = (r: Requirement, v: Verdict) => v.says === "partly" && r.weightKey === "deadline" && /^Delivery date: /.test(r.text) && (/^\s*(?:by|before)\b/i.test(r.evidence ?? "") || (!r.ai && /\bsaid\s+["“(]*(?:before|by)\b|\bse pehle\b|\(before\)/i.test(v.reason)))
  && (r.evidence ?? "").toLowerCase().includes(r.text.replace(/^Delivery date: /, "").toLowerCase()) && /\bexact\w*|\bbefore\b|\bon that (?:day|date)\b|\bno later\b/i.test(v.reason) && known(r, v.reason, "date day before by on se pehle no later than deadline exactly".split(" "))
  && !/draft|design|photo|content|send|show|meeting|payment|advance|step|not (?:the|a) (?:final|delivery|deadline)/i.test(v.reason);
/** "Budget: 6 lakh" names its own decision, so it cannot stay when the money is for something else. */
const names = (r: Requirement) => /^[\p{L}][\p{L} ]{2,24}: /u.test(r.text) || !r.ai;
/** A point the rules found stands on a fixed pattern. "Partly" about its wording ("adds: online") is no reason to ask again. It is only ignored when every word of the reason is known to be about the wording. A clear no, the wrong decision, any doubt about money or the day, and a doubt about a missing yes, a condition or a number still are. */
const SERIOUS = /permission|approv|consent|agree|condition|depend|only (?:if|after|once|when)|\b(?:if|until|unless|once|after|later|pending|still|yet|wait\w*|maybe|may|might|unsure|not sure|uncertain|tentative|undecided|question|asks?|asking|refus\w*|reject\w*|declin\w*|negat\w*|opposite|contradict\w*|does(?:n['’]t| not) want|not want\w*|remove\w*|exclud\w*|quantit\w*|number|count|how many|amount|scope|different|other|someone|somebody|another|example|existing|already)\b/i;
const wording = (r: Requirement, v: Verdict) => !r.ai && r.weightKey !== "budget" && r.weightKey !== "deadline" && v.says === "partly" && v.fits !== false && !SERIOUS.test(v.reason ?? "") && !/\b(?:not|n['’]t|never|without)\s+(?:\w+\s+)?(?:ask|request|want|need)/i.test(v.reason ?? "")
  && known(r, v.reason ?? "", ALIKE.find(x => x.some(w => wordsOf(r.text).includes(w))));
/** Moves points that failed the check from clear to "ask the client". It never makes anything clear.
 *  A true fact under the wrong decision ("5,000 a month for ads" as the budget) stays a fact, and the decision is open again. */
export const afterCheck = (reqs: Requirement[], seen: { get: (k: string) => Verdict | undefined }): Requirement[] => reqs.map(r => {
  const v = r.status === "Confirmed" && r.manual === undefined ? seen.get(claimKey(r)) : undefined;
  if (v?.says === "yes" && v.fits === false && r.weightKey && !names(r)) return { ...r, weightKey: undefined };
  return v && (v.says !== "yes" || (v.fits === false && !!r.weightKey)) && !lastDay(r, v) && !wording(r, v) ? { ...r, status: "Unclear" as const, doubt: true, why: v.reason || "The quote may not mean this. Ask the client." } : r;
});
