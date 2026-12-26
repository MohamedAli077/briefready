import { NOT_NOW } from "./stance";
import type { Requirement } from "./types";

/** Small corrections to what was found, the same for the built-in rules and for the AI. None of them adds something the client did not say. */

/** Words that say no, in English, Hindi and Telugu, in both scripts. */
const NO_WORD = /\b(?:no|not|don['’]?t|do not|without|skip|remove|na?hi+n?|mat|va?ddh?u|voddh?u|oddu|akkarl?edh?u)\b|नहीं|मत|వద్దు|అక్కర్లేదు|అవసరం లేదు/i;
/** "No more than 5 pages" and "no extra charge" are limits, not things that are left out. */
const LIMIT = /^(?:more|less|later|fewer|extra|additional|further|hidden|limit|advance|refund|cost|charge|fees?|delay|changes?|rush|hurry|one|need)\b|\bcolou?rs?\b/i;
const LEFT_OUT = /^(?:(?:(?:the\s+)?(?:client|app|website|site|project)\s+(?:does not|doesn['’]t|should not|must not)\s+(?:want|need|have|include)|no|without|excludes?|excluding|exclude:|not included:?|do not include|don['’]t (?:add|include))\s+)(?:(?:an?|any|the)\s+)?(.{2,60})$/i;
/** "No diet plan feature" is something the client turned down, so it belongs under "Not included" and never gets a tick. */
export function leftOut(r: Requirement): Requirement {
  if (r.status !== "Confirmed" || r.weightKey || !["feature", "deliverable", "decision", "constraint"].includes(r.category) || NOT_NOW.test(r.text) || !NO_WORD.test(r.evidence ?? "")) return r;
  const what = r.text.trim().match(LEFT_OUT)?.[1].replace(/[.\s]+$/, "").replace(/\s+(?:(?:is|are)\s+)?(?:needed|required|wanted|included)$/i, "").replace(/\s+(?:feature|section|functionality|option)$/i, "");
  return what && !LIMIT.test(what) ? { ...r, category: "feature", text: "Excluded: " + what.toLowerCase(), why: "The client says they do not want this. Keep it out of the scope." } : r;
}

const stem = (w: string) => w.toLowerCase().replace(/s$/, "");
/** "10 Instagram templates" read as "Instagram templates": the number stands in the client's own words, so it stays. */
export function counted(r: Requirement): Requirement {
  if (r.status !== "Confirmed" || !["feature", "deliverable"].includes(r.category) || NOT_NOW.test(r.text) || /\d/.test(r.text) || r.text.split(/\s+/).length > 5) return r;
  const last = stem(r.text.trim().split(/\s+/).pop()!);
  for (const m of (r.evidence ?? "").matchAll(/(?<![\d,.₹$/-])(\d{1,3})\s+((?:[a-z]+\s+){0,2}?[a-z]+s)\b/gi)) if (stem(m[2].split(/\s+/).pop()!) === last) return { ...r, text: `${m[1]} ${r.text.charAt(0).toLowerCase() === r.text.charAt(0) || /^(?:Instagram|Facebook|YouTube|WhatsApp|[A-Z]{2})/.test(r.text) ? r.text : r.text.charAt(0).toLowerCase() + r.text.slice(1)}` };
  return r;
}

const wanted = (r: Requirement) => r.status === "Confirmed" && (r.category === "feature" || r.category === "deliverable") && !NOT_NOW.test(r.text);
/**
 * A list of features answers "what are the main features", and "fees reminder" answers "which notifications".
 * The point that answers the question carries it, so the agreement cannot say "not discussed" next to what was discussed.
 */
export function answeredBy(reqs: Requirement[], keys: Set<string>): Requirement[] {
  const give = (rs: Requirement[], key: string, on: Requirement | undefined) => !on ? rs : rs.filter(r => !(r.weightKey === key && r.status === "Missing")).map(r => (r === on ? { ...r, weightKey: key, lent: true } : r));
  const free = (rs: Requirement[], key: string) => keys.has(key) && !rs.some(r => r.weightKey === key && r.status !== "Missing");
  let out = reqs;
  if (free(out, "notifications")) out = give(out, "notifications", out.find(r => wanted(r) && !r.weightKey && /\b(?:remind\w*|notif\w*|alerts?)\b/i.test(r.text)));
  if (free(out, "screens") && out.filter(wanted).length > 1) out = give(out, "screens", out.find(r => wanted(r) && !r.weightKey));
  return out;
}
/** The same points before that, for a new reading. */
export const givenBack = (reqs: Requirement[]) => reqs.map(r => (r.lent ? { ...r, weightKey: undefined, lent: undefined } : r));

/** "Free for lunch tomorrow?": a message with no work in it. Only said when nothing but a day was found and no word in it points to a project. */
const WORKISH = /web|site|\bapp\b|application|logo|design|page|video|reel|photo|post|ad(?:s|vert)|\bseo\b|store|shop|online|book|menu|brand|content|article|blog|write|edit|model|data|develop|build|project|quote|quotation|price|cost|rate|budget|₹|\brs\b|\$|client|business|company|restaurant|\bpay|deliver|deadline|banner|poster|flyer|brochure|card|software|system|tool|bot|dashboard|\bfix|\bbug|feature|account|domain|hosting|chahiy|kavali|banana|banao|cheyy/i;
export const noProject = (text: string, reqs: Requirement[]) => text.length < 240 && !/[\u0900-\u0c7f]/.test(text) && !WORKISH.test(text)
  && !reqs.some(r => r.manual !== undefined || (r.evidence && !r.ai && r.status === "Confirmed" && r.category !== "date"));
