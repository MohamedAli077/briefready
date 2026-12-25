import type { Requirement } from "./types";

/** Does the client want this now, later, only under a condition, or not at all? Read from the words around each mention. */
export type Stance = "now" | "later" | "only" | "not";
export const LATER_WORDS = /\b(?:later|later on|in (?:the )?future|future mein|eventually|some ?day|next (?:phase|version|year|stage)|(?:phase|version|stage) (?:2|two)|second (?:phase|version)|after (?:the )?(?:launch|first \w+ (?:weeks?|months?)|\w+ months?|\w+ weeks?)|baad (?:mein|me|main)|aage chal\w*|tar[uv]*[vw]?ata|tarwata|taruvatha|tarvatha|not now|abhi nahi|abhi nahin|ippudu (?:vaddu|kadu))\b|बाद में|भविष्य में|अभी नहीं|తర్వాత|తరువాత|ఇప్పుడు వద్దు|భవిష్యత్తులో/i;
const ONLY = /\b(?:only if|if (?:the |our |my |we |it |everything |business |site |website |this |that )?[^.?!\n]{0,40}?(?:budget (?:allows|permits)|allows?|permits?|succeeds?|works? (?:out|well)|goes? well|grows?|possible|is left|have (?:budget|money))|(?:provided|as long as)\b|(?:budget|paise|paisa|time) (?:mein|me|bacha|allow|permit)\w* (?:to|toh|ho to|hua to)|budget (?:lo|la) (?:ayithe|aithe|ayte)|agar budget)\b|अगर बजट|बजट में हो तो|బడ్జెట్‌?లో అయితే|బడ్జెట్ ఉంటే/i;
const NOT = /\b(?:no|without|don'?t (?:need|want)|do not (?:need|want))\s+(?:(?:an?|any|online|user)\s+)?(?:[\w-]+(?:\s+(?:or|nor|and)\s+(?:an?\s+)?|,\s*))+$|\bno\s+(?:(?:online|user|customer|any|need of)\s+)?$|\b(?:don'?t|do not|does ?n'?t|no longer|never|without|no need(?: for| of)?|not|skip|remove|drop|cancel|leave out)\s+(?:\w+\s+){0,3}$/i;
const NOT_AFTER = /^\s*(?:(?:ki|ka|ke|ko|kuda|wagera|wagerah|wagairah|vagera|vagaira|etc|also|page|feature|option|system|abhi|ab|now|for now|right now|ippudu|asalu)\s+){0,3}(?:(?:koi\s+)?(?:zarurat|zaroorat|jarurat|jaroorat)\s+)?(?:nahi|nahin|nai|mat|rehne do|rehne dijiye|rahne do|chhod do|chod do|vaddu|voddu|vadu|akkarl?edu|akkar(?:a|)\s?ledu|avasaram\s?ledu|not (?:needed|required|necessary)|is not (?:needed|required)|नहीं|मत|వద్దు|అక్కర్లేదు|అవసరం లేదు)(?![a-z])/iu;
/** "We talked about login, but we don't need it anymore." */
const IT_NOT = /\b(?:don'?t|do not|no longer) (?:need|want|require) (?:it|that|this|them)\b|\bnot (?:needed|required|necessary) (?:any ?more|now)\b|\b(?:cancel|drop|remove|skip|leave) (?:it|that|this)\b|\bab (?:nahi|nahin) chahiye\b|\b(?:ippudu|inka) (?:vaddu|akkarledu)\b/i;
const V1 = /\b(?:not|don'?t|do not|no)\b[^.?!\n]{0,50}\b(?:in|for) (?:version|phase|stage) (?:one|1)\b/i;
export const FEATURES: [RegExp, string][] = [
  [/online (?:table )?(?:booking|reservations?)|table (?:booking|reservations?)|\bbooking\b/i, "Online booking"], [/online payments?|pay online|payment gateway|razorpay|\bpayments?\b|पेमेंट|పేమెంట్/i, "Online payments"], [/contact form/i, "Contact form"],
  [/\blog ?in\b|\bsign[- ]?up\b|(?<!\b(?:razorpay|stripe|paytm|paypal|google|gmail|instagram|facebook|bank|developer|play store|hosting|business)\s)\b(?:user |customer )?accounts?\b|लॉगिन|లాగిన్/i, "User accounts"], [/admin (?:panel|dashboard)/i, "Admin dashboard"], [/\bblog\b(?!\s+(?:posts?|articles?))|ब्लॉग|బ్లాగ్/i, "Blog"],
];
const STOP = /[.?!।\n]/;
const sentenceAt = (text: string, i: number) => { let a = i, b = i; while (a > 0 && !STOP.test(text[a - 1])) a--; while (b < text.length && !STOP.test(text[b])) b++; return [a, b] as const; };
/** The sentence right after this one, unless a new message starts there. */
function nextOf(text: string, end: number): [number, number] | undefined {
  const gap = text.slice(end).match(/^[.?!।]*[ \t]*\n?[ \t]*/)?.[0].length ?? 0, at = end + gap;
  if (at >= text.length || /\n\s*\n/.test(text.slice(end, at + 1)) || text[at] === "\n") return;
  const [, b] = sentenceAt(text, at); return b > at ? [at, b] : undefined;
}
interface Seen { stance: Stance; index: number; len: number }
function stanceOf(text: string, i: number, len: number): Seen {
  const [a, b] = sentenceAt(text, i), before = text.slice(a, i), after = text.slice(i + len, b);
  // "Pages now, payments later": only the part around this word counts, unless the condition opens the sentence.
  const cutA = Math.max(before.lastIndexOf(","), before.lastIndexOf(";"), before.search(/\s(?:but|lekin|par|kaani)\s(?!.*\s(?:but|lekin|par|kaani)\s)/i)), cutB = after.search(/[,;]|\s(?:but|lekin|par|kaani)\s/i);
  const from = cutA >= 0 ? a + cutA + 1 : a, to = cutB >= 0 ? i + len + cutB : b, clause = text.slice(from, to), rest = text.slice(to, b), whole = text.slice(a, b), next = nextOf(text, b), then = next ? text.slice(...next) : "";
  const at = (s: number, e: number) => { const lead = text.slice(s, e).length - text.slice(s, e).trimStart().length; return { index: s + lead, len: text.slice(s, e).trim().length }; };
  const alone = then.split(/\s+/).length < 9 && !FEATURES.some(([re]) => re.test(then));
  if (ONLY.test(clause) || (/^\s*(?:if|agar)\b/i.test(whole) && ONLY.test(whole))) return { stance: "only", ...at(a, b) };
  const no = NOT.test(before.slice(-60)) || NOT_AFTER.test(after);
  if (LATER_WORDS.test(clause) || (no && LATER_WORDS.test(rest)) || (no && alone && LATER_WORDS.test(then))) return { stance: "later", ...(no && alone && LATER_WORDS.test(then) && !LATER_WORDS.test(whole) ? at(a, next![1]) : at(a, b)) };
  if (V1.test(whole)) return { stance: "not", ...at(a, b) };
  if (no) return { stance: "not", ...at(from, to) };
  if (IT_NOT.test(rest) || (alone && IT_NOT.test(then))) return { stance: "not", ...at(a, IT_NOT.test(rest) ? b : next![1]) };
  if (alone && LATER_WORDS.test(then) && /\b(?:add|do|include|kar|chey|ched|dekh)\w*/i.test(then)) return { stance: "later", ...at(a, next![1]) };
  return { stance: "now", index: i, len };
}
/** Every mention of one feature, with what is said about it and the sentence it is in. */
export const stancesOf = (text: string, re: RegExp): { stance: Stance; from: number; to: number }[] =>
  [...text.matchAll(new RegExp(re.source, re.flags + "g"))].map(m => { const [from, to] = sentenceAt(text, m.index!); return { stance: stanceOf(text, m.index!, m[0].length).stance, from, to }; });
/** "Eventually we will need an Android application": a wish for later that is not one of the known features. */
const WISH = /\b(?:need|want|add|include|build|make|launch|start|have|introduce)\s+(?:an?\s+|the\s+|some\s+|our\s+)?((?:[A-Za-z][\w-]*\s?){1,5})/i;
const FILLER = /\s*\b(?:later|on|in|the|future|eventually|some ?day|too|also|if|after|when|once|for|to|next|phase|version|two|but|and|maybe|it|this|that|them|everything|more)\b.*$/i;

type Point = Omit<Requirement, "id" | "source">;
/**
 * The last thing said about a feature counts. This returns only what the plain feature list would get wrong:
 * "later" and "only if" wishes, and things the client no longer wants.
 */
export function stances(text: string): { label: string; stance: Stance; at: number; len?: number; point?: Point }[] {
  const out: { label: string; stance: Stance; at: number; len?: number; point?: Point }[] = [];
  const make = (label: string, s: Seen): Point => ({ category: s.stance === "not" ? "feature" : "decision", text: (s.stance === "later" ? "Later: " : s.stance === "only" ? "Only if: " : "Excluded: ") + (s.stance === "not" ? label.toLowerCase() : label), status: s.stance === "only" ? "Unclear" : "Confirmed", evidence: text.slice(s.index, s.index + s.len), start: s.index, end: s.index + s.len, doubt: s.stance === "only" || undefined,
    why: s.stance === "later" ? "The client wants this later. It is not part of the current price." : s.stance === "only" ? "The client wants this only under a condition. Ask whether to include it now." : "The client says they do not want this. Keep it out of the scope." });
  const covered: [number, number][] = [];
  for (const [re, label] of FEATURES) {
    const all = [...text.matchAll(new RegExp(re.source, re.flags + "g"))].map(m => ({ i: m.index!, s: stanceOf(text, m.index!, m[0].length) }));
    if (!all.length) continue;
    const end = all[all.length - 1]; covered.push([end.s.index, end.s.index + end.s.len]);
    if (all.some(x => x.s.stance !== "now")) out.push({ label, stance: end.s.stance, at: end.i, len: end.s.len, point: end.s.stance === "now" ? undefined : make(label, end.s) });
  }
  for (const m of text.matchAll(/[^.?!।\n]+/g)) {
    const s = m[0], a = m.index! + (s.length - s.trimStart().length), len = s.trim().length;
    if (covered.some(([x, y]) => x < a + len && a < y) || !(LATER_WORDS.test(s) || ONLY.test(s)) || /\b(?:pay|send|bhej|call|talk|discuss|advance|meet|reply|deliver)\w*\b/i.test(s)) continue;
    const part = s.replace(/^[^,]*\b(?:if|when|once|after|agar)\b[^,]*,/i, ""), w = (part.match(WISH)?.[1] ?? part.match(/^\s*(?:and\s+|also\s+)?((?:[A-Za-z][\w-]*\s){1,3})(?:in|for)\s+(?:the\s+)?(?:next|second|phase|version|future)\b/i)?.[1])?.replace(FILLER, "").replace(/\s+(?:application|app)$/i, " app").trim();
    if (!w || w.length < 3 || /^(?:kar|karo|karna|karen?ge|karunga|karungi|karwa\w*|kar lenge|de|denge|lenge|jod\w*|ched\w+|chey\w*|pedd?am|pett?\w*|daam)\b/i.test(w) || /^(?:it|this|that|them|to|be|more|time|you|me|us)\b/i.test(w)) continue;
    const seen: Seen = { stance: ONLY.test(s) && !LATER_WORDS.test(s) ? "only" : "later", index: a, len };
    out.push({ label: w, stance: seen.stance, at: a, point: make(w[0].toUpperCase() + w.slice(1), seen) });
  }
  return out;
}
export const NOT_NOW = /^(?:Excluded|Later|Only if):\s*/i;
/** Whether they want it is not decided, so nothing that depends on it is asked yet. */
const UNDECIDED = /^Conflicting wishes:/;
/** Online payments that are wanted now. Payments left out or put off need no gateway. */
export const wantsPay = (reqs: Requirement[]) => reqs.some(r => /pay/i.test(r.text) && !NOT_NOW.test(r.text) && !UNDECIDED.test(r.text));
