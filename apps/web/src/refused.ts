/**
 * A price or a day that is named but not agreed: turned down, old, somebody else's, or waiting for a yes.
 * "₹30,000 is too high" and "do not launch on 11 May" say a number clearly, and still mean the opposite of an agreement.
 * The same check is used for the built-in rules and for the answers of the AI. It only looks at the words around the number.
 */
export interface Refusal { label: string; why: string; kind: "no" | "old" | "open" | "theirs" }
/** A sentence ends at a mark, or at a full stop with a space after it. "₹1.5 lakh" goes on. */
const ends = (t: string, i: number) => /[!?।\n]/.test(t[i]) || (t[i] === "." && (i + 1 >= t.length || /\s/.test(t[i + 1])));
/** The words before and after a place in its sentence. "Head" and "tail" stop at a comma, "but" or "and". */
function around(t: string, at: number, len: number) {
  let a = at, b = at + len; while (a > 0 && !ends(t, a - 1)) a--; while (b < t.length && !ends(t, b)) b++;
  const before = t.slice(a, at), after = t.slice(at + len, b), CUT = /[;]|,(?!\d)|\s(?:but|and|lekin|kaani|kani|magar|par|aur|mariyu|so)\s|\s(?:लेकिन|मगर|और|కానీ|మరియు)\s/gi;
  const cuts = [...before.matchAll(CUT)], c = cuts[cuts.length - 1], d = after.search(new RegExp(CUT.source, "i"));
  return { before, after, head: c ? before.slice(c.index! + c[0].length) : before, tail: d >= 0 ? after.slice(0, d) : after, asks: t[b] === "?" };
}
const PAST = /\b(?:last|previous) (?:year|time|month|project)\b|\b(?:years?|months?) (?:ago|back)\b|\b(?:pichh?l[ei]|gaye?) (?:saal|baar|mahine)\b|\b(?:poyina|gata) (?:samvatsaram|sari|nela|yedadi)\b|पिछले (?:साल|बार|महीने)|పోయిన (?:సంవత్సరం|సారి|ఏడాది|నెల)|గత (?:సంవత్సరం|ఏడాది|నెల)/i;
const NOW = /\b(?:now|this (?:year|time)|ab|ippudu|is baar|ee sari)\b|\bअब\b|ఇప్పుడు|ఈసారి/i, TOLD = /\b(?:said|told|mentioned|wrote|as i|as we|bola tha|bataya)\b/i;
/** "But I haven't agreed yet", after the number. Being unsure about a colour or the logo says nothing about the money. */
const OPEN = /\b(?:have|has)(?:n['’]?t| not) (?:yet )?(?:agreed|approved|decided|accepted|confirmed)\b(?!\s+(?:on\s+)?(?:the|a|which|what|whether)\b)|\b(?:i|we)(?: am|['’]m| are|['’]re) not (?:sure|convinced|okay|ok)\b(?!\s+(?:about|of|on|which|what|how|if)\b)|\b(?:i|we) (?:do not|don['’]?t|did not|didn['’]?t) agree\b|\byet to (?:agree|approve|decide|confirm)\b|\b(?:maine|humne|main|hum)\s+(?:abhi\s+)?(?:haan|agree|ok|decide)\s+nahi\b|\b(?:nenu|memu)\s+(?:inka\s+)?(?:oppukole\w*|decide\s+chey\w*le\w*)\b|सहमत नहीं|राज़ी नहीं|राजी नहीं|ఒప్పుకోలేదు/i;
const DENY = /\b(?:never|did ?n['’]?t|did not|have ?n['’]?t|have not)\s+(?:\w+\s+){0,2}?(?:say|said|agree|agreed|offer|offered|promise|promised|accept|accepted|confirm|confirmed|commit|committed|approve|approved|tell|told)\b/i;
const HIGH = "(?:too|very|so|way too|bit|little)\\s+(?:\\w+\\s+)?(?:high|much|expensive|costly|big|steep)|(?:out of|beyond|above|over|more than|outside)\\s+(?:my|our)\\s+(?:budget|reach|range|limit)|not (?:possible|affordable|okay|ok|acceptable)|(?:bahut|bahot|bohot|bohat|kaafi)\\s+(?:zy?a+da|jy?a+da|mehe?nga)|(?:chala|chaala)\\s+(?:ekk?uva|costly)|(?:बहुत|काफी|काफ़ी)\\s*(?:ज़्यादा|ज्यादा|महंगा|महँगा)|(?:చాలా)\\s*(?:ఎక్కువ|ఖరీదు)";
const TOO_HIGH = new RegExp(`^\\s*(?:\\/-\\s*)?(?:(?:rupees?|rs\\.?|rupaye|is|was|are|seems?|sounds?|looks?|feels?|would be|will be|that|a|to|hai|toh?|ante|quote|price|budget|के लिए|रुपये|रुपए|तो|రూపాయలు|అంటే)(?![a-z])\\s*){0,4}(?:${HIGH})`, "i");
/** "We can't afford 30,000". "We can't go above 30,000" is a limit, and that is a real budget. */
const CANT = /\b(?:can ?n['’]?t|can['’]?t|cannot|can not|won['’]?t|will not|unable to|not able to|not ready to|not willing to|never)\s+(?:really\s+)?(?:afford|pay|spend|give|do|manage|accept)\s+(?:you\s+|even\s+|that much\s+|a\s+)?(?:₹|rs\.?|\$)?\s*$/i;
const NOT_THIS = /\b(?:is not|isn['’]?t|was not|wasn['’]?t|not)\s+(?:₹|rs\.?|\$)?\s*$/i, NOT_THIS_AFTER = /^\s*(?:rupees?|rs\.?|rupaye)?\s*(?:nahi+n?(?!\s+(?:se|to))|kaa?du|नहीं|నహీ|కాదు)(?![a-z])/i;
const LESS = /^\s*(?:rupees?|rs\.?)?\s*(?:se\s+(?:thoda\s+)?kam\s+(?:kar\w*|kijiye|mein|me)\b|kante\s+(?:tagg|takk?uva\s+chey|thagg)\w*)/i;

/** Why this amount is not the budget. Undefined when nothing speaks against it. */
export function moneyRefused(t: string, at: number, len: number): Refusal | undefined {
  const { before, after, head, tail } = around(t, at, len);
  if (TOO_HIGH.test(after) || CANT.test(head) || LESS.test(after)) return { kind: "no", label: "Price turned down", why: "The client says this is too much. Ask what they can spend." };
  if (DENY.test(head) || NOT_THIS.test(head) || NOT_THIS_AFTER.test(after)) return { kind: "no", label: "Not the budget", why: "The client says that this is not the budget. Ask what it is." };
  if (OPEN.test(after) || OPEN.test(head)) return { kind: "open", label: "Budget", why: "The client has not agreed to this amount. Ask who decides, and what the budget is." };
  const was = PAST.test(head) || PAST.test(tail) || /\b(?:budget|price|limit)\s+(?:was|used to be|had been)\b/i.test(head) || /^\s*(?:rupees?\s+|rs\s+)?(?:tha|thi|undedi|unde|था|थी|ఉండేది)(?![a-z])/i.test(after);
  if (was && !NOW.test(head) && !NOW.test(tail) && !TOLD.test(before)) return { kind: "old", label: "Old amount", why: "This is an amount from before. Ask what the budget is now." };
}

const WORK = "(?:launch|deliver|finish|complet|release|publish|go live|start|make|be ready|be done|get it done|have it|do (?:it|this|that)|open|do\\b|need (?:it|this|the \\w+)|want (?:it|this|the \\w+)|meet|promise|commit|manage)";
/** "Do not launch on 11 May". "Don't be late" and "no later than" are not refusals. */
const NO_DAY = new RegExp(`(?:\\b(?:do not|dont|cannot|can not|will not|wo n['’]?t|never|should not|must not|unable to|not able to|not going to|not possible to|impossible to)|n['’]t)\\s+(?!you\\b)(?:(?!\\b(?:late|delay\\w*|forget|miss|wait|later|beyond|after|past|exceed|cross|worry|mind|hesitate|remove|without|until|till|add|include)\\b)[^,;]){0,30}?${WORK}(?:(?!\\b(?:later|after|beyond|past|until|till|without)\\b)[^,;])*$`, "i");
const NO_DAY_AFTER = /^\s*\.?\s*(?:(?:ko|ki|ke|na|no|tak|lopu|varaku|kalla|date|din|launch|deliver\w*|release|live|start|possible|ho|hoga|payega|kar\w*|de|site|website|app|complete|finish|को|तक|के|दिन|लॉन्च|लांच|डिलीवरी|शुरू|లోపు|కి|లాంచ్|లాంఛ్|డెలివరీ)(?![a-z])\s*|న\s+){0,5}(?:mat|nahi+n?|nai|va?ddu|voddu|kudaradu|kudhar\w*|avv?adu|kaa?du|chey+a?(?:kandi|vaddu|voddu|lemu|lenu)|मत|नहीं|వద్దు|చేయకండి|చేయొద్దు|కుదరదు|కాదు|అవ్వదు)(?![a-z])/i;
const BAD_DAY = /^\s*(?:(?:is|was|will be|would be|seems|looks|sounds)\s+)?(?:(?:(?:won|wouldn|doesn|isn|wasn)['’]?t|(?:will |does |is |would )?not)\s+(?:be\s+)?(?:possible|feasible|realistic|work|suit|good|ok|okay|fine|doable)|impossible|too (?:early|soon|late|tight))\b/i;
const GIVEN_UP = /\b(?:can ?n['’]?t|can['’]?t|cannot|won['’]?t|will not|not able to|unable to)\b[^.?!\n]{0,24}\b(?:that|it|this)\b[^.?!\n]{0,14}\b(?:any ?more|now)\b|\bno longer (?:possible|works?|okay|valid)\b|\bnot possible (?:any ?more|now)\b|\b(?:cancelled|called off)\b|\bab (?:possible )?nahi (?:hoga|ho (?:payega|sakta))\b|\bippudu (?:kudaradu|avvadu)\b/i;
const OTHERS = /\b(?:last|previous|old|earlier|first|former|other|another)\s+(?:\w+\s+)?(?:designer|developer|freelancer|agency|guy|person|company|team|vendor)\b|\b(?:pehle|purane|pichl[ea])\s+(?:wal[ea]|designer|developer)\b|\b(?:mundu|patha|paatha)\s+(?:designer|developer|freelancer)\b/i;

/** Why this day is not the delivery date. Undefined when nothing speaks against it. */
export function dayRefused(t: string, at: number, len: number): Refusal | undefined {
  if (t[at + len - 1] === "." && ends(t, at + len - 1)) len--;
  // The match may start with "by" or a space. What the client says about the day stands before those.
  const { before, after, head, tail, asks } = around(t, at, len), left = head + (t.slice(at, at + len).match(/^\s*(?:by|before|until|on)?\s*/i)?.[0] ?? "");
  if (OTHERS.test(head)) return { kind: "theirs", label: "Somebody else’s date", why: "Another person promised this day. Ask by when this work has to be ready." };
  if (DENY.test(head)) return { kind: "no", label: "Date not agreed", why: "The client says that this day was never agreed. Ask by when the work has to be ready." };
  if (!asks && (NO_DAY.test(left) || /\bnot\s+(?:on\s+|by\s+|before\s+)?$/i.test(left) || NO_DAY_AFTER.test(after) || BAD_DAY.test(after))) return { kind: "no", label: "Date turned down", why: "The client says that it should not or cannot be this day. Ask by when the work has to be ready." };
  if (GIVEN_UP.test(after)) return { kind: "old", label: "Date that no longer holds", why: "The client says that this day does not work any more. Ask for the new date." };
  if (OPEN.test(after)) return { kind: "open", label: "Delivery date", why: "The client has not agreed to this day. Ask them to confirm it." };
  if (/\b(?:date|deadline|delivery|launch|plan)\s+(?:was|used to be|had been)\b/i.test(head) && !NOW.test(head) && !NOW.test(tail) && !TOLD.test(before)) return { kind: "old", label: "Old date", why: "This was the date before. Ask what the date is now." };
}

const SUM = /(?:₹|\$|\brs\.?\s?)?\s?\d[\d,]*(?:\.\d+)?\s?(?:k\b|thousand|haz?aa?r|hajaa?r|velu|lakhs?|lakshalu|हज़ार|हजार|लाख|వేలు|లక్షలు?)?/i;
const DAY = /\b\d{1,2}(?:st|nd|rd|th)?\s+(?:of\s+)?(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*(?:,?\s+\d{4})?|\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s+\d{4})?|\d{1,2}\s*[\u0900-\u0c7f]+|[\u0900-\u0c7f]+\s*\d{1,2}|\b(?:sun|mon|tues|wednes|thurs|fri|satur)day\b/i;
/** The points this file makes. */
const TURNED = /^(?:Price turned down|Not the budget|Old amount|Somebody else’s date|Date not agreed|Date turned down|Date that no longer holds|Old date): /;
export const isTurned = (r: { text: string; why: string }) => TURNED.test(r.text) || r.why.startsWith("The client has not agreed to this");
type Point = { text: string; status: string; why: string; weightKey?: string; start?: number; end?: number; evidence?: string };
/** A clear budget or delivery date that the client's own sentence speaks against becomes a question. Everything else stays as it is. */
export function turnedDown<T extends Point>(r: T, t: string): T {
  if (r.status !== "Confirmed" || r.start === undefined || !r.evidence || (r.weightKey !== "budget" && r.weightKey !== "deadline")) return r;
  const money = r.weightKey === "budget", all = [...r.evidence.matchAll(new RegExp((money ? SUM : DAY).source, "gi"))];
  // "Not 50,000, it is 40,000": the number the point names is the one that is looked at.
  const m = all.find(x => r.text.includes(x[0].trim().replace(/[,.\s]+$/, ""))) ?? all[all.length - 1]; if (!m) return r;
  const lead = m[0].length - m[0].trimStart().length, at = r.start + m.index! + lead, len = m[0].trim().length, no = money ? moneyRefused(t, at, len) : dayRefused(t, at, len);
  return no ? { ...r, text: `${no.label}: ${m[0].trim().replace(/[,.\s]+$/, "")}`, status: "Unclear", why: no.why } : r;
}
