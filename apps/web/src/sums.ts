/** Ranges and corrected amounts, read the same way in English, Hindi and Telugu. The text must already have 0-9 digits (see western). */
const UNIT = "(?:k\\b|thousand|hazaa?r|hajaa?r|lakhs?|lacs?|velu?|veyyi|हज़ार|हजार|हज़ार|लाख|వేలు?|వేల|వెయ్యి|లక్షలు?|లక్ష)", CUR = "(?:₹|\\brs\\.?|\\binr)", RUP = "(?:rupees|rupaye|rupayalu|rs|रुपये|रुपए|रूपये|रु|రూపాయలు|రూపాయల|రూ)";
const ONE = `(?:${CUR}\\s*)?(?<![\\d.,])\\d[\\d,]*(?:\\.\\d+)?(?:\\s*${UNIT})?(?:\\s*${RUP}\\.?)?`;
const LINK = "(?:-|–|—|~|to|till|and|or|se|ya|aur|nunchi|nundi|nunci|leda|से|या|और|लेकर|నుంచి|నుండి|లేదా|మరియు|నుంచీ)";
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

const CUE = /\b(?:typo|make (?:that|it)|correction|i mean(?:t)?|sorry|scratch that|actually|revised|reduced|now|ab|abhi|ippudu|ipudu|final|galti|tappu)\b|(?<![\p{L}\p{M}])(?:अब|अभी|गलती|माफ़|माफ|सॉरी|असल)(?![\p{L}\p{M}])|ఇప్పుడు|ఇప్పటికి|తప్పు|సారీ|క్షమించండి/iu;
const ASIDE = /\b(?:ads?|advert\w*|marketing|hosting|domain|advance|deposit|token|rent|salary|fees?|per|each|monthly|month|maintenance|cost|costs|paid|spent|photos?|logo|extra|discount|less|more|kam|zyada|takkuva|ekkuva)\b|विज्ञापन|होस्टिंग|डोमेन|एडवांस|महीन|किराया|कम|ज़्यादा|ज्यादा|ప్రకటన|యాడ్స్|హోస్టింగ్|డొమైన్|అడ్వాన్స్|నెల|అద్దె|తక్కువ|ఎక్కువ/iu;
const SMALL = /\b(?:budget|website|site|app|it|is|the|my|our|your|a|an|only|just|all|in|total|that|to|be|its|it['’]s|we|i|have|can|do|sirf|bas|hi|hai|hain|ka|ki|ke|ho|gaya|matram|matrame|undi|ayindi|but|lekin|magar|par|kani|kaani|kar|karo|diya|de|dena|paunga|sakta|sakte|sakti|hoon|hun|cheppanu|anna|istha|istanu|ivvagalanu|please|pls|bhai|anna|max|maximum|final)\b|₹|बजट|वेबसाइट|सिर्फ़?|केवल|बस|ही|है|हो|गया|का|कुल|लेकिन|मगर|पर|कर|दिया|दे|पाऊँगा|पाऊंगा|सकता|सकते|सकती|हूँ|हूं|కానీ|కాని|ఇవ్వగలను|ఇస్తాను|మాత్రమే|మాత్రం|బడ్జెట్|వెబ్‌?సైట్|ఉంది|అయింది|మొత్తం|అంతే/giu;
/** "Typo, make that ₹35k", "ఇప్పుడు ₹26000 మాత్రమే", "ab sirf 24k hai": a new amount for the same budget, said after the first one. */
export function corrected(text: string, from: number): { text: string; at: number; len: number } | undefined {
  let found: { text: string; at: number; len: number } | undefined;
  for (const m of text.slice(from).matchAll(/[^.?!।\n]*(?:[.](?=\d)[^.?!।\n]*)*/g)) {
    const parts = m[0].split(/(?<=[,;]\s)|(?<=\s)(?=(?:but|lekin|magar|par|kani|kaani|लेकिन|मगर|पर|కానీ|కాని)\s)/iu), s = parts.reverse().find(x => CUE.test(x) && /\d/.test(x)) ?? m[0], skip = m[0].lastIndexOf(s); if (!s.trim() || !CUE.test(s) || ASIDE.test(s) || MONTHS.test(s) || rangeIn(s) || /\?/.test(text[from + m.index! + m[0].length] ?? "")) continue;
    const sums = [...s.matchAll(new RegExp(ONE, "giu"))].filter(x => sumOf(x[0]) >= 500); if (sums.length !== 1) continue;
    const rest = (s.slice(0, sums[0].index) + " " + s.slice(sums[0].index! + sums[0][0].length)).replace(new RegExp(CUE.source, "giu"), " ").replace(SMALL, " ").match(/[\p{L}\p{M}]{2,}/gu) ?? [];
    if (rest.length > 1 || /\b(?:not|no|nahi|kadu)\b|नहीं|కాదు/iu.test(s)) continue;
    found = { text: sums[0][0].trim(), at: from + m.index! + skip + sums[0].index! + sums[0][0].length - sums[0][0].trimStart().length, len: sums[0][0].trim().length };
  }
  return found;
}
