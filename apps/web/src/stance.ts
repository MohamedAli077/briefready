import type { Requirement } from "./types";

/** Does the client want this now, later, only under a condition, or not at all? Read from the words around each mention. */
export type Stance = "now" | "later" | "only" | "not";
export const LATER_WORDS = /\b(?:later(?!\s+than)|later on|in (?:the )?future|future mein|eventually|some ?day|next (?:phase|version|year|stage)|(?:phase|version|stage) (?:2|two)|second (?:phase|version)|after (?:the )?(?:launch|first \w+ (?:weeks?|months?)|\w+ months?|\w+ weeks?)|baad (?:mein|me|main)|aage chal\w*|tar[uv]*[vw]?ata|tarwata|taruvatha|tarvatha|not now|abhi na?hi|abhi nahin|ippudu (?:vaddh?u|kadu))\b|बाद में|भविष्य में|अभी नहीं|తర్వాత|తరువాత|ఇప్పుడు వద్దు|భవిష్యత్తులో/i;
const ONLY = /\b(?:only if|if (?:the |our |my |we |it |everything |business |site |website |this |that )?[^.?!\n]{0,40}?(?:budget (?:allows|permits)|allows?|permits?|succeeds?|works? (?:out|well)|goes? well|grows?|possible|is left|have (?:budget|money))|(?:provided|as long as)\b|(?:budget|paise|paisa|time) (?:mein|me|bacha|allow|permit)\w* (?:to|toh|ho to|hua to)|budget (?:lo|la) (?:ayithe|aithe|ayte)|agar budget|(?:if|once|when|provided|agar|jab) (?!(?:(?:the|a|an|any|our|my) )?(?:\w+ )?(?:customers?|users?|buyers?|visitors?|guests?|patients?|students?|parents?|members?|someone|anyone|people|he|she)\b)(?:the |our |my |we |they )?(?:[\w'’]+ ){0,3}?(?:agrees?|approves?|accepts?|says? (?:yes|ok(?:ay)?)|gives? (?:approval|permission)|gets? (?:approv\w*|funding|funded)|comes? through|haan bol\w*|maan (?:gaye|gaya|jaye))|subject to|depend(?:s|ing) on|only (?:after|once|when) (?:the |our |my )?(?:[\w'’]+ ){1,4}?(?:is|are|gets?|has been) (?:done|ready|approved|over|registered|received|completed?|finished))\b|अगर बजट|बजट में हो तो|బడ్జెట్‌?లో అయితే|బడ్జెట్ ఉంటే/i;
/** The same in Hindi and Telugu, in either script: "extra charge lekapothe", "agar paisa nahi lagega toh", "अगर … तो ही". */
const PRICE_WORD = "(?:extra|additional|free|charges?|cost|price|rate|budget|paisa|paise|dabbu\\w*|amount|kharch\\w*|daam)";
const COND_IN = `(?:(?:(?:rs\\.?|₹)\\s?)?\\d[\\d,]*\\s?(?:k|velu|rupees|rupayalu)?\\s+(?:lopu|lope|lopala|kante\\s+thakkuva|kante\\s+takkuva|ki)\\s+(?:ayi?the|aithe|ayte|avthe|avute)\\b|\\b(?:agar|yadi)\\b(?!\\s+(?:koi\\s+)?(?:customers?|users?|clients?|log|student\\w*|patient\\w*)\\b)[^.?!।\\n]*?\\b(?:to|toh|tabhi)\\b(?:\\s+hi\\b)?|(?:अगर|यदि)(?!\\s+(?:कोई\\s+)?(?:ग्राहक|कस्टमर|यूज़र))[^.?!।\\n]*?तो(?:\\s*ही)?(?=\\s|$)|\\b${PRICE_WORD}\\b[^.?!,।\\n]{0,30}?\\b(?:lek(?:a|u)?(?:pothe|pothene|unda|unte|untene)|(?:a|ayi|ai|ay)(?:i?the|ithe)(?:ne)?|untene?|unte|perag(?:akunda|akapothe))\\b|(?:అదనపు|ఖర్చు|ఛార్జ|చార్జ|ధర|డబ్బు|బడ్జెట్|ఉచిత|ఫ్రీ|ఎక్స్‌?ట్రా)[^.?!,।\\n]{0,40}?(?:తేనే|తే|ఉంటేనే|ఉంటే|లేకుండా)(?=\\s|$))`;
const COND_ANY = new RegExp(COND_IN, "iu"), COND_LEAD = new RegExp(`^\\s*(?:bhai|sir|anna|please)?\\s*${COND_IN}\\s*`, "iu"), COND_END = new RegExp(`\\s+${COND_IN}\\s*$`, "iu");
/** The sentence around a point is a condition written in Hindi or Telugu. */
export const conditional = (text: string, i: number, len: number) => { const [a, b] = sentenceAt(text, i + len - 1); return COND_ANY.test(text.slice(a, b)); };
/** Where a Hindi or Telugu condition stands in one sentence. */
export function tiedIn(s: string): { text: string; from: number; to: number } | undefined {
  const m = s.match(COND_LEAD) ?? s.match(COND_END); if (!m) return;
  return { text: m[0].trim(), from: m.index!, to: m.index! + m[0].length };
}
const NOT = /\b(?:no|without|don'?t (?:need|want)|do not (?:need|want))\s+(?:(?:an?|any|online|user)\s+)?(?:[\w-]+(?:\s+(?:or|nor|and)\s+(?:an?\s+)?|,\s*))+$|\bno\s+(?:(?:online|user|customer|any|need of)\s+)?$|\b(?:(?:don['’]?t|do not|does ?n['’]?t|never)(?!\s+(?:see|find|know|understand|get|mind|forget)\b)|no longer|without|no need(?: for| of)?|not(?!\s+(?:sure|decided|certain|only|just)\b)|skip|remove|drop|cancel|leave out|take out(?= (?:the|our|that|this|any|online|blog|log|contact|admin)\b)|get rid of|exclude)\s+(?:\w+\s+){0,3}$|(?:\bnot|\bnever|n['’]?t)\s+(?:have|need|want)\s+to\s+(?:create|make|open|register|sign|log|set up|build|have|use)\s+(?:\w+\s+){0,3}$/i;
/** "Leave the blog out": the verb stands before the thing and "out" after it. */
/** "Remove online payments and the blog": both go. */
const NOT_BOTH = /\b(?:remove|drop|skip|cancel|delete|take out|get rid of)\s+(?:(?!\b(?:add|keep|need|want|include|put)\b)[^.?!,;\n]){1,40}\s(?:and|or|&)\s+(?:the\s+|our\s+)?$/i;
/** "Nahi chahiye login": the no can also come first. */
const NO_THEN = /(?:^|[,;]\s*)\s*(?:(?:mujhe|humko|hume|naaku|maaku)\s+)?(?:(?:na?hi+n?\s+)*na?hi+n?\s+cha(?:hiye|hie|iye|hye|ie)|va?ddh?u|voddh?u|akkarl?edh?u|नहीं चाहिए|వద్దు)\s+(?:(?:hi|bhi|koi|ye)\s+)*$/i, WANTED = /^\s*(?:page\s+|bhi\s+)?(?:cha(?:hiye|hie|iye|hye|ie)|ka+[vw]a+li+|chahta|चाहिए|కావాలి)/i;
/** "A gallery instead of a blog": the blog is the one that goes. */
export const SWAPPED = /\b(?:instead of|rather than|in place of)\s+(?:(?:a|an|the|any|online|user|our)\s+){0,2}$/i;
/** "Do not add a blog or a contact form", "no blog, contact form or login": the "no" holds for all of them, until another wish begins. */
const NO_LEAD = "\\b(?:don['’]?t|do not|dont|never|no need (?:for|of|to)|without|no)\\s+(?:(?:want|need|require|you|to|us|please|really|have|any|a|an|the)\\s+){0,4}(?:(?:add|include|build|make|put|have|create|give|show|want|need)\\s+)?";
const NO_REST = "(?:(?!\\b(?:add|but|include|want|need|keep|instead|only|just|should|must|will|please|with|then|is|are|we|i|you|remove|delete|drop|wait|forget)\\b)[^.?!;:\\n]){1,90}?";
const NO_OR = new RegExp(NO_LEAD + NO_REST + "\\s(?:or|nor)\\s+(?:(?:a|an|the|any|online|user|customer)\\s+){0,2}$", "i"), NO_COMMA = new RegExp(NO_LEAD + NO_REST + ",\\s*(?:(?:a|an|the|any|online|user|customer)\\s+){0,2}$", "i"), OR_LATER = /^[^.?!;:\n]{0,60}\b(?:or|nor)\s/i;
const NO_AND = new RegExp("\\b(?:don['’]?t|do not|dont)\\s+(?:(?:want|need|you|to|please)\\s+){0,3}(?:add|include|build|make|put|create|want|need)?\\s*" + NO_REST + "\\s(?:and|&)\\s+(?:(?:a|an|the|any|online|user|customer)\\s+){0,2}$", "i");
/** "No gallery": the first thing after the no. */
const NO_FIRST = new RegExp(NO_LEAD + "(?:(?:a|an|the|any|online)\\s+){0,2}$", "i");
export const inNoList = (before: string, after: string) => { const s = before.split(/[.?!\n]/).pop()!.slice(-160); return NO_FIRST.test(s) || NO_OR.test(s) || NO_AND.test(s) || (NO_COMMA.test(s) && OR_LATER.test(after)); };
/** "Blog aur contact form nahi chahiye": in Hindi and Telugu the "no" comes after the last one. */
const JOINED = /^\s*(?:page\s+|section\s+)?(?:(?:aur|ya|mariyu|leda|and|or)\s|(?:और|या|మరియు|లేదా)\s)\s*(?:(?!(?:add|chah?iy?e|chaiye|ka+[vw]a+li+|undali|hai|do|karo|kar|चाहिए|కావాలి|ఉండాలి)(?![a-z]))\S+\s+){1,3}?(?=(?:(?:ki|ka|ko)\s+)?(?:na?hi+n?|nai|mat|va?ddh?u|voddh?u|avasaram|akkar\w*|zarurat|zaroorat|hata\w*|नहीं|मत|వద్దు|అవసరం|అక్కర్లేదు|తీసే)(?![a-z]))/iu;
/** What stands after a list that this word opens. "" when it opens none. */
export const pastList = (after: string) => { const m = after.match(JOINED); return m ? after.slice(m[0].length) : ""; };
const OUT_BEFORE = /(?<!(?:n['’]?t|\bnot|\bnever|\bdont)\s+)\b(?:leav(?:e|ing)|tak(?:e|ing)|keep(?:ing)?|cut(?:ting)?)\s+(?:\w+\s+){0,2}$/i, OUT_AFTER = /^\s*(?:(?:page|section|part|feature|thing)\s+)?out\b(?!\s+(?:there|front))/i;
const NOT_AFTER = /^\s*(?:(?:ki|ka|ke|ko|kuda|wagera|wagerah|wagairah|vagera|vagaira|etc|also|page|feature|option|system|online|abhi|ab|now|for now|right now|ippudu|asalu)\s+){0,3}(?:(?:koi\s+)?(?:zarurat|zaroorat|jarurat|jaroorat|kaam)\s+)?(?:na?hi+n?|nai|mat|hata (?:do|dijiye|dena|de)|hatao|hataiye|nikal (?:do|dijiye|dena)|remove (?:kar|chey)\w*|t(?:ee|i)seyy?(?:andi|i)|rehne do|rehne dijiye|rahne do|chhod do|chod do|vaddh?u|voddh?u|vadu|(?:pett|chey|vey|ivv)\w*(?:kandi|oddu)|akkarl?edh?u|akkar(?:a|)\s?ledh?u|avasaram\s?ledh?u|not (?:needed|required|necessary)|is not (?:needed|required)|नहीं|मत|వద్దు|అక్కర్లేదు|అవసరం లేదు)(?![a-z])/iu;
/** "We talked about login, but we don't need it anymore." */
const IT_NOT = /\b(?:don'?t|do not|no longer) (?:need|want|require) (?:it|that|this|them)\b|\bnot (?:needed|required|necessary) (?:any ?more|now)\b|\b(?:cancel|drop|remove|skip|leave) (?:it|that|this|them|those|these)\b|\b(?:dropped|cancell?ed|gave up) (?:on )?(?:it|that|this|them)\b|\bforget (?:about )?(?:it|that|this|them)\b|\b(?:it|that|this)(?: is|['’]s) not (?:needed|required|necessary)\b|\bab (?:na?hi+n?) cha(?:hiye|hie|iye|hye|ie)\b|\b(?:ippudu|inka) (?:vaddh?u|akkarledu)\b/i;
const V1 = /\b(?:not|don'?t|do not|no)\b[^.?!\n]{0,50}\b(?:in|for) (?:version|phase|stage) (?:one|1)\b/i;
const TAKE = "(?:remov(?:e|ing)|drop(?:ping)?|delet(?:e|ing)|cancel(?:l?ing)?|skip(?:ping)?|leav(?:e|ing) out|tak(?:e|ing) out|get(?:ting)? rid of|exclud(?:e|ing))";
/** "Don't remove", "we never asked you to drop", "can't launch without": the thing in question stays. */
const KEEP = `(?:\\b(?:don'?t|don’t|do not|dont|never|not|no need to|didn'?t|didn’t|should ?n'?t|shouldn’t|must ?n'?t)\\s+(?:(?:want|need|have|you|to|please|ever|really|actually|just|say|ask|tell|mean|that|we|i|should|think)\\s+){0,5}${TAKE}\\b|\\b(?:can'?t|can’t|cannot|won'?t|won’t|not|don'?t|don’t)\\b[^.?!,;\\n]{0,40}\\bwithout\\b|\\b(?:mat|na)\\s+(?:hata\\w*|nikal\\w*)|मत (?:हटा|निकाल)\\S*)`;
const KEEP_BEFORE = new RegExp(KEEP + "(?:\\s+[\\w-]+){0,3}\\s*$", "i"), KEEP_ANY = new RegExp(KEEP, "gi");
const KEEP_AFTER = /^\s*(?:(?:ko|ka|ki|ni|nu|page|section|feature|option)\s+){0,2}(?:(?:mat|na?hi+n?)\s+(?:hata\w*|nikal\w*|remove|delete|cancel)|(?:hata\w*|nikal\w*|remove|delete|cancel)\s+(?:kar\w*\s+)?(?:mat|na?hi+n?)\b|(?:remove|delete|cancel)\s*(?:chey\w*\s*)?(?:vaddh?u|voddh?u|oddu)|(?:remove|delete)\s*cheyy?a?(?:kandi|vaddh?u|voddh?u|ku)|t(?:ee|i)(?:s|y)\w*(?:kandi|vaddh?u|voddh?u)|(?:को\s+)?(?:मत हटा|हटाना मत|हटाओ मत)|(?:ని\s*)?(?:తీసేయకండి|తీసివేయకండి|తీయకండి|తీయొద్దు|తొలగించవద్దు|తొలగించకండి))/iu;
/** Still wanted after all: "remove the blog… no, keep it". */
const KEEP_IT = /\b(?:keep|retain) (?:it|that|this|them)\b(?=\s*(?:$|[.,!?;]|please|as|there|in\b))|\b(?:we|i) (?:still|do) (?:need|want) (?:it|that|this|them)\b|\b(?:it|that|this) (?:should|must|has to) (?:stay|remain)\b/i;
/** True when the words around this mention say that it stays. */
const KEEP_OUT = /(?:n['’]?t|\bnot|\bnever|\bdont)\s+(?:leave|take|cut)\s+(?:\w+\s+){0,2}$/i;
/** "Don't remove the blog or the contact form": both stay, until another wish begins. */
const KEEP_LIST = new RegExp(KEEP + "(?:(?!\\b(?:add|but|remove|delete|drop|cancel|skip|instead|need|want)\\b)[^.?!;\\n]){0,90}(?:,|\\s(?:and|or|nor|&))\\s*(?:(?:the|our|my|a|any)\\s+)?$", "i");
export const kept = (text: string, i: number, len: number) => KEEP_LIST.test(text.slice(Math.max(0, i - 160), i).split(/[.?!\n]/).pop()!) || (KEEP_OUT.test(text.slice(Math.max(0, i - 60), i)) && OUT_AFTER.test(text.slice(i + len, i + len + 30))) || KEEP_BEFORE.test(text.slice(Math.max(0, i - 110), i).split(/[.?!\n]/).pop()!) || KEEP_AFTER.test(text.slice(i + len, i + len + 50));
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
  if (COND_ANY.test(whole) || ONLY.test(clause) || (/^\s*(?:if|agar)\b/i.test(whole) && ONLY.test(whole))) return { stance: "only", ...at(a, b) };
  const stays = kept(text, i, len), gone = (s: string) => IT_NOT.test(s.replace(KEEP_ANY, " "));
  const no = !stays && (NOT.test(before.slice(-60)) || (NO_THEN.test(before) && !WANTED.test(after)) || NOT_AFTER.test(after) || NOT_BOTH.test(before) || inNoList(before, after) || (SWAPPED.test(before) && !/pay|razor|stripe/i.test(text.slice(i, i + len))) || (!!pastList(after) && !KEEP_AFTER.test(pastList(after)) && NOT_AFTER.test(pastList(after))) || (OUT_BEFORE.test(before) && OUT_AFTER.test(after)));
  if (no && (KEEP_IT.test(rest) || (alone && KEEP_IT.test(then)))) return { stance: "now", index: i, len };
  if (LATER_WORDS.test(clause) || (no && LATER_WORDS.test(rest)) || (no && alone && LATER_WORDS.test(then))) return { stance: "later", ...(no && alone && LATER_WORDS.test(then) && !LATER_WORDS.test(whole) ? at(a, next![1]) : at(a, b)) };
  if (V1.test(whole)) return { stance: "not", ...at(a, b) };
  if (no) return { stance: "not", ...at(from, to) };
  // "Blog? No thanks."
  if (text[b] === "?" && whole.trim().split(/\s+/).length < 4 && next && /^(?:no|nope|na?hi+n?|vaddh?u|not (?:needed|now))\b/i.test(then)) return { stance: "not", ...at(a, next[1]) };
  if (gone(rest) || (alone && gone(then))) return { stance: "not", ...at(a, gone(rest) ? b : next![1]) };
  if (alone && LATER_WORDS.test(then) && /\b(?:add|do|include|kar|chey|ched|dekh)\w*/i.test(then)) return { stance: "later", ...at(a, next![1]) };
  return { stance: "now", index: i, len };
}
/** Every mention of one feature, with what is said about it and the sentence it is in. */
export const stancesOf = (text: string, re: RegExp): { stance: Stance; from: number; to: number }[] =>
  [...text.matchAll(new RegExp(re.source, re.flags + "g"))].map(m => { const [from, to] = sentenceAt(text, m.index!); return { stance: stanceOf(text, m.index!, m[0].length).stance, from, to }; });
/** "Eventually we will need an Android application": a wish for later that is not one of the known features. */
const WISH = /\b(?:need|want|add|include|build|make|launch|start|have|introduce)\s+(?:an?\s+|the\s+|some\s+|our\s+)?((?:[A-Za-z][\w-]*\s?){1,5})/i;
const FILLER = /\s*\b(?:provided|only|unless|subject|as long as|later|on|in|the|future|eventually|some ?day|too|also|if|after|when|once|for|to|next|phase|version|two|but|and|maybe|it|this|that|them|everything|more)\b.*$/i;

type Point = Omit<Requirement, "id" | "source">;
/**
 * The last thing said about a feature counts. This returns only what the plain feature list would get wrong:
 * "later" and "only if" wishes, and things the client no longer wants.
 */
export function stances(text: string, skip?: (label: string, at: number, len: number) => boolean): { label: string; stance: Stance; at: number; len?: number; point?: Point }[] {
  const out: { label: string; stance: Stance; at: number; len?: number; point?: Point }[] = [];
  const make = (label: string, s: Seen): Point => ({ category: s.stance === "not" ? "feature" : "decision", text: (s.stance === "later" ? "Later: " : s.stance === "only" ? "Only if: " : "Excluded: ") + (s.stance === "not" ? label.toLowerCase() : label), status: s.stance === "only" ? "Unclear" : "Confirmed", evidence: text.slice(s.index, s.index + s.len), start: s.index, end: s.index + s.len, doubt: s.stance === "only" || undefined,
    why: s.stance === "later" ? "The client wants this later. It is not part of the current price." : s.stance === "only" ? "The client wants this only under a condition. Ask whether to include it now." : "The client says they do not want this. Keep it out of the scope." });
  const covered: [number, number][] = [];
  for (const [re, label] of FEATURES) {
    const all = [...text.matchAll(new RegExp(re.source, re.flags + "g"))].filter(m => !skip?.(label, m.index!, m[0].length)).map(m => ({ i: m.index!, s: stanceOf(text, m.index!, m[0].length) }));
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
