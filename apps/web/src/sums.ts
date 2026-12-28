/** Ranges and corrected amounts, read the same way in English, Hindi and Telugu. The text must already have 0-9 digits (see western). */
const UNIT = "(?:k\\b|thousand|hazaa?r|hajaa?r|lakhs?|lacs?|velu?|veyyi|हज़ार|हजार|हज़ार|लाख|వేలు?|వేల|వెయ్యి|లక్షలు?|లక్ష)", CUR = "(?:₹|\\brs\\.?|\\binr)", RUP = "(?:rupees|rupaye|rupayalu|rs|रुपये|रुपए|रूपये|रु|రూపాయలు|రూపాయల|రూ)";
const ONE = `(?:${CUR}\\s*)?(?<![\\d.,])\\d[\\d,]*(?:\\.\\d+)?(?:\\s*${UNIT})?(?:\\s*${RUP}\\.?)?`;
const LINK = "(?:-|–|—|~|(?:up\\s*)?to|till|and|or|se|ya|aur|nunchi|nundi|nunci|leda|से|या|और|लेकर|నుంచి|నుండి|లేదా|మరియు|నుంచీ)";
const RANGE = new RegExp(`(${ONE})\\s*${LINK}\\s*(?:lekar\\s+|लेकर\\s+)?(${ONE})(\\s*(?:ke\\s+(?:beech|bich)|के\\s+बीच|(?:ki\\s+)?madhya\\S*|మధ్య\\S*|varaku|వరకు|lopu|తక్|तक))?`, "iu");
const MONTHS = /\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b|जनवरी|फरवरी|मार्च|अप्रैल|जून|जुलाई|अगस्त|सितंबर|अक्टूबर|नवंबर|दिसंबर|జనవరి|ఫిబ్రవరి|మార్చి|ఏప్రిల్|జూన్|జులై|జూలై|ఆగస్టు|సెప్టెంబర్|అక్టోబర్|నవంబర్|డిసెంబర్/i;
const MULT: [RegExp, number][] = [[/lakh|lac|लाख|లక్ష/i, 1e5], [/k\b|thousand|ha[zj]aa?r|vel|veyyi|हज़ार|हजार|हज़ार|వేల|వెయ్యి/i, 1e3]];
const unitOf = (s: string) => MULT.find(([re]) => re.test(s.replace(/^[^\d]*/, "")))?.[1] ?? 1, num = (s: string) => +(s.match(/\d[\d,]*(?:\.\d+)?/)?.[0].replace(/,/g, "") ?? NaN);
export const sumOf = (s: string) => num(s) * unitOf(s);

/** "18 se 22 hazaar", "20 నుంచి 25 వేల", "₹27,000 to ₹32,000": two ends that share a unit. */
export function rangeIn(s: string): { text: string; at: number; low: number; high: number } | undefined {
  const m = s.match(RANGE); if (!m || MONTHS.test(s.slice(m.index!, m.index! + m[0].length + 12)) || /^\s*[/-]\d/.test(s.slice(m.index! + m[0].length))) return;
  const ub = unitOf(m[2]), ua = unitOf(m[1]) === 1 && num(m[1]) < 1000 ? ub : unitOf(m[1]), low = num(m[1]) * ua, high = num(m[2]) * ub;
  const money = ub > 1 || ua > 1 || /₹|rs|inr|rup|रु|రూ/i.test(m[0]) || (low >= 1000 && high >= 1000);
  return money && high > low && low * 20 >= high ? { text: m[0].trim(), at: m.index!, low, high } : undefined;
}

const CUE = /\b(?:(?:forget|ignore|strike|disregard) (?:that|it|this)|wait|(?:a|my) mistake|my bad|oops|rather(?! than)|instead(?! of)|go with|settle (?:for|at|on)|chh?odo|vadiley\w*|typo|make (?:that|it)|correction|i mean(?:t)?|sorry|scratch that|actually|revised|reduced|now|ab|abhi|ippudu|ipudu|final|galti|tappu)\b|(?<![\p{L}\p{M}])(?:छोड़ो|छोड़ो|छोड़िए|अब|अभी|गलती|माफ़|माफ|सॉरी|असल)(?![\p{L}\p{M}])|వదిలేయండి|వదిలేయ్|వదిలేద్దాం|ఇప్పుడు|ఇప్పటికి|తప్పు|సారీ|క్షమించండి/iu;
const ASIDE = /\b(?:ads?|advert\w*|marketing|hosting|domain|advance|deposit|token|rent|salary|fees?|per|each|monthly|month|maintenance|cost|costs|paid|spent|photos?|logo|extra|discount|less|more|kam|zyada|takkuva|ekkuva)\b|विज्ञापन|होस्टिंग|डोमेन|एडवांस|महीन|किराया|कम|ज़्यादा|ज्यादा|ప్రకటన|యాడ్స్|హోస్టింగ్|డొమైన్|అడ్వాన్స్|నెల|అద్దె|తక్కువ|ఎక్కువ/iu;
const SMALL = /\b(?:cap|at|under|within|stay|below|upto|up|go|with|keep|let|lets|say|more|than|spend|most|limit|must|got|made|rakh\w*|pettu|pettand\w*|us|ok|okay|so|arre|are|budget|website|site|app|it|is|the|my|our|your|a|an|only|just|all|in|total|that|to|be|its|it['’]s|we|i|have|can|do|sirf|bas|hi|hai|hain|ka|ki|ke|ho|gaya|matram|matrame|undi|ayindi|but|lekin|magar|par|kani|kaani|kar|karo|diya|de|dena|paunga|sakta|sakte|sakti|hoon|hun|cheppanu|anna|istha|istanu|ivvagalanu|please|pls|plz|yr|yaar|yar|bro|sir|ji|bhai|anna|max|maximum|final)\b|₹|रख\S*|పెట్టండి|పెట్టు|ఉంచండి|बजट|वेबसाइट|सिर्फ़?|केवल|बस|ही|है|हो|गया|का|कुल|लेकिन|मगर|पर|कर|दिया|दे|पाऊँगा|पाऊंगा|सकता|सकते|सकती|हूँ|हूं|కానీ|కాని|ఇవ్వగలను|ఇస్తాను|మాత్రమే|మాత్రం|బడ్జెట్|వెబ్‌?సైట్|ఉంది|అయింది|మొత్తం|అంతే/giu;
/** "No, 24k", "nahi nahi, 24k rakho", "కాదు, 24 వేలు": the no is about the amount before it. */
const NO_LEAD = /^\s*(?:(?:no|nope|nah|nahi+n?|nai|ka+du|kaadhu|नहीं|नही|కాదు)(?![\p{L}\p{M}])[\s,–-]*)+(?=\S)/iu;
/** "Scratch that.": the amount before it no longer counts. */
const GONE = /^\s*[,;–-]?\s*(?:(?:no|sorry|oh|ok|okay|actually|please|wait)[\s,]+)*(?:(?:scratch|forget|ignore|strike|disregard|cancel|drop)\s+(?:(?:that|it|this)(?!\s+(?:date|day|deadline|launch)\b)|(?:that|the|my) (?:budget|amount|number|figure))|(?:chh?odo|छोड़ो|छोड़ो|వదిలేయండి|vadiley\w*)(?=\s*(?:[,.!]|$)))/iu;
/** The client takes the amount back in the words right behind it. */
export const takenAway = (text: string, end: number) => { const [own, next] = text.slice(end).split(/(?<!\d)[.?!।\n]+|[.?!।\n]+(?!\d)/); return GONE.test(own.replace(/^[^,;–-]{0,24}(?=[,;–-])/, "")) || GONE.test(next ?? ""); };
/** "Budget 30k. My partner says 35k is also ok.": two amounts, and nobody chose. */
export const alsoFine = (text: string, end: number, sum: number) => { const next = text.slice(end).split(/(?<!\d)[.?!।\n]+|[.?!।\n]+(?!\d)/).slice(0, 2).join(" "), x = sumTexts(next).find(y => sumOf(y.text) !== sum); return x && !ASIDE.test(next) && /^\s*(?:(?:is|would be|will be)\s+(?:also|even)|bhi|kuda|also|too)\s+(?:be\s+)?(?:ok|okay|fine|possible|works|chalega|theek|parledu)\b/i.test(next.slice(x.at + x.text.length)) ? x.text : undefined; };
/** "Typo, make that ₹35k", "ఇప్పుడు ₹26000 మాత్రమే", "ab sirf 24k hai": a new amount for the same budget, said after the first one. */
export function corrected(text: string, from: number): { text: string; at: number; len: number } | undefined {
  let found: { text: string; at: number; len: number } | undefined, carry = false;
  for (const m of text.slice(from).matchAll(/[^.?!।\n]*(?:[.](?=\d)[^.?!।\n]*)*/g)) {
    const parts = m[0].split(/(?<=[,;]\s)|(?<=\s)(?=(?:but|lekin|magar|par|kani|kaani|लेकिन|मगर|पर|కానీ|కాని)\s)/iu), s = parts.reverse().find(x => CUE.test(x) && /\d/.test(x)) ?? m[0], skip = m[0].lastIndexOf(s), said = carry, no = m.index! > 0 && NO_LEAD.test(m[0]); if (!m[0].trim()) continue;
    carry = !/\d/.test(m[0]) && (GONE.test(m[0]) || /^\s*(?:(?:no|nahi+n?|sorry|wait|oops|typo|correction|నో|కాదు|नहीं|ka+du)[\s,!]*)+$/iu.test(m[0])); if (!s.trim() || !(CUE.test(s) || said || no) || ASIDE.test(s) || MONTHS.test(s) || rangeIn(s) || /\?/.test(text[from + m.index! + m[0].length] ?? "")) continue;
    const sums = [...s.matchAll(new RegExp(ONE, "giu"))].filter(x => sumOf(x[0]) >= 500); if (sums.length !== 1) continue;
    const rest = (s.slice(0, sums[0].index).replace(NO_LEAD, " ") + " " + s.slice(sums[0].index! + sums[0][0].length)).replace(new RegExp(CUE.source, "giu"), " ").replace(SMALL, " ").match(/[\p{L}\p{M}]{2,}/gu) ?? [];
    if (rest.length > 1 || /\b(?:not|no|nahi|kadu)\b|नहीं|కాదు/iu.test(s.replace(/\b(?:no|nahi+n?)\s+wait\b/i, "").replace(NO_LEAD, ""))) continue;
    found = { text: sums[0][0].trim(), at: from + m.index! + skip + sums[0].index! + sums[0][0].length - sums[0][0].trimStart().length, len: sums[0][0].trim().length };
  }
  return found;
}

const NOT = "(?:nahi+n?|nai|kaadu|kadu|kaadhu|नहीं|नही|కాదు)";
/** "28k annanu kani 24k matrame undi", "30k socha tha, par 24k hi ho payega": after the old amount comes the only one that is there. */
export function onlyNow(text: string, end: number): { text: string; at: number; len: number } | undefined {
  const rest = text.slice(end).match(/^[^.?!।\n]*(?:\.(?=\d)[^.?!।\n]*)*/)![0], said = rest.match(SAID); if (!said) return;
  const more = rest.slice(said[0].length), m = more.match(new RegExp(`^[^\\d]{0,14}?(?:\\b(?:ab|abhi|now|ippudu|ipudu)\\b|अब|अभी|ఇప్పుడు)\\s+(?:(?:sirf|only|bas|just|सिर्फ|केवल)\\s+)?(${ONE})(?!\\s*(?:\\?|${NOT}))`, "iu")) ?? more.match(new RegExp(`^[^\\d]{0,14}?(?:\\b(?:par|lekin|magar|kani|kaani|but)\\b|लेकिन|मगर|पर|కానీ|కాని)\\s+(?:\\p{L}+\\s+)?(${ONE})\\s*(?:hi|matram|matrame|only|tak hi|ही|మాత్రమే|మాత్రం)(?![\\p{L}\\p{M}])`, "iu"));
  if (!m || sumOf(m[1]) < 500 || SOFT.test(more) || ASIDE.test(more) || /\?/.test(text[end + rest.length] ?? "")) return;
  return { text: m[1].trim(), at: end + said[0].length + m[0].indexOf(m[1]), len: m[1].trim().length };
}
/** "The budget went from ₹20,000 to ₹26,000", "raised from 20k to 26k": the second one counts. */
export function moved(text: string): { text: string; at: number; len: number; was: string } | undefined {
  const m = [...text.matchAll(new RegExp(`\\bbudget\\b[^.?!\\n]{0,24}?\\b(?:went|gone|moved|changed?|raised?|increased?|reduced?|cut|dropped|revised|came down|up|down)\\s+(?:up\\s+|down\\s+)?from\\s+(${ONE})\\s+to\\s+(${ONE})`, "giu"))].pop();
  return m && sumOf(m[2]) >= 500 ? { text: m[2].trim(), at: m.index! + m[0].length - m[2].length, len: m[2].trim().length, was: m[1].trim() } : undefined;
}
/** "50 nahi, 40 hazaar", "50 వేలు కాదు, 40 వేలు": the first is wrong, the second is the budget. */
export function notBut(text: string, from: number): { text: string; at: number; len: number } | undefined {
  const m = [...text.matchAll(new RegExp(`(${ONE})\\s*${NOT}(?:\\s+(?:bhai|bhaiya|anna|yaar|sir|ji|boss|andi|bro|dost|akka|bas|भाई|जी|यार|सर|అన్నా|అండి|సార్))?\\s*[,.;-]?\\s*(?:balki\\s+|बल्कि\\s+|sirf\\s+|only\\s+)?(${ONE})(?!\\s*(?:${NOT}|se|से))`, "giu"))].find(x => x.index! <= from + 8 && x.index! + x[1].length >= from); if (!m) return;
  const at = m.index! + m[0].length - m[2].length; return sumOf(m[2]) >= 500 ? { text: m[2].trim(), at, len: m[2].trim().length } : undefined;
}
const SAID = /^[^\d.?!।\n]{0,14}?(?:\b(?:bol[aei]\w*|kah[aei]|soch[aei]|bataya|tha|the|thi|cheppa\w*|annanu|anna|anukunn?a\w*|undedi|was|before|earlier|said|initially|originally)\b|बोल|कहा|सोच|बताया|था|थे|थी|చెప్ప|అన్నా|అనుకు|ఉండేది)/iu;
/** "Budget 30k bola tha, 24k hai": the amount is one from before, and another one follows in the same sentence. Nobody may call the old one agreed. */
export function outdated(text: string, end: number, sum: number): string | undefined {
  const rest = text.slice(end).match(/^[^.?!।\n]*(?:\.(?=\d)[^.?!।\n]*)*/)![0], said = rest.match(SAID); if (!said) return;
  const more = rest.slice(said[0].length), next = [...more.matchAll(new RegExp(ONE, "giu"))].find(x => sumOf(x[0]) >= 500 && sumOf(x[0]) !== sum);
  return next && !ASIDE.test(more.slice(0, next.index! + next[0].length + 14)) && !MONTHS.test(more) ? next[0].trim() : undefined;
}
/** Every amount of 500 or more, as it was typed. */
export const sumTexts = (s: string) => [...s.matchAll(new RegExp(ONE, "giu"))].filter(x => sumOf(x[0]) >= 500).map(x => ({ text: x[0].trim(), at: x.index! + x[0].length - x[0].trimStart().length }));
/** Every amount in a text, as a number. */
export const sumsIn = (s: string) => [...s.matchAll(new RegExp(ONE, "giu"))].map(x => sumOf(x[0])).filter(n => n >= 100);
const SOFT = /\b(?:(?:is |bit |quite )?(?<!\bnot |\bnon-|\bnon |n.t )(?:flexible|negotiable)|undochu|undavach+u|anukoledhu|anukoledu|ho sakt[aei]|not (?:yet |fully |really |too )?(?:sure|fixed|final|decided|certain)|unsure|undecided|shayad|pakka nahi+n?|tay nahi+n?|fix nahi+n?|fix (?:kaa?ledu|avvaledu)|bahusha|maybe|perhaps|still (?:checking|asking|talking|discussing|confirming)(?: (?:it|this|that))? (?:with|to)|(?:need|have|got) to (?:ask|check with|confirm with|talk to|discuss (?:it )?with) (?:my|our|the|dad|mom|mum|papa|mummy|wife|husband|boss|partner))\b|ఉండొచ్చు|ఉండవచ్చు|అనుకోలేదు|हो सकत[ाी]|शायद|(?:तय|पक्का|फिक्स|फ़िक्स|फाइनल)\s+नहीं|బహుశా|(?:ఫిక్స్|ఖరారు|ఫైనల్|నిర్ణయించ\S*)\s*(?:కాలేదు|అవ్వలేదు|లేదు)|తెలియదు/iu;
/** The client says in the same sentence that the amount is not sure. */
export function unsureSum(text: string, from: number, to: number): boolean {
  const a = Math.max(...[".", "?", "!", "।", "\n"].map(c => text.lastIndexOf(c, from - 1))) + 1, b = text.slice(to).search(/[.?!।\n](?!\d)/), s = text.slice(a, b < 0 ? text.length : to + b);
  const soft = SOFT.exec(s); if (!soft || /^\s*(?:about|if|whether|on|of|which|how|who|when)\b/i.test(s.slice(soft.index + soft[0].length))) return false;
  // "Budget 40k, the logo is not final" is about the logo.
  const [x, y] = soft.index >= to - a ? [to - a, soft.index] : [soft.index + soft[0].length, from - a];
  if ((s.slice(x, y).replace(new RegExp(ONE, "giu"), " ").replace(SMALL, " ").replace(/\b(?:am|i['’]m|abhi|ab|inka|yet|this|around|about|somewhere|near|roughly|approx\w*|sumaru|lagbhag|kareeb|karib)\b|अभी|लगभग|करीब|ఇంకా|సుమారు|దాదాపు/giu, " ").match(/[\p{L}\p{M}]{2,}/gu) ?? []).length) return false;
  return (s.match(new RegExp(ONE, "giu")) ?? []).filter(x => sumOf(x) >= 500).length === 1;
}
