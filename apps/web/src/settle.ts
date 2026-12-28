import { aroundWork } from "./dayfor";
import type { Decision } from "./decided";
import { sumOf, sumTexts, rangeIn, unsureSum } from "./sums";
import { NAMES } from "./verdict";

/**
 * The last look at a message, the same for English, Hindi, Telugu and mixed typing. The rules before this one read
 * wordings. This one compares: what is each amount for, what is each day for, and which part of the sentence decides
 * about each feature. Where two things stand against each other and nobody corrected anything, the client is asked.
 */
const S = "(?<![\\p{L}\\p{M}])", E = "(?![\\p{L}\\p{M}])", Z = "[\\u200b-\\u200d]?", T = "[\\p{L}\\p{M}\\u200b-\\u200d]*";
const words = (...xs: string[]) => new RegExp(`${S}(?:${xs.join("|")})${E}`, "iu");
const made = new Map<string, RegExp>();
/** The same pattern is needed for every sentence, so it is built once. */
const pattern = (source: string, flags: string) => { const k = flags + source, old = made.get(k); if (old) { old.lastIndex = 0; return old; } const re = new RegExp(source, flags); made.set(k, re); return re; };
interface Part { at: number; s: string }
/** Sentences, with a point inside a number left alone. */
/** Several steps look at the same message one after the other. The work is done once. */
function lastOne<T>(read: (text: string) => T): (text: string) => T { let of: string | undefined, had: T; return text => { if (text !== of) { had = read(text); of = text; } return had; }; }
export const sentences = (t: string): Part[] => [...t.matchAll(/[^.?!।\n]+(?:\.(?=\d)[^.?!।\n]*)*/g)].map(m => ({ at: m.index!, s: m[0] })).filter(x => /[\p{L}\p{N}]/u.test(x.s));
const BUT = "but|however|while|whereas|lekin|magar|(?<!(?:web ?site|site|app|page|permission|approval|manzoori|anumati|milne|aane|hone|वेबसाइट|साइट|ऐप|पेज|सहमति|अनुमति|मंजूरी|परमिशन|मिलने|आने|होने) )(?:par|पर)(?! (?:hi|ही) )|kani|kaani|kaanee|लेकिन|मगर|परंतु|కానీ|కాని";
/** Parts of a sentence between commas and words like "but". A comma inside a number does not count. */
export const clauses = (p: Part): Part[] => { const out: Part[] = []; let from = 0; for (const m of p.s.matchAll(pattern(`(?<!\\d),|,(?!\\d)|[;–—]|${S}(?:${BUT})${E}`, "giu"))) { out.push({ at: p.at + from, s: p.s.slice(from, m.index) }); from = m.index! + m[0].length; } out.push({ at: p.at + from, s: p.s.slice(from) }); return out.filter(x => x.s.trim()); };

/* ---------------------------------------------------------------- amounts */

/** The amount before this was a mistake, meant for somebody else, or no longer counts. */
const TAKEN = words(
  "wrong (?:chat|person|window|number|amount|figure|group|message|one|client|budget|price|thread|value)", "(?:meant|intended|was) for (?:someone|somebody|another|a different|my other|some other)", "(?:someone|somebody) else['’]?s", "(?:another|a different|my other|the other) (?:client|person|project|customer)['’]s", "for (?:another|a different|my other|the other) (?:client|person|project|customer|job)", "for (?:someone|somebody) else", "(?:ignore|forget|disregard|delete|scrap|skip|drop|discard|cancel) (?:my |the |that |this |what |about )*(?:(?:previous|earlier|last|above|first|old|other|i said) ?)*(?:message|figure|amount|number|price|budget|sum|one|value|that|it|said)?",
  "scratch (?:that|it)", "strike that", "(?:accidentally|mistakenly) \\w+", "by mistake", "(?:typing|my) (?:mistake|error)", "typo", "mis-?typed", "typed (?:it )?wrong(?:ly)?", "(?:an? |one )?(?:extra|additional) (?:zero|0|digit)", "(?:zero|0) too many", "(?:can(?:no|['’])t|could not|cannot) (?:afford|manage|spend|do|pay) (?:that|this|it|so much)(?: any ?more)?", "(?:that|this|it) (?:is|was) (?:not (?:right|correct)|wrong|incorrect|a mistake)", "i meant something else",
  "gal[a]?t[hi]?(?:i se)?(?: (?:chat|message|msg|number|amount|group|likh\\w*|bhej\\w*|type))?", "kisi (?:aur|dusre|doosre)(?: (?:ka|ke|ki|ko))?", "(?:dusre|doosre) (?:client|project|bande)", "(?:bhool|bhul) (?:ja\\w*|jaiye)", "ignore (?:kar\\w*|chey\\w*)", "(?:ek )?(?:zero|jeero|shunya) (?:zyada|jyada|extra)", "itna nahi+n? (?:de|kar)\\w*",
  "porapat\\w*", "tapp(?:u|uga)(?: (?:chat|message|msg|number|amount|pamp\\w*|type))?", "vere (?:valla|vaalla|client|project|vari)\\w*", "marchipo\\w*", "(?:oka )?(?:zero|sunna) ekkuva\\w*", "antha ivva?le\\w*",
  "गलत(?: (?:चैट|मैसेज|नंबर|रकम|ग्रुप|लिख\\S*|भेज\\S*|टाइप))?", "गलती(?: से)?", "किसी (?:और|दूसरे)(?: (?:का|के|की|को))?", "दूसरे (?:क्लाइंट|प्रोजेक्ट)\\S*", "भूल (?:जा\\S*)", "(?:इसे|उसे|यह|वह|ये|वो) (?:रकम )?(?:इग्नोर|अनदेखा) कर\\S*", "(?:जीरो|ज़ीरो|शून्य) (?:ज्यादा|ज़्यादा|एक्स्ट्रा)", "इतना नहीं दे \\S*",
  `పొరపా${T}`, `తప్పు${T}`, `వేరే (?:వాళ్|క్లయింట్|ప్రాజెక్ట్|వారి)${T}`, `మర్చిపో${T}`, `(?:సున్నా|జీరో) ఎక్కువ${T}`, `ఇగ్నోర్ చే${T}`, `అంత ఇవ్వలే${T}`);
/** Something else that was wrong: a photo, a date, a link. */
const OTHER_THING = words("photos?", "pictures?", "images?", "logo", "files?", "links?", "address", "dates?", "days?", "names?", "colou?rs?", "videos?", "deadline", "spelling", "फोटो", "लिंक", "फाइल", "तारीख", "नाम", "पता", `ఫోటో${T}`, `లింక్${T}`, `ఫైల్${T}`, `తేదీ${T}`, `పేరు${T}`);
/** An amount with this next to it is not the budget. */
const ASIDE = words("advance", "deposit", "token", "up ?front", "maintenance", "monthly", "month(?:s|ly)?", "per \\w+", "yearly", "annual\\w*", "domain", "hosting", "ads?", "advert\\w*", "marketing", "boost\\w*", "gst", "tax(?:es)?", "extra", "discount", "refund", "rent", "salary", "fees?", "charged", "charges?", "took", "paid", "spent", "cost", "costs", "quoted", "each", "less", "more", "installments?", "instalments?", "designer", "agency", "developer",
  "mahin\\w*", "maheen\\w*", "nela\\w*", "saal", "alag", "vera?ga", "separate\\w*", "kharch(?:a|e)? (?:hu\\w*|ho\\w*|kiy\\w*|ayi\\w*)", "liye the", "liya tha", "teesuku\\w*",
  "एडवांस", "अग्रिम", "मेंटेनेंस", "रखरखाव", "महीन\\S*", "डोमेन", "होस्टिंग", "विज्ञापन", "जीएसटी", "टैक्स", "किराया", "अलग", "लिए थे", "लिया था", "खर्च हु\\S*", "डिजाइनर", "डिज़ाइनर", "एजेंसी", "डेवलपर", "छूट",
  `అడ్వాన్స్${T}`, `మెయింటెనెన్స్${T}`, `నెల${T}`, `డొమైన్${T}`, `హోస్టింగ్${T}`, `ప్రకటన${T}`, `యాడ్స్${T}`, `జీఎస్టీ${T}`, `ట్యాక్స్${T}`, `అద్దె${T}`, `వేరుగా`, `తీసుకున్న${T}`, `ఖర్చు అయి${T}`, `డిజైనర్${T}`, `ఏజెన్సీ${T}`, `డెవలపర్${T}`, `డిస్కౌంట్${T}`);
const WHOLE = words("budget", "total", "in all", "altogether", "limit", "ceiling", "max(?:imum)?", "spend", "up ?to", "afford", "kul", "mottam", "varaku", "tak", "बजट", "कुल", "तक", `బడ్జెట్${T}`, "మొత్తం", "వరకు");
/** "15k now and the rest after the work": a part of the whole. */
const REST = words("rest", "balance", "remaining", "remainder", "baa?[kq]i", "migata\\w*", "migilina\\w*", "शेष", "बाकी", "बाक़ी", `మిగతా${T}`, `మిగిలిన${T}`);
export const PERSON = "(?:brother|sister|wife|husband|father|mother|dad|mom|uncle|aunt|partner|boss|manager|friend|son|daughter|bhai|bhaiya|didi|behen|papa|mummy|chacha|dost|anna|akka|nanna|amma|tammudu|chelli|mama|भाई|भैया|दीदी|बहन|पापा|पिताजी|मम्मी|चाचा|दोस्त|पार्टनर|पत्नी|पति|అన్న|అక్క|నాన్న|అమ్మ|తమ్ముడు|చెల్లి|మామ|పార్ట్‌?నర్|భార్య|భర్త)";
const SAYS = new RegExp(`${S}${PERSON}${T}(?:\\s+${T}){0,2}?\\s*${S}(?:says?|said|thinks?|wants?|suggests?|insists?|feels?|keh?[tr]\\w*|kah\\w*|bol\\w*|antu\\w*|annadu|annaru|andi|chep\\w*|कह\\S*|बोल\\S*|चाहत\\S*|అంటు${T}|అన్నా${T}|అంది|చెప్పా${T})|${S}(?:says?|according to) (?:my|our) ${PERSON}`, "iu");
/** Said right with an amount: this one is the newest. */
const NEWER = words("go(?:ing)? with", "let['’]?s (?:do|say|go)", "reduced?", "brought (?:it |this )?(?:down|up)", "lowered", "trimmed", "slashed", "cut", "raised?", "increased?", "revised", "final(?:ly|ised|ized)?", "now", "actually", "correction", "changed?", "instead", "ghata\\w*", "kam kar\\w*", "badha\\w*", "ab", "abhi", "taggin\\w*", "pench\\w*", "ippudu", "घटा\\S*", "कम कर\\S*", "बढ़ा\\S*", "बढ़ा\\S*", "अब", "अभी", `తగ్గి${T}`, `పెంచ${T}`, "ఇప్పుడు");
const NOT_MONEY = /^\s*(?:words?|photos?|products?|items?|users?|people|customers?|followers?|pages?|sq|km|members?|students?|copies|pieces|posts?|guests?|visitors?|orders?|kg|pin ?code)\b/i;
const YEAR = /^(?:19|20)\d\d$/;

type Role = "budget" | "aside" | "taken" | "claim";
interface Sum { text: string; at: number; end: number; n: number; role: Role; line: number; newer: boolean; asBudget: boolean; /** The word budget stands right at it. */ named: boolean }
export type SumSaid = { is: "one"; text: string; at: number; len: number; was?: string } | { is: "none"; at: number; len: number; why: string } | { is: "two"; at: number; len: number; all: string[]; why: string };
/** "Arre nahi, 36k": the no is about the amount before it. */
const NO_SUM = /^\s*(?:(?:oh|sorry|arre|are|arey|ayyo|wait|अरे|ओह|అరే|అయ్యో)[\s,]+)?(?:(?:no|nope|nah|nahi+n?|nai|ka+dh?u|le+du|नहीं|नही|కాదు|లేదు)[\s,–-]+)+(?:(?:it(?:['’]s| is)|make it|budget)\s+)?(?:₹|rs\.?|inr)?\s*(?=\d)/iu;
/** "32k in all, I can give 8k now": a first part of the whole. */
const PART_NOW = /(?<![\p{L}\p{M}])(?:now|today|first|abhi|aaj|pehle|ippudu|mundu|अभी|आज|पहले|ఇప్పుడు|ముందు)(?![\p{L}\p{M}])/iu, PAYS = /(?<![\p{L}\p{M}])(?:pay|give|paid|send|de|dunga|dungi|denge|dena|iva?gal\p{L}*|ivva\p{L}*|ist[ah]\p{L}*|दे|दूंगा|दूंगी|दूँगा|देंगे|ఇవ్వ[\p{L}\p{M}]*|ఇస్తా[\p{L}\p{M}]*)(?![\p{L}\p{M}])/iu;
const ONLY = /(?<![\p{L}\p{M}])(?:only|just|max(?:imum)?|sirf|bas|matrame|matram|सिर्फ|केवल|बस|మాత్రమే|మాత్రం)(?![\p{L}\p{M}])/iu;
/** "My accountant says that is too much." */
const TOO_MUCH = new RegExp(`(?<![\\p{L}\\p{M}])(?:says?|said|thinks?|feels?|keh?[tr]\\w*|bol\\w*|antu\\w*|annadu|annaru|andi|कह\\S*|बोल\\S*|అంటు\\S*|అన్నా\\S*|అంది)(?![\\p{L}\\p{M}])`, "iu"), MUCH = /\btoo (?:much|high|expensive)\b|\b(?:bahut|zyada|jyada|ekkuva)\b|ज़?ज?़?्यादा|बहुत|ఎక్కువ/iu;
const amountsIn = lastOne(readAmounts);
function readAmounts(text: string): { sums: Sum[]; takenAt: number[] } | undefined {
  const lines = sentences(text), sums: Sum[] = [], takenAt: number[] = [];
  if (lines.some(l => rangeIn(l.s) || /\b(?:instead of|rather than|not)\s+(?:₹|rs\.?\s*|inr\s*)?\d/i.test(l.s) || /^\s*(?:that|this|it)(?:['’]s| is| was)\s+(?:only |just )?(?:the |an? |my )?(?:deposit|advance|first|part|half)/i.test(l.s))) return;
  lines.forEach((l, i) => {
    const here = sumTexts(l.s).filter(x => !NOT_MONEY.test(l.s.slice(x.at + x.text.length)) && !(YEAR.test(x.text.replace(/,$/, "")) && (pattern(`(?:${NAME})\\.?,?\\s*$`, "iu").test(l.s.slice(0, x.at)) || !/budget|बजट|బడ్జెట్/iu.test(l.s.slice(Math.max(0, x.at - 16), x.at)))));
    // "₹85,000 instead of ₹55,000" has its own rule, and so has "that is the deposit only".
    const total = here.length > 1 && REST.test(l.s);
    here.forEach((x, k) => {
      // The words that belong to this amount: up to the one before, and up to the one after it.
      const from = k ? here[k - 1].at + here[k - 1].text.length : 0, to = k + 1 < here.length ? here[k + 1].at : l.s.length;
      let before = l.s.slice(from, x.at), after = l.s.slice(x.at + x.text.length, to); const own = clauses({ at: 0, s: before + "\u0001" + after }).find(c => c.s.includes("\u0001"))?.s.split("\u0001"); if (own) [before, after] = own;
      const named = /(?:budget|बजट|బడ్జెట్\S*|total|कुल|మొత్తం|limit|ceiling)\s*(?:is|hai|of|for \w+|ka|का|:|-|=|will be|only|sirf)*\s*(?:₹|rs\.?|inr)?\s*$/iu.test(before) || /^\s*(?:in total|total|in all|altogether|(?:ka\s+)?budget)/i.test(after);
      const aside = !named && (ASIDE.test(k && here[k - 1] && !/[,;]/.test(l.s.slice(from, x.at)) ? before : before) || ASIDE.test(after)) || total && k > 0;
      sums.push({ text: x.text, at: l.at + x.at, end: l.at + x.at + x.text.length, n: sumOf(x.text), role: aside ? "aside" : SAYS.test(before + " " + after) && !NEWER.test(before + " " + after) ? "claim" : "budget", line: i, newer: NEWER.test(before + " " + after), asBudget: named || WHOLE.test(l.s), named });
    });
    const last = sums[sums.length - 1];
    if (last && !here.length && last.line === i - 1 && last.role === "budget" && TOO_MUCH.test(l.s) && MUCH.test(l.s) && /(?<![\p{L}\p{M}])(?:that|this|it|budget|itn[aei]|ye|yeh|idi|adi|यह|ये|इतन\S*|बजट|ఇది|అది|బడ్జెట్\S*)(?![\p{L}\p{M}])/iu.test(l.s) && !/\b(?:old|last|previous|other|first)\b/i.test(l.s) && !LABELS.some(([, re]) => re.test(l.s))) { last.role = "taken"; takenAt.push(l.at); return; }
    const cue = l.s.match(TAKEN) ?? (last && here.length && sums[sums.length - here.length].role === "budget" && sums.length > here.length && here[0].at <= (l.s.match(NO_SUM)?.[0].length ?? -1) + 1 && sumOf(here[0].text) * 4 >= sums[sums.length - here.length - 1].n && !/^\s*(?:of|from|goes|is for)\b/i.test(l.s.slice(here[0].at + here[0].text.length)) ? l.s.match(NO_SUM) : null); if (!cue || !cue[0].trim() || OTHER_THING.test(l.s)) return;
    // "Forget the blog" is not about money: the words have to stand with an amount, or alone.
    const cut = l.at + cue.index!, before = sums.filter(s => s.role === "budget" && s.end <= cut && (s.line === i || s.line === i - 1 || s.line === i - 2 && !here.length));
    if (!before.length || LABELS.some(([, re]) => re.test(l.s))) return;
    // "Sorry, my mistake, 24k": what comes after the words is the new one.
    if (before.some(s => s.line === i) && !here.some(x => l.at + x.at > cut) && !lines[i + 1]) { /* taken back, nothing new */ }
    for (const s of before) s.role = "taken"; takenAt.push(cut);
  });
  // A smaller amount that is paid now, next to a whole one, is a part of it.
  for (const s of sums) { const c = clauses({ at: lines[s.line].at, s: lines[s.line].s }).find(x => s.at >= x.at && s.at < x.at + x.s.length); if (s.role === "budget" && !s.named && c && PART_NOW.test(c.s) && PAYS.test(c.s) && sums.some(o => o !== s && o.role === "budget" && o.asBudget && o.n >= 2 * s.n) && !ONLY.test(c.s)) s.role = "aside"; }
  return { sums, takenAt };
}
/** Every amount with what it is for. */
export const sumsSaid = (text: string) => amountsIn(text)?.sums ?? [];
/** What the budget is after every amount got its role. Nothing comes back when the message gives no reason to doubt the rules before. */
export function settleSum(text: string): SumSaid | undefined {
  const found = amountsIn(text); if (!found) return; const { sums, takenAt } = found;
  const live = sums.filter(s => s.role === "budget"), kinds = new Set(live.map(s => s.n)), last = live[live.length - 1], taken = sums.filter(s => s.role === "taken");
  if (taken.length) {
    const later = live.filter(s => s.at > takenAt[takenAt.length - 1] || s.asBudget), ns = new Set(later.map(s => s.n)), one = later[later.length - 1];
    if ((ns.size === 1 || ns.size > 1 && one.newer && one.line > later[0].line) && !unsureSum(text, one.at, one.end)) return { is: "one", text: one.text, at: one.at, len: one.end - one.at, was: taken[taken.length - 1].text };
    const t = taken[taken.length - 1]; return ns.size > 1 ? { is: "two", at: later[0].at, len: one.end - later[0].at, all: later.map(s => s.text), why: "" } : { is: "none", at: t.at, len: t.end - t.at, why: "The client took this amount back and did not name a new one. Ask what they can spend now." };
  }
  const claim = sums.find(s => s.role === "claim" && live.length > 0 && !kinds.has(s.n));
  if (claim && kinds.size === 1 && last.asBudget) return { is: "two", at: last.at, len: last.end - last.at, all: [last.text, claim.text], why: `The client names ${last.text}, and somebody else says ${claim.text}. Ask which one counts.` };
  // "Budget 24k. Budget 31k.": two of them in one message, and no word that one replaces the other.
  const two = live.filter(s => s.named), between = two.length > 1 ? text.slice(two[0].end, last.end) : "";
  if (kinds.size > 1 && two.length === live.length && !between.includes("\n\n") && !live.some(s => s.newer) && !correctedIn(between)) return { is: "two", at: two[0].at, len: last.end - two[0].at, all: [...new Set(live.map(s => s.text))], why: "" };
  if (kinds.size === 1 && last.asBudget && sums.some(s => s.role === "aside") && !unsureSum(text, last.at, last.end)) return { is: "one", text: last.text, at: last.at, len: last.end - last.at };
  if (kinds.size === 2 && last.newer && live.some(s => s.asBudget) && live.filter(s => s.n === last.n).length === 1 && !unsureSum(text, last.at, last.end)) return { is: "one", text: last.text, at: last.at, len: last.end - last.at, was: live[0].text };
}

/* ------------------------------------------------------------------- days */

const MONTH: [string, string][] = [["January", "jan(?:uary)?|जनवरी|జనవరి"], ["February", "feb(?:ruary)?|फरवरी|फ़रवरी|ఫిబ్రవరి"], ["March", "mar(?:ch)?|मार्च|మార్చి|మార్చ్"], ["April", "apr(?:il)?|अप्रैल|ఏప్రిల్"], ["May", "may|मई|మే"], ["June", "june?|जून|జూన్"], ["July", "july?|जुलाई|జూలై|జులై"], ["August", "aug(?:ust)?|अगस्त|ఆగస్టు|ఆగస్ట్"], ["September", "sept?(?:ember)?|सितंबर|सितम्बर|సెప్టెంబర్|సెప్టెంబరు"], ["October", "oct(?:ober)?|अक्टूबर|अक्तूबर|అక్టోబర్|అక్టోబరు"], ["November", "nov(?:ember)?|नवंबर|नवम्बर|నవంబర్|నవంబరు"], ["December", "dec(?:ember)?|दिसंबर|दिसम्बर|డిసెంబర్|డిసెంబరు"]];
const NAME = MONTH.map(([, m]) => m).join("|"), DAY = "(?<![\\d.,/])(?:0?[1-9]|[12]\\d|3[01])(?!\\d|[.,/]\\d)";
export const DATE = new RegExp(`(?<d1>${DAY})(?:st|nd|rd|th)?\\s+(?:of\\s+)?${S}(?<m1>${NAME})${E}(?:,?\\s+20\\d\\d)?|${S}(?<m2>${NAME})${E}\\.?\\s+(?<d2>${DAY})(?:st|nd|rd|th)?(?:,?\\s+20\\d\\d)?`, "giu");
const BY = words("by", "before", "until", "till", "latest", "due", "deadline", "within", "need(?:ed)?", "want(?:ed)?", "ready", "live", "finish\\w*", "deliver\\w*", "complet\\w*", "done", "final", "tak", "se pehle", "se pahle", "lopu", "lopala", "loga", "kalla", "nataki", "varaku", "तक", "से पहले", "फाइनल", "డెలివరీ", "లోపు", "లోపల", "లోగా", "కల్లా", "నాటికి", "వరకు", "ఫైనల్", "ముందు");
const STEP = words("(?:first |rough |1st )?drafts?", "mock ?ups?", "samples?", "photos?", "pictures?", "text", "content", "rates?", "price", "opening", "inauguration", "(?:shop|store|dukaan|dukan|cafe|office|branch) (?:khul\\w*|opens?|will open|terustu\\w*)", "(?:दुकान|शॉप|कैफे|ऑफिस) खुल\\S*", "expir\\w*", "ड्राफ्ट", "ड्राफ़्ट", "फोटो", "रेट", "कीमत", "सैंपल", "उद्घाटन", `డ్రాఫ్ట్${T}`, `ఫోటో${T}`, `రేటు${T}`, `ధర${T}`, `ప్రారంభోత్సవ${T}`, `శాంపిల్${T}`);
const WORK = words("web ?sites?", "sites?", "app", "logo", "store", "shop", "project", "work", "everything", "it", "launch\\w*", "deliver\\w*", "final", "kaam", "pani", "वेबसाइट", "साइट", "ऐप", "लोगो", "काम", "फाइनल", `వెబ్${Z}\\s?సైట్${T}`, `సైట్${T}`, `యాప్${T}`, `లోగో${T}`, "పని", "ఫైనల్");
const PERHAPS = words("may ?be", "perhaps", "probably", "possibly", "might", "tentative\\w*", "not (?:yet )?(?:sure|certain|fixed|final|confirmed|decided)", "roughly", "shayad", "pakka nahi+n?", "bahusha", "confirm (?:kaa?du|kaaledu|kaledu|nahi+n?)", "शायद", "पक्का नहीं", "तय नहीं", "బహుశా", `ఖచ్చితంగా తెలి${T}`, "ఖరారు కాలేదు");
const MOVED = words("instead", "make it", "make that", "chang\\w*", "mov(?:e|ed)", "shift\\w*", "push\\w*", "postpon\\w*", "prepon\\w*", "extend\\w*", "earlier", "now", "actually", "sorry", "correction", "rather", "revised?", "new (?:date|day|deadline|one)", "(?:nay[ai]|nai|kotha|kottha) (?:date|tare?e?kh|tedi|thedi|deadline)", "(?:नई|नयी) (?:तारीख|डेट|डेडलाइन)", "కొత్త (?:తేదీ|డేట్|డెడ్‌?లైన్)", "scratch", "forget", "ignore",
  "ab", "badal\\w*", "badl\\w*", "aage", "maaf", "ippudu", "march(?:u|and\\w*|al\\w*|esa\\w*|ey\\w*)", "अब", "बदल\\S*", "आगे", "माफ़?", "सॉरी", "गलती\\S*", "ఇప్పుడు", `మార్(?:చు|చం|చా|చే)${T}`, "సారీ", `పొడిగి${T}`);
/** "No, 19 March": the no is about the day before it, and nothing else stands in it. */
const NO_DAY = /^\s*(?:(?:oh|sorry|arre|are)[\s,]+)?(?:no|nope|nah|nahi+n?|nai|ka+d(?:h?u)|नहीं|नही|కాదు)\s*(?:$|[,–-]|(?=\d))/iu;
/** Is there a word of correction between the two days? One that belongs to something else ("add login now") does not count. */
const correctedIn = (between: string) => sentences(between).some((l, i, all) => i === all.length - 1 ? MOVED.test(l.s) || NO_DAY.test(l.s) : i > 0 && l.s.trim().split(/\s+/).length < 6 && !LABELS.some(([, re]) => re.test(l.s)) && (MOVED.test(l.s) || NO_DAY.test(l.s)));
const AND = new RegExp(`${S}(?:and|then|so|aur|phir|isliye|kabatti|mariyu|और|फिर|మరియు)${E}`, "iu");
/** The client brings something on that day. */
const GIVES = new RegExp(`${S}(?:i|we|my \\w+|our \\w+)(?:['’]ll| will| can)?\\s+(?:share|send|give|provide|supply|upload|bring|mail)${E}|${S}(?:photos?|pictures?|menu|text|content|logo|files?|videos?)\\b[^.,;]{0,24}\\b(?:come|reach|arrive|be (?:sent|shared|ready))${E}`, "iu");
/** "The photos edited by 4 April": here the material is the work. */
const MADE = words("edited", "designed", "retouched", "printed", "written", "translated", "cleaned", "edit", "एडिट", `ఎడిట్${T}`);
/** "5 July instead of 8 July": the second one is the old day. */
const INSTEAD = /\b(?:instead of|rather than|not(?: on| by)?)\s+(?:the\s+)?$/i;
/** Somebody is not there until a day. */
const AWAY = words("away", "out of (?:town|station|office)", "on (?:leave|holiday|vacation)", "travell?ing", "abroad", "closed", "busy", "not (?:here|available|in town)", "bahar", "chhutti", "band", "baahar", "oorl?lo", "selavu\\w*", "बाहर", "छुट्टी", "बंद", "ఊళ్లో", "ఊరిలో", `సెలవు${T}`, "బయట", `మూసి${T}`);
/** "17 June kar dijiye": only a new day and "make it". */
const MAKE_IT = new RegExp(`^\\s*(?:(?:usko|use|isko|ise|daanni|dani|please|plz|इसे|उसे|दीन्नि|దాన్ని|దీన్ని)\\s+)?(?:to\\s+|ko\\s+|ki\\s+|को\\s+|కి\\s+)?(?:kar\\s*(?:do|dijiye|dena|de|dein)|ch(?:e|ey)y?and\\w*|cheyyi|chesey\\w*|kar\\w*|कर\\s*(?:दो|दीजिए|दें|देना)|करो|చేయండి|చేసేయండి|చేయి|పెట్టండి)\\s*(?:please|plz|na|ji|जी)?\\s*$`, "iu");
const NEW_DAY = words("new (?:date|day|deadline)", "(?:nay[ai]|nai|kotha|kottha) (?:date|tare?e?kh|tedi|thedi|deadline)", "(?:नई|नयी) (?:तारीख|डेट|डेडलाइन)", "కొత్త (?:తేదీ|డేట్|డెడ్‌?లైన్)");
/** "The old site goes offline on 31 December." */
const OLD_SITE = words("(?:old|existing|current|purani|puraani|paa?tha|paata) (?:web ?site|site|app)", "पुरानी (?:वेबसाइट|साइट)", `పాత (?:వెబ్${Z}\\s?సైట్|సైట్)${T}`);
interface DaySaid { key: string; at: number; len: number; role: "due" | "step" | "perhaps"; work: boolean; /** "Make it" stands right with it. */ set: boolean; /** Called the new day. */ moved: boolean; block: number }
const keyOf = (m: RegExpMatchArray) => { const g = m.groups!, name = (g.m1 ?? g.m2).toLowerCase(); return `${+(g.d1 ?? g.d2)} ${MONTH.find(([, r]) => new RegExp(`^(?:${r})$`, "iu").test(name))![0]}`; };
export const dayKey = (s: string) => { const m = [...s.matchAll(DATE)][0]; return m && keyOf(m); };
export type DayPicked = { is: "one"; day: DaySaid; all: DaySaid[]; /** It replaced an earlier one. */ corrected?: boolean } | { is: "two"; days: DaySaid[] } | undefined;
const EARLY = words("(?:first |rough |1st )?drafts?", "mock ?ups?", "samples?", "wire ?frames?", "previews?", "demos?", "prototypes?", "ड्राफ्ट", "ड्राफ़्ट", "सैंपल", "डेमो", `డ్రాఫ్ట్${T}`, `శాంపిల్${T}`, `డెమో${T}`), FINISHED = words("final", "finished", "complete[d]?", "full", "whole", "delivery", "deliver", "launch", "live", "फाइनल", "पूर[ाी]", "లైవ్", "ఫైనల్", "పూర్తి");
/** "Show the website sample on 4 July, final website by 19 July": the first day of two in one sentence is only for a step. Its place in the sentence comes back. */
export function stepFirst(line: string): number | undefined {
  const ds = [...line.matchAll(DATE)]; if (ds.length !== 2 || keyOf(ds[0]) === keyOf(ds[1])) return;
  const first = line.slice(0, ds[1].index), between = line.slice(ds[0].index! + ds[0][0].length, ds[1].index), end = line.slice(ds[1].index! + ds[1][0].length);
  return EARLY.test(first) && !EARLY.test(end) && !FINISHED.test(line.slice(0, ds[0].index)) && FINISHED.test(between + " " + end) ? ds[0].index : undefined;
}
/** Every day with what it is for. */
export const settledDays = lastOne(readDays);
function readDays(text: string): DaySaid[] {
  const all: DaySaid[] = [];
  for (const l of sentences(text)) { const early = stepFirst(l.s); for (const c of clauses(l)) {
    const here = [...c.s.matchAll(DATE)];
    here.forEach((m, k) => {
      const from = k ? here[k - 1].index! + here[k - 1][0].length : 0, to = k + 1 < here.length ? here[k + 1].index! : c.s.length, before = c.s.slice(from, m.index).split(AND).pop()!, after = c.s.slice(m.index! + m[0].length, to).split(AND)[0], own = before + " " + after;
      const work = WORK.test(own), step = early !== undefined && l.at + early === c.at + m.index! || aroundWork(before, after) || STEP.test(own) && !WORK.test(own) && !MADE.test(own) || GIVES.test(own) || OLD_SITE.test(own) || AWAY.test(own) && !/web ?site|\bsite\b|\bapp\b|launch|deliver|project|वेबसाइट|साइट|వెబ్|సైట్/iu.test(own), due = BY.test(own) || all.some(d => d.role === "due") && !/\p{L}/u.test(before) && MAKE_IT.test(after) || all.some(d => d.role === "due") && (NO_DAY.test(l.s) || MOVED.test(own));
      if (!due && !step || INSTEAD.test(c.s.slice(0, m.index))) return;
      all.push({ key: keyOf(m), at: c.at + m.index!, len: m[0].length, set: !/\p{L}/u.test(before) && MAKE_IT.test(after), moved: NEW_DAY.test(own), role: step ? "step" : PERHAPS.test(l.s) ? "perhaps" : "due", work, block: text.slice(0, c.at).split("\n\n").length });
    });
  } }
  return all;
}
/**
 * Which of the named days is the one for the work. Two of them without a correction are a question, in every language.
 * `known` are days that already have another purpose, such as a draft or an event.
 */
export function settleDay(text: string, known: string[] = []): DayPicked {
  const all = settledDays(text).map(d => (known.includes(d.key) ? { ...d, role: "step" as const } : d)), due = all.filter(d => d.role === "due"), last = due[due.length - 1]; if (!last) return;
  const others = due.filter(d => d.key !== last.key);
  if (!others.length) return { is: "one", day: last, all };
  // The client corrected the day somewhere after the first one.
  const first = due.findIndex(d => d.key !== last.key), said = text.slice(due[first].at + due[first].len, last.at + last.len);
  if (last.set || correctedIn(said + text.slice(last.at + last.len).match(/^[^.?!।\n]*/)![0])) return { is: "one", day: last, all, corrected: true };
  return due.every(d => d.block === last.block) && due.every(d => d.work) ? { is: "two", days: due } : undefined;
}

/* --------------------------------------------------------------- features */

type Is = Decision["is"];
const list = (is: Is, ...xs: string[]) => [is, xs.join("|")] as const;
/** Hindi, Telugu and mixed typing: the word that decides stands behind the feature. The first list that fits wins, so "nahi chahiye" is read before "chahiye". */
const AFTER = [
  list("yes", "(?:hata\\w*|nikaa?l\\w*|t(?:h)?(?:ee|i|e)s(?:e|i)y\\w*)\\s+(?:mat|na|nahi+n?|vaddh?u)", "(?:हटा\\S*|निकाल\\S*)\\s+(?:मत|नहीं)", `తీ(?:సే|సె|సి|య)${T}\\s+వద్దు`, `తీసేయక${T}`, "t(?:ee|i|e)s(?:e|i)yak\\w*"),
  list("yes", "ha+n?(?=\\s*(?:$|[,;]))", "avunu(?=\\s*(?:$|[,;]))", "हां(?=\\s*(?:$|[,;]))", "हाँ(?=\\s*(?:$|[,;]))", "అవును(?=\\s*(?:$|[,;]))"),
  list("no", "nahi+n?(?=\\s*$)", "नहीं(?=\\s*$)", "కాదు(?=\\s*$)", "ka+dh?u(?=\\s*$)"),
  list("later", "(?:baad|bad)\\s+(?:mein|me|mei)\\s+(?:dekh\\w*|kar\\w*|jod\\w*|lag\\w*|daal\\w*|add\\w*)", "बाद में (?:देख\\S*|कर\\S*|जोड़\\S*|जोड़\\S*|लगा\\S*|डाल\\S*)", "t(?:a|h)?ruva?tha?a?\\s+(?:ched\\w*|pedd?\\w*|chudd?\\w*)", `(?:తర్వాత|తరువాత)\\s+(?:చేద్|పెడ్|పెట్|చూద్)${T}`),
  list("no", "(?:nahi+n?|nai|mat)\\s+(?:cha+h?iy?ey?|chaiye|chahie|daa?l\\w*|rakh\\w*|lag\\w*|kar\\w*|bana\\w*|jod\\w*)", "(?:ki\\s+)?(?:zaroorat|zarurat|jarurat|jaroorat)\\s+(?:nahi+n?|nai)(?:\\s+hai)?", "hata\\s?(?:o|do|dena|den|de|dijiye|diya|diye|di)(?:\\s+(?:the|tha|thi|hai))?", "nikaa?l\\s?(?:o|do|dena|den|dijiye|diya|diye)", "vadd?h?u", "voddh?u", "t(?:h)?(?:ee|i|e)s(?:e|i)y\\w*", "t(?:h)?(?:ee|i|e)se?s\\w*", "akkar\\w*\\s*le\\w*", "avasaram\\s+le\\w*", "chh?o[dr]\\s?(?:ke|kar|do)", "ke\\s+(?:bina|alawa|siwa)", "tappa",
    "(?:नहीं|मत)\\s+(?:चाहिए|चाहिये|डाल\\S*|रख\\S*|लगा\\S*|बना\\S*|जोड़\\S*)", "(?:की\\s+)?(?:जरूरत|ज़रूरत|ज़रूरत)\\s+नहीं(?:\\s+है)?", "हटा\\s?(?:ओ|दो|दें|देना|दीजिए|दिया|दिए|इए|ना)?(?:\\s+(?:थे|था|है))?", "निकाल(?:ो|\\s(?:दो|दें|देना|दीजिए|दिया))", "(?:को\\s+)?छोड़\\s?कर", "(?:को\\s+)?छोड़\\s?कर", "के (?:बिना|अलावा|सिवा)", "नहीं", "नामंजूर\\S*",
    `వద్దు${T}`, `తీ(?:సే|సె|సి)${T}`, `తొలగించ${T}`, "అవసరం\\s+లేదు", "అక్కర్లేదు", "అక్కర\\s+లేదు", `తప్ప`, `లేకుండా`),
  list("yes", "cha+h?iy?ey?", "chaiye", "chahie", "rakh(?:o|na|iye|ein|en|do)?(?:\\s+do)?", "reh?n[ei]\\s+(?:do|dena|dijiye|cha+h?iy?ey?)", "rahne\\s+do", "rahe(?:ga|gi)?", "daa?l(?:o|na|iye|\\s?do|\\s?dena|\\s?dijiye)", "lagao", "laga\\s?(?:do|na|dena|iye)", "bana(?:o|na|iye|\\s?do)", "jod(?:o|na|iye|\\s?do)", "za?ro+ri", "jaro+ri", "pakka", "ka+[vw]a+l(?:i+|ata|anta)", "pett(?:u|and\\w*|ali)", "undali", "undani\\w*", "undaa?li", "un(?:ch|c)and\\w*", "unchu", "ches(?:ey)?(?:and\\w*|i)", "cheyand\\w*", "mukhyam\\w*", "tappanisari\\w*",
    "चाहिए", "चाहिये", "रख(?:ो|ना|िए|ें|\\s(?:दो|दें|दीजिए))", "रहन[ेी]\\s+(?:दो|दें|दीजिए|चाहिए)", "रहे(?:गा|गी)?", "डाल(?:ो|ना|िए|िये|\\s?(?:दो|दें|देना|दीजिए))", "लगा(?:ओ|ना|इए|\\s?(?:दो|दें|दीजिए))", "बना(?:ओ|ना|इए|\\s?(?:दो|दें|दीजिए))", "जोड़?़?(?:ो|ना|िए|\\s?(?:दो|दें|दीजिए))", "जोड़(?:ो|ना|िए|\\s?(?:दो|दें|दीजिए))", "ज़?़?रूरी", "ज़रूरी", "ज़?़?रूर", "ज़रूर", "पक्का",
    `కావాల(?:ి|ట|ంట)${T}`, `పెట్టు`, `పెట్టండి`, `పెట్టాలి`, `ఉండాలి`, `ఉండని${T}`, `ఉంచ(?:ండి|ు)`, `చేర్చండి`, `చేయండి`, `చేసేయండి`, `ముఖ్యం`, `తప్పనిసరి${T}`, `తప్పకుండా`),
] as const;
/** English: the word in front of the feature decides, or what is said right behind it. */
const ART = "(?:\\s+(?:the|that|this|our|my|a|an|any|online|to|also))*";
const FRONT = [
  list("yes", "(?:do\\s?n['’]?t|do not|never)\\s+(?:forget|drop|remove|skip|cut|lose|delete|ditch|scrap|leave out)"),
  list("no", "(?:do\\s?n['’]?t|do not)\\s+(?:need|want|add|include|require|keep|put)", "drop(?:ping)?", "remove", "skip", "ditch", "leave out", "leave off", "take out", "take off", "cut(?: out)?", "lose", "scrap", "exclude", "omit", "delete", "get rid of", "kill", "forget(?: about)?", "without", "except(?: for| the)?", "minus", "not(?=\\s+(?:the|a|an|any|our)\\b)", "no"),
  list("yes", "keep(?!\\s+\\w+ing\\b)", "add", "include", "bring back", "restore", "reinstate", "retain", "put (?:back|in)", "(?:i|we) (?:still )?(?:want|need)"),
] as const;
const BE = "(?:\\s+(?:page|section|part|feature|option|idea|is|are|was|has|have|had|must|should|would|will|can|be|been|to|now|still|also|definitely|just|only|please|a))*\\s+";
const BACK = [
  list("open", "optional", "nice to have", "undecided", "(?:a )?maybe", "not sure"),
  list("no", "goes(?! (?:on|in|live|ahead))", "go(?! (?:on|in|live|ahead))", "(?:out|off|gone)(?=\\s*(?:$|[,;]|and\\b|please\\b|for now\\b|now\\b|this time\\b))", "dropped", "removed", "cancelled", "not(?=\\s*$)", "not (?:needed|required|wanted|necessary|worth it)", "unnecessary"),
  list("yes", "stays?", "remains?", "in(?=\\s*(?:$|[,;]|and\\b|please\\b|for now\\b|now\\b|this time\\b))", "back(?: on| in)?(?=\\s*(?:$|[,;]|and\\b|please\\b|for now\\b|now\\b|this time\\b))", "(?:a )?must(?:[- ]have)?", "essential", "for sure", "required", "needed", "we (?:both|all) want", "fixed", "decided", "settled", "final", "mandatory", "compulsory", "important", "(?:a )?(?:(?:definite|clear|big|sure|firm) )?yes", "either way", "regardless", "in any case", "anyway", "goes? ahead", "approved"),
] as const;
/** It hangs on something that has not happened yet. */
const HANGS = new RegExp(`${S}(?:(?:ha+n|permission|manzoori|manjoori|ijazat|anumati|ok(?:ay)?)\\s+(?:abhi\\s+(?:tak\\s+)?)?(?:nahi+n?|nai)\\s+(?:d[ie]\\w*|mil\\w*|aa?y\\w*|bol\\w*|kah\\w*)|ok(?:ay)?\\s+(?:inka\\s+)?(?:chepp?a?le\\w*|anale\\w*|ivva?le\\w*|ra?a?le\\w*)|(?:मंजूरी|अनुमति|इजाजत|हां|हाँ|ओके)\\s+(?:अभी\\s+(?:तक\\s+)?)?नहीं\\s+(?:दी|दिया|मिली|मिला|आई|बोल\\S*|कह\\S*)|(?:ఓకే|సరే|అనుమతి|పర్మిషన్)\\s+(?:ఇంకా\\s+)?(?:చెప్పలే|అనలే|ఇవ్వలే|రాలే)${T}|if|unless|once|until|depends? (?:up)?on|depending on|subject to|provided|as long as|waiting (?:for|on)|awaiting|pending|(?:needs?|must|has to|have to)\\b[^.?!,;]{0,24}\\b(?:agree|approve|ok(?:ay)?|permission|sign off|check|decide)|agar|yadi|bach(?:e|enge|a|egi)\\s+to?h?|to?h?\\s+hi|tabhi|ke baad(?:\\s+hi)?|po?och(?:na|ni|kar|ke)|puch(?:na|kar|ke)|(?:ha+n|permission|manzoori)\\s+(?:abhi\\s+)?baa?ki|(?:migil\\w*|mig\\w*|un|avut\\w*|kudir\\w*|\\p{L}*kun)(?:ite|i?the|te)(?:ne)?|\\p{L}{2,}(?:iste|isthe|esthe|este)(?:ne)?|(?:ichh?|cheppi|oppukunn?|vachh?)aa?ka?a?(?:ka)?(?:e|ne)?|oppuko\\s?le?du|adagali|adigi|अगर|यदि|तो\\s+(?:ही|भी)|तभी|के\\s+बाद(?:\\s+ही)?|पूछ(?:ना|कर|के)\\S*|(?:हां|हाँ|मंजूरी|अनुमति)\\s+(?:अभी\\s+)?बाकी|ఒకవేళ|[\\p{L}\\p{M}\\u200b-\\u200d]+(?:ితే|స్తే|ిస్తే)(?:నే)?|[\\p{L}\\p{M}\\u200b-\\u200d]+(?:ాకే|ాకనే|ిన తర్వాత)|ఒప్పుకోలేదు|అడగాలి|అడిగి)${E}`, "giu");
/** A yes from somebody who had to say it, and it has been given. */
const GIVEN = new RegExp(`${S}(?:(?:gave|given|give|got|have|has|received)\\b[^.?!,;]{0,30}\\b(?:thumbs[- ]up|green light|go[- ]ahead|blessing|nod|approval|permission|ok(?:ay)?|consent|clearance)|(?:is|are|was) (?:happy|fine|okay|ok|good) with|(?:has|have|had) (?:agreed|consented|said yes) to|(?:agreed|said yes) to|(?:is|are|am|was|were) (?:all )?in favou?r of|ha+n\\s+(?:kar|bol|keh|kah)\\s*(?:di\\w*|gay\\w*|chuk\\w*)|(?:permission|manzoori|ijazat|anumati)\\s+(?:de|mil|aa)\\s*(?:di\\w*|gay\\w*|gai|chuk\\w*)|maan\\s+(?:gay\\w*|liya)|pass\\s+ho\\s+ga\\w+|sare\\s+an(?:di|naru|nadu)|ok(?:ay)?\\s+(?:chepp?(?:aru|adu|indi|ina\\w*)|bol\\s*(?:di\\w*)|kar\\s*di\\w*|ayi\\w*|ayyi\\w*|an(?:di|naru|nadu))|oppukun(?:di|naru|nadu)|nach+in(?:di|dhi)|हा[ंँ]\\s+(?:कर|कह|बोल)\\s*(?:दी|दिया|चुक\\S*)|हामी\\s+भर\\s*(?:दी|ी)|(?:अनुमति|मंजूरी|इजाजत)\\s+(?:दे|मिल|आ)\\s*(?:दी|गई|गयी|चुक\\S*)|से\\s+खुश\\s+ह\\S*|पास\\s+हो\\s+ग\\S+|मंजूर\\s+(?:हु\\S*|है|कर\\s+\\S+)|మంజూరు\\s+(?:అయి|చేశ)${T}|సరే\\s+(?:అంది|అన్నా${T})|(?:ఓకే|సరే)\\s+(?:చెప్పా|చెప్పిం)${T}|ఓకే\\s+(?:అంది|అన్నా${T}|అయి${T}|అయ్యి${T})|ఒప్పుకు(?:ంది|న్నా${T})|(?:అనుమతి|పర్మిషన్)\\s+(?:ఇచ్చా${T}|ఇచ్చింది|వచ్చి${T})|నచ్చింది|ఆమోదించా${T})${E}`, "giu");
const NOT_YET = words("not", "n['’]t", "yet to", "nahi+n?", "inka", "abhi tak", "नहीं", "अभी तक", "ఇంకా", "కాలేదు", "లేదు");
const THINKS = new RegExp(`${S}(?:jaldi\\s+nahi+n?|जल्दी\\s+नहीं|తొందర\\s+లేదు|optional|soch\\s*(?:kar|ke|rahe?|raha)?\\s*(?:bata\\w*|hai\\w*)?|alochin\\w*|alochis\\w*|सोच(?:कर|\\s+रहे|\\s+के)?|ఆలోచి${T})${E}`, "giu");
const INDIC = new RegExp(`[\\u0900-\\u0d7f]|${S}(?:${AFTER.map(([, r]) => r).join("|")}|hai|hain|aur|lekin|mein|ki|ka|ke|ne|ko|ho|ab|andi|bhai|kani|kuda|mariyu|lo|abhi)${E}`, "iu");
export const USES = words("customers?", "users?", "members?", "visitors?", "guests?", "patients?", "students?", "people", "they", "ग्राहक", "लोग", "कस्टमर", "यूज़र", "यूजर", `కస్టమర్${T}`, `యూజర్${T}`, `మెంబర్${T}`);
const THEIRS = words("competitors?", "cousin", "friend['’]?s?", "neighbou?r['’]?s?", "old (?:site|website|app)", "other (?:sites?|shops?|websites?)", "जैसा", "जैसी", "jaisa", "jaisi", "like");
const AGAIN = words("back(?! and forth)", "again", "restore", "reinstate", "undo", "wapas", "vapas", "waapas", "phir\\s*(?:se)?", "fir\\s*se", "dobara", "malli", "mall[iy]?", "malla", "tirigi", "वापस", "वापिस", "फिर\\s*से", "दोबारा", "మళ్లీ", "మళ్ళీ", "తిరిగి");
const EVERY = words("both", "all", "them", "these", "those", "everything", "dono", "dono ko", "sab", "rendu", "rendoo", "anni", "दोनों", "सब", "రెండూ", "రెండు", "అన్నీ"), ONLY_ONE = words("one(?: of)?", "ek", "oka\\w*", "एक", `ఒక${T}`);
interface Bit { at: number; end: number; kind: "F" | "S" | "H" | "G" | "C"; label?: string; is?: Is }
export const LABELS = NAMES.filter(([n]) => n !== "Admin dashboard" && n !== "Chat" && n !== "Notifications");
const WHOLE_NAME = LABELS.map(([n, re]) => [n, new RegExp(`${S}(?:${re.source})(?![a-z0-9])`, "iu")] as const);
/** Each feature with the decision from its own part of the sentence. */
export function settleWork(text: string, sure: Decision[]): Decision[] {
  const said: Decision[] = [], parts = sentences(text), inPart = parts.map(p => WHOLE_NAME.filter(([, re]) => re.test(p.s)).map(([n]) => n));
  for (const [nth, l] of parts.entries()) {
    const about = inPart[nth], one = (is: Is, by: Decision["by"]) => { const re = LABELS.find(([n]) => n === about[0])![1], m = l.s.match(re)!; said.push({ label: about[0], is, at: l.at + m.index!, len: m[0].length, mention: l.at + m.index!, by }); };
    if (about.length === 1) {
      // "What does a blog cost?" is not an order, when the blog comes up nowhere else.
      if (text[l.at + l.s.length] === "?" && COSTS.test(l.s) && !inPart.some((n, i) => i !== nth && n.includes(about[0]))) { one("open", "pending"); continue; }
      // "I was going to ask for a login, but leave it."
      const once = l.s.match(ONCE); if (once && LET_GO.test(l.s.slice(once.index! + once[0].length))) { one("no", "pair"); continue; }
      // "My partner wants a blog, I have not thought about it."
      if (NO_IDEA.test(l.s)) { one("open", "pending"); continue; }
    }
    if (l.s.length > 320 || THEIRS.test(l.s) || USES.test(l.s) || SWAP.test(l.s) || text[l.at + l.s.length] === "?") continue;
    const bits: Bit[] = [], put = (kind: Bit["kind"], re: RegExp, more: Partial<Bit> = {}) => { for (const m of l.s.matchAll(pattern(re.source, "giu"))) { const at = m.index!, end = at + m[0].length; if (!bits.some(b => at < b.end && end > b.at)) bits.push({ at, end, kind, ...more }); } };
    if (!about.length && !AGAIN.test(l.s) && !/\bback\b/i.test(l.s)) continue;
    for (const [label, re] of WHOLE_NAME) if (about.includes(label)) put("F", re, { label });
    // "Payment after the work" is the client's own money. Only a payment on the website is a feature.
    for (let i = bits.length - 1; i >= 0; i--) if (bits[i].label === "Online payments" && !/online|gateway|ऑनलाइन|ఆన్/iu.test(l.s.slice(bits[i].at, bits[i].end))) bits.splice(i, 1);
    // "Newsletter sign up" is not a login.
    for (let i = bits.length - 1; i >= 0; i--) if (bits[i].label === "User accounts" && /(?:news ?letter|mailing list|e-?mail|event|class|course|trial|webinar)\s+$/i.test(l.s.slice(0, bits[i].at))) bits.splice(i, 1);
    const names = bits.filter(b => b.kind === "F"), indic = INDIC.test(l.s);
    // "Everything except the blog", "blog tappa anni": the one that is named stays out.
    if (names.length && !/\b(?:ready|works?|working|done|fine|finished|good|looks)\b/i.test(l.s)) {
      const m = l.s.match(ALL_BUT) ?? l.s.match(BUT_ALL), out = m ? names.filter(f => (ALL_BUT.test(l.s) ? f.at >= m.index! + m[0].length - 1 : f.end <= m.index! + 2) && !/[,;]/.test(ALL_BUT.test(l.s) ? "" : l.s.slice(f.end, m.index!))) : [];
      if (out.length) { for (const f of out) said.push({ label: f.label!, is: "no", at: l.at + f.at, len: f.end - f.at, mention: l.at + f.at, by: "pair" }); continue; }
    }
    const mine: Decision[] = [];
    if (!names.length) {
      // "Put it back", "phir se laga do": it means what was turned down just before.
      const yes = AGAIN.test(l.s) && !NOT_YET.test(l.s) && (indic ? AFTER.filter(([is]) => is === "yes") : FRONT.filter(([is]) => is === "yes")).some(([, r]) => pattern(`${S}(?:${r})${E}`, "iu").test(l.s));
      if (!yes && !(!indic && /\b(?:put|bring|add|get|wants?|have)\b[^.?!]{0,24}\b(?:back|again)\b/i.test(l.s))) continue;
      const lately = new Map<string, Decision>(); for (const d of [...sure, ...said].filter(d => d.at < l.at).sort((a, b) => a.at - b.at)) lately.set(d.label, d);
      const gone = [...lately.values()].filter(d => d.is === "no" && sentences(text.slice(d.at + d.len, l.at)).length < 2); if (!gone.length) continue;
      const which = gone.length === 1 && !/\bone of (?:them|those|these)\b/i.test(l.s) || EVERY.test(l.s) && !ONLY_ONE.test(l.s) ? "yes" : "open";
      for (const d of gone) said.push({ label: d.label, is: which, at: d.at, len: l.at + l.s.length - d.at, mention: l.at, by: "back" }); continue;
    }
    put("H", HANGS); put("G", GIVEN);
    if (indic) put("S", THINKS, { is: "open" });
    for (const [is, r] of indic ? AFTER : FRONT) put("S", pattern(`${S}(?:${r})${E}`, "iu"), { is });
    if (!indic) for (const [is, r] of BACK) for (const f of names) { const m = l.s.slice(f.end).match(pattern(`^${BE}(?:${r})${E}`, "iu")); if (m && !bits.some(b => b !== f && b.at < f.end + m[0].length && b.end > f.end)) bits.push({ at: f.end, end: f.end + m[0].length, kind: "S", is, label: "behind" }); }
    put("C", pattern(`(?<!\\d),|,(?!\\d)|;|${S}(?:${BUT})${E}`, "iu"));
    bits.sort((a, b) => a.at - b.at);
    const now = new Map<Bit, Is>(); let wait: Bit[] = [], done: Bit[] = [], hold: Is | undefined, verb: Is | undefined, fresh = true;
    bits.forEach((b, i) => {
      const next = bits.slice(i + 1), ahead = next.find(x => x.kind === "F" || x.kind === "C");
      if (b.kind === "C") { if (/\p{L}/u.test(l.s.slice(b.at, b.end))) { verb = undefined; hold = undefined; } else if (!indic && wait.length === 0) verb = undefined; fresh = true; return; }
      if (b.kind === "F") { if (!indic && verb) { now.set(b, hold ? "open" : verb); done = [b]; } else { if (!indic) wait = wait.length && LISTED.test(l.s.slice(wait[wait.length - 1].end, b.at)) ? [...wait, b] : [b]; else wait.push(b); } fresh = false; return; }
      if (b.kind === "S" && !indic && b.label !== "behind") { verb = b.is; wait = []; return; }
      const waits = b.kind === "H" || b.kind === "G" && NOT_YET.test(l.s.slice(Math.max(0, b.at - 24), b.at)), is: Is = waits ? "open" : b.kind === "G" ? "yes" : b.is!;
      if (wait.length) { const say = hold ? "open" : is; for (const f of wait) now.set(f, say); done = wait; wait = []; hold = undefined; return; }
      // "The council gave its blessing for booking": the yes stands in front of its feature.
      if (ahead?.kind === "F" && (waits || b.kind === "G" && !indic)) { if (waits) hold = "open"; else verb = "yes"; return; }
      if (b.label === "behind" && done.length) { for (const f of done) now.set(f, is); return; }
      if (waits || b.is === "open" || b.is === "later") for (const f of done) if (now.get(f) !== "no") now.set(f, is);
    });
    if (hold) for (const f of wait) now.set(f, "open");
    // One thing kept and another dropped in the same sentence: here the parts matter most. "Rehne do" keeps something only next to a no.
    const kept = [...now], others = (f: Bit) => kept.filter(([x]) => x.label !== f.label).map(([, is]) => is);
    for (const [f, is] of kept) {
      const rest = others(f), leave = is === "yes" && LEAVE.test(l.s.slice(f.end, next(bits, f)));
      if (leave && !rest.includes("no")) continue;
      mine.push({ label: f.label!, is, at: l.at + f.at, len: f.end - f.at, mention: l.at + f.at, by: rest.some(x => x !== is) ? "pair" : is === "yes" && (bits.some(b => b.kind === "G") || /^\s+(?:we\s+(?:both|all)\s+want|(?:is|are)\s+(?:fixed|decided|settled|final))\b|^\s+(?:is|are)\s+(?:an?\s+)?(?:definite(?:ly)?|clear|big|sure|firm|absolute)\s+(?:a\s+)?yes\b/i.test(l.s.slice(f.end))) ? "given" : AGAIN.test(l.s) && is === "yes" ? "back" : HAAN.test(l.s.slice(f.end)) ? "pair" : is === "open" && PENDING.test(l.s) ? "pending" : is === "open" && bits.some(b => b.kind === "H" || b.kind === "G") ? "wait" : "alone" });
    }
    said.push(...mine);
  }
  // A decision that stands later in the text wins. In the same sentence the finer rule before this one keeps its word, unless it mixed two parts up.
  const out = new Map(sure.map(d => [d.label, d])), last = new Map<string, Decision>(); for (const d of said) last.set(d.label, d);
  for (const [label, d] of last) { const old = out.get(label); if (!old || d.by !== "alone" && d.mention >= old.mention) out.set(label, d); }
  return [...out.values()];
}
const COSTS = words("cost\\w*", "price", "charge\\w*", "how much", "kitn[aei]", "entha", "enta", "कितना", "कितने", "कितनी", "खर्च", "ఎంత", "ఖర్చు");
const ONCE = words("(?:was|were) (?:going|planning|thinking|about) (?:to|of)", "had (?:thought|planned|wanted)", "thought (?:of|about)", "soch[aei]\\s+th?[aei]", "anukunn?\\w*", "सोच[ाी]\\s+थ[ाी]", `అనుకున్న${T}`);
const LET_GO = words("not worth(?: it)?", "leave it", "let it go", "skip it", "never ?mind", "drop it", "changed my mind", "reh?n[ei]\\s+(?:do|dijiye|de)", "chh?o[dr]\\s*(?:do|dijiye)", "vadd?h?u\\w*", "रहने\\s+(?:दो|दें|दीजिए)", "छोड़?़?\\s*(?:दो|दें|दीजिए)", `వద్దు${T}`, `వదిలే${T}`);
const NO_IDEA = words("(?:not|n['’]t) (?:yet )?(?:thought|decided|convinced|made up)(?: \\w+)*", "(?:maine|humne|hamne)?\\s*(?:abhi\\s+)?(?:soch[aei]|decide|tay|socha hi)\\s+(?:nahi+n?|nai)", "(?:nahi+n?|nai)\\s+soch[aei]", "सोचा\\s+(?:ही\\s+)?नहीं", "नहीं\\s+सोचा", "alochincha?le\\w*", `ఆలోచించలే${T}`, `నిర్ణయించలే${T}`);
const next = (bits: Bit[], f: Bit) => bits.find(b => b.at > f.at && (b.kind === "F" || b.kind === "C"))?.at;
/** "Gallery haan, login nahi." */
const HAAN = /^\s*:?\s*(?:ha+n?|avunu|हां|हाँ|అవును)\s*(?=$|[,;])/iu;
/** The person who has to say yes has not done it. */
const PENDING = new RegExp(`${S}(?:permission|manzoori|manjoori|ijazat|anumati|मंजूरी|अनुमति|इजाजत|అనుమతి|పర్మిషన్|ఓకే|ok(?:ay)?)${E}`, "iu");
const LEAVE = words("reh?n[ei]\\s+(?:do|dena|dijiye|de)", "rahne\\s+do", "रहने\\s+(?:दो|दें|दीजिए)");
const ALL_BUT = /\b(?:everything|all (?:of (?:it|them)|the (?:features|pages|sections|rest)|pages|features|sections))\b[^.?!;]{0,40}?\b(?:except(?: for)?|apart from|other than|besides|minus|but not|but)\s+/i;
const BUT_ALL = new RegExp(`(?:\\s(?:ko\\s+)?chh?od\\s?(?:kar|ke)|\\ske\\s+(?:alawa|siva|siwa[ay]?)|\\stapp[ae]|\\s(?:को\\s+)?छोड़?़?\\s?(?:कर|के)|\\sके\\s+(?:अलावा|सिवा(?:य)?)|\\sతప్ప)\\s+(?:baa?ki\\s+|migata\\s+|बाकी\\s+|मिगता\\s+|మిగతా(?:వి)?\\s+)?(?:sab(?:\\s?kuch)?|sabhi|anni|annee|migata\\w*nni|सब(?:\\s?कुछ)?|सभी|అన్నీ|అన్ని|మిగతావన్నీ|మిగిలినవన్నీ)${E}`, "iu");
/** "A instead of B" and "nothing but A" have their own rules. */
const SWAP = words("instead", "rather", "in place of", "nothing (?:but|else|except)", "kuch (?:aur )?nahi+n?", "ki jagah", "badulu", "badhulu", "inkemi", "की जगह", "कुछ (?:और )?नहीं", "బదులు", "ఇంకేమీ", "ఇంకేం");
const LISTED = /^\s*(?:(?:,|&|and|or)\s*)+(?:(?:the|our|a|an|online)\s+)?$/i;

/* ---------------------------------------------------------- the client's part */

const STUFF = words("photos?", "pics?", "pictures?", "images?", "texts?", "content", "copy", "write-?ups?", "फोटो", "तस्वीर\\S*", "टेक्स्ट", "कंटेंट", "लिखावट", "सामग्री", `ఫోటో${T}`, `టెక్స్ట్${T}`, `కంటెంట్${T}`, "రాత", "మ్యాటర్");
const ME = words("i", "we", "i['’]ll", "we['’]ll", "main", "mai", "hum", "ham", "nenu", "nene", "memu", "meme", "my (?:daughter|son|wife|husband|brother|sister|partner|team|staff|father|mother|friend|assistant|manager|office|people)", "मैं", "हम", "నేను", "నేనే", "మేము", "మేమే");
const BRING = words("suppl(?:y|ying)", "provid(?:e|ing)", "send(?:ing)?", "giv(?:e|ing)", "shar(?:e|ing)", "bring(?:ing)?", "writ(?:e|ing)", "tak(?:e|ing)", "handl(?:e|ing)", "upload(?:ing)?", "du+ng[ai]", "de?nge", "bhej\\s?(?:u|e|d)\\w*", "pamp\\w*st\\w*", "pamp\\w*th?\\w*", "is(?:t|th)a+(?:nu|mu|m|n)?", "दूंग\\S*", "दूँग\\S*", "देंगे", "भेज\\S*", `పంపు?${T}`, `పంపిస్త${T}`, `ఇస్తా${T}`);
/** "Hosting is mine, I supply text and pics": who brings the content is settled. */
export function bringsContent(text: string): { at: number; len: number; text: string } | undefined {
  for (const l of sentences(text)) for (const c of clauses(l)) if (STUFF.test(c.s) && ME.test(c.s) && BRING.test(c.s) && !NOT_YET.test(c.s) && !/\b(?:no|never|if|can['’]?t|cannot|maybe|some)\b/i.test(c.s) && !MOVED_NO.test(c.s) && text[l.at + l.s.length] !== "?") { const t = c.s.trim(); return { at: c.at + c.s.indexOf(t), len: t.length, text: t }; }
}
const MOVED_NO = words("when", "once", "after", "jab", "tab", "जब", "kya", "agar", "shayad", "क्या", "अगर", "शायद", "లేను", "లేము", "ఒకవేళ");
