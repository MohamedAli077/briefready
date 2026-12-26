import { western } from "../lang";

/** Money is kept as whole paise or cents, so 0.1 + 0.2 problems cannot happen. "" means the currency was never stated. */
export type Every = "hour" | "day" | "week" | "month" | "year";
export interface Said {
  index: number; len: number; quote: string;
  /** The amount, or the top of a range. */
  minor: number;
  /** The bottom of a range. */
  min?: number;
  cur: string;
  approx: boolean;
  /** "Up to", "maximum", "tak". */
  cap: boolean;
  every?: Every;
  /** "per reel", "each page". */
  unit?: string;
  /** "for three months", "for ten reels". */
  count?: number;
}

const SYMBOL: Record<string, string> = { INR: "₹", USD: "$", EUR: "€", GBP: "£", AED: "AED ", SGD: "S$", AUD: "A$", CAD: "C$" };
export const CURRENCIES = Object.keys(SYMBOL);
const curOf = (s: string): string => {
  const t = s.toLowerCase().trim();
  if (!t) return "";
  if (/₹|^rs|inr|rup|रु|రూ|\/-/.test(t)) return "INR";
  if (/^s\$|sgd/.test(t)) return "SGD"; if (/^a\$|aud/.test(t)) return "AUD"; if (/^c\$|cad/.test(t)) return "CAD";
  if (/\$|usd|dollar/.test(t)) return "USD"; if (/€|eur/.test(t)) return "EUR"; if (/£|gbp|pound/.test(t)) return "GBP"; if (/aed|dirham/.test(t)) return "AED";
  return "";
};
const SCALE = "k|hazaar|hazar|hajar|hajaar|thousand|thousands|velu|vela|lakhs?|lacs?|laksha?lu|crores?|cr|L|हज़ार|हजार|लाख|करोड़|వేలు|వేల|వెయ్యి|లక్షలు|లక్షల|లక్ష|కోట్లు";
const scaleOf = (s = "") => { const t = s.toLowerCase(); return !t ? 1 : /^(?:k|h|th|v|ह|వే|వె)/.test(t) ? 1e3 : /^(?:l|ल|ల)/.test(t) ? 1e5 : 1e7; };
const PRE = "₹|(?:rs|inr|usd|eur|gbp|aed|sgd|aud|cad)\\b\\.?|[sac]?\\$|€|£";
const POST = "\\/-|(?:rupees?|rupaye|rupay|rs|inr|usd|dollars?|euros?|eur|gbp|pounds?|aed|dirhams?)(?![a-z])|रुपये|रुपए|रु|రూపాయలు|రూ";
const NUM = "\\d[\\d,]*(?:\\.\\d+)?";
const ONE = `(?:(${PRE})\\s?)?(${NUM})(?:\\s?(${SCALE})(?![a-zA-Z]))?(?:\\s?(${POST}))?`;
const RANGE = new RegExp(`(?<![\\w.,/])${ONE}(?:\\s*(?:-|–|to|se|and|से|నుండి|నుంచి)\\s*${ONE})?`, "giu");
/** Things that are counted, not paid: "10k followers", "5000 words", "2027". */
const COUNTED = /^\s*(?:\+\s*)?(?:followers?|leads?|views?|likes?|subscribers?|words?|images?|photos?|users?|customers?|products?|rows?|records?|samples?|pages?|reels?|posts?|videos?|days?|weeks?|months?|years?|hours?|hrs?|mins?|minutes?|am\b|pm\b|%|percent|st\b|nd\b|rd\b|th\b|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|x\s?\d|px|mb|gb|din\b|dino?n?\b|kms?\b|pins?\b|दिन|महीने|రోజు|నెల)/i;
export const MONEY_WORD = /\b(?:budget|price|cost|costs|quote[ds]?|quotation|estimate[ds]?|fees?|charges?|charge|pay|paid|payment|advance|amount|total|spend|kharcha|kharch|paisa|paise|dabbulu|dabbu|rate|deal|offer|afford|stretch|invoice|balance|retainer|salary|worth|refund|discount|final|entha|kitna|kitne)\b|बजट|पैसे|कीमत|खर्च|एडवांस|బడ్జెట్|ధర|ఖర్చు|డబ్బు|అడ్వాన్స్/i;
/** Words that can speak of money, but also of seats, guests or orders. They count only when no thing is named after the number. */
const MAYBE_MONEY = /\b(?:max(?:imum)?|go (?:up )?to|(?:increase|raise|extend|bump|reduce|lower) (?:it |this |the \w+ )?(?:up )?to|(?:is )?(?:what|all) (?:i|we) have|set aside|for (?:all|everything|the (?:whole|entire|full)))\b/i;
const NO_THING = /^\s*(?:$|[.,;!?)]|(?:for (?:all|everything|the|this|it)|is|if|but|in total|total|only|max(?:imum)?|at most|and|or|tak|hai|not more|with|including|this time|now)\b)/i;
const COUNT: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, ek: 1, do: 2, teen: 3, chaar: 4, char: 4, paanch: 5, panch: 5, chhe: 6, das: 10 };
const countOf = (w: string) => (/^\d+$/.test(w) ? +w : COUNT[w.toLowerCase()]);
const minorOf = (num: string, scale: number) => { const [w, f = ""] = num.replace(/,/g, "").split("."); return Number(w) * 100 * scale + Math.round((Number(f.slice(0, 7)) * 100 * scale) / 10 ** Math.min(f.length, 7)); };

const EVERY: [RegExp, Every][] = [[/^(?:an? |per |every |\/ ?)?(?:hour|hr)|^hourly|^ghante|^घंटे|^గంట/i, "hour"], [/^(?:a |per |every |\/ ?)day|^daily|^roz\b|^रोज/i, "day"], [/^(?:a |per |every |\/ ?)week|^weekly|^हफ्ते/i, "week"],
  [/^(?:a |per |every |\/ ?)(?:month|mo\b)|^monthly|^(?:har )?mah?in[ae]|^हर महीने|^महीने|^ప్రతి నెల|^నెలకు/i, "month"], [/^(?:a |an |per |every |\/ ?)(?:year|yr|annum)|^yearly|^annually|^(?:har )?saal|^सालाना|^साल|^సంవత్సరానికి/i, "year"]];

const SAID: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
  ek: 1, do: 2, teen: 3, char: 4, chaar: 4, paanch: 5, panch: 5, chhe: 6, saat: 7, aath: 8, nau: 9, das: 10, pandrah: 15, bees: 20, pachees: 25, pachchees: 25, tees: 30, chalis: 40, pachaas: 50, rendu: 2, moodu: 3, mudu: 3, nalugu: 4, aidu: 5, aaru: 6, padi: 10, padihenu: 15, iravai: 20, muppai: 30, yabhai: 50,
  एक: 1, दो: 2, तीन: 3, चार: 4, पाँच: 5, पांच: 5, छह: 6, सात: 7, आठ: 8, नौ: 9, दस: 10, बारह: 12, पंद्रह: 15, बीस: 20, पच्चीस: 25, तीस: 30, चालीस: 40, पचास: 50, ఒక: 1, రెండు: 2, మూడు: 3, నాలుగు: 4, ఐదు: 5, ఆరు: 6, ఏడు: 7, ఎనిమిది: 8, తొమ్మిది: 9, పది: 10, పన్నెండు: 12, పదిహేను: 15, ఇరవై: 20, ముప్పై: 30, నలభై: 40, యాభై: 50 };
const SPOKEN = new RegExp(`(?<![\\p{L}\\p{M}\\d])(${Object.keys(SAID).join("|")})(?:[\\s-]+(${Object.keys(SAID).join("|")}))?\\s+(hundred|${SCALE})(?![\\p{L}\\p{M}])(?:\\s?(${POST}))?`, "giu");
const NEAR = /(?:\b(?:around|about|approx(?:imately)?\.?|roughly|nearly|almost|lagbhag|kareeb|takriban|sumaru|daadapu)|~|करीब|लगभग|సుమారు|దాదాపు)\s*(?:a\s+|of\s+)?$/i;
const YEAR_AFTER = new RegExp(`^[\\s-]+(?:and\\s+)?(?:${Object.keys(SAID).join("|")})(?![\\p{L}\\p{M}])`, "iu");
const MONTH_BEFORE = /\b(?:january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec|year)\b[^.?!\n]{0,25}$/i;
/** "dedh lakh", "dhai hazaar", "sadhe teen lakh", "okatinnara lakh": one and a half, two and a half, and so on. */
const HALVES: Record<string, number> = { dedh: 1.5, derh: 1.5, dhai: 2.5, dhaai: 2.5, sava: 1.25, डेढ़: 1.5, डेढ: 1.5, ढाई: 2.5, सवा: 1.25, okatinnara: 1.5, okatinara: 1.5, rendunnara: 2.5, రెండున్నర: 2.5, ఒకటిన్నర: 1.5 };
const HALF_SAID = new RegExp(`(?<![\\p{L}\\p{M}\\d])(?:(${Object.keys(HALVES).join("|")})|(?:saa?dhe|साढ़े|साढे)\\s+(${Object.keys(SAID).join("|")}|\\d+))\\s+(${SCALE})(?![\\p{L}\\p{M}])`, "giu");
const halves = (raw: string): Said[] => [...raw.matchAll(HALF_SAID)].filter(m => !COUNTED.test(raw.slice(m.index! + m[0].length))).map(m => ({ index: m.index!, len: m[0].length, quote: m[0], minor: (m[1] ? HALVES[m[1].toLowerCase()] ?? 0 : (SAID[m[2].toLowerCase()] ?? Number(m[2])) + 0.5) * scaleOf(m[3]) * 100, cur: "", approx: false, cap: false, every: undefined, unit: undefined, count: undefined }));
/** "twenty five thousand", as people say it in voice notes. The words stay the quote. */
function spoken(raw: string): Said[] {
  const half = halves(raw);
  return [...half, ...[...raw.matchAll(SPOKEN)].filter(m => !half.some(h => m.index! < h.index + h.len && h.index < m.index! + m[0].length)).filter(m => {
    const after = raw.slice(m.index! + m[0].trimEnd().length), before = raw.slice(0, m.index);
    if (m[4]) return true;
    // "february two thousand twenty seven" is a year, "two thousand followers" is a count.
    const year = scaleOf(m[3]) === 1e3 && SAID[m[1].toLowerCase()] === 2 && !m[2] && (YEAR_AFTER.test(after) || MONTH_BEFORE.test(before));
    return !year && !COUNTED.test(after);
  }).map((m): Said => {
    const a = SAID[m[1].toLowerCase()], b = m[2] ? SAID[m[2].toLowerCase()] : 0, n = a >= 20 && b < 10 ? a + b : b || a, scale = /^hundred$/i.test(m[3]) ? 100 : scaleOf(m[3]), len = m[0].trimEnd().length;
    return { index: m.index!, len, quote: m[0].trimEnd(), minor: n * scale * 100, cur: curOf(m[4] ?? ""), approx: NEAR.test(raw.slice(0, m.index)), cap: /^\s*(?:max(?:imum)?\b|tak\b|तक|లోపు|వరకు|lopu\b|varaku\b)/i.test(raw.slice(m.index! + len)), every: undefined, unit: undefined, count: undefined };
  })];
}

/** "35000 में हो जाएगा?", "40000 చెప్పారు": a plain number that somebody offers or repeats as a price. */
const PRICE_ASK = /^\s*(?:(?:में|मे|mein|mei|me|main)\s*(?:हो (?:जाए|पाए|सक)|कर (?:दो|दें|सक)|ho (?:ja|pa|sak)|kar (?:do|de|sak))|(?:కి|కు|లో|ki|lo)\s*(?:చేస్తా|చేయ|అవుతుంద|chest|chey|avut)|(?:बोला|बोले|कहा|बताया) (?:था|थे)|(?:చెప్పా|అన్నా)|(?:bola|bole|kaha|bataya) (?:tha|the)\b|(?:annaru|cheppaa?ru)\b)/i;
/** Every amount of money in a text, with its place, so the client's own words stay attached to it. */
export function amounts(raw: string): Said[] {
  const text = western(raw), out: Said[] = [];
  for (const m of text.matchAll(RANGE)) {
    const [, pre1 = "", n1, s1, post1 = "", pre2 = "", n2, s2, post2 = ""] = m;
    const from = Math.max(0, ...[...text.slice(0, m.index).matchAll(/[.!?\n](?=\s)|[;।]/g)].map(x => x.index! + 1));
    const to = text.slice(m.index! + m[0].length).search(/[.!?](?=\s|$)|[\n;।]/), clause = text.slice(from, to < 0 ? undefined : m.index! + m[0].length + to);
    const alone = (at: number) => NO_THING.test(text.slice(at));
    const money = MONEY_WORD.test(clause) || (MAYBE_MONEY.test(clause) && alone(m.index! + m[0].trimEnd().length));
    let len = m[0].trimEnd().length, second = n2 as string | undefined;
    // "20 to 25k": both parts share the scale and the currency. "5 pages to 25k" is not a range.
    let scale1 = scaleOf(s1), scale2 = scaleOf(s2), cur = curOf(pre1) || curOf(post1) || curOf(pre2) || curOf(post2);
    const sep = second && /^(?:and)$/i.test(m[0].slice(`${pre1}${n1}`.length).match(/\b(and)\b/i)?.[1] ?? "") && !/\bbetween\s+$/i.test(text.slice(0, m.index));
    if (second && (sep || /^\d{4}$/.test(n1) && !s1 && !pre1 && !s2 && !pre2 && !money)) second = undefined;
    if (second && !s1 && s2 && minorOf(n1, 1) < 100_000) scale1 = scale2;
    if (second && minorOf(second, scale2) <= minorOf(n1, scale1)) second = undefined;
    if (!second && n2) { len = text.slice(m.index!, m.index! + m[0].length).match(new RegExp("^" + ONE, "iu"))![0].trimEnd().length; cur = curOf(pre1) || curOf(post1); scale2 = 1; }
    const after = text.slice(m.index! + len);
    // "6,000 avutundi" and "6,000 lagega" are prices without a currency.
    const marked = !!cur || !!s1 || (!!second && !!s2) || (/^\d{1,3}(?:,\d{2,3})+$/.test(n1) && /^\s*(?:avutundi|avuthundi|avtundi|lagega|lagenge|padega|hoga|ok(?:ay)?\b|final\b|అవుతుంది|लगेगा|होगा)/i.test(after)) || (/^\d{4,6}$/.test(n1) && !/^(?:19|20)\d\d$/.test(n1) && PRICE_ASK.test(after)), digits = n1.replace(/\D/g, "").length;
    if (s1 === "L" && !cur && !money) continue;
    if (!marked && (!money || digits < 3 || /^(?:19|20)\d\d,*$/.test(n1) && !/(?:budget|price|cost|pay|paid|advance)\W+(?:\w+\W+)?$/i.test(text.slice(0, m.index)))) continue;
    if (!cur && COUNTED.test(after)) continue;
    if (!marked && /^\d{10,}$/.test(n1.replace(/,/g, ""))) continue; // a phone number
    const before = text.slice(from, m.index), a = after.replace(/^\s*(?:only|max(?:imum)?)?\s*/i, "");
    const every = EVERY.find(([re]) => re.test(a))?.[1];
    const unit = every ? undefined : a.match(/^(?:per|each|\/)\s?(reel|post|page|video|article|blog|image|photo|logo|design|screen|product|piece|word|lead|creative|banner|story|item|session|visit)\b/i)?.[1].toLowerCase();
    const cnt = every || unit ? after.slice(0, 80).match(/\bfor\s+(?:the\s+)?(?:first\s+)?(\w+)\s+(\w+?)s?\b/i) ?? after.slice(0, 80).match(/[x×]\s?(\d+)()/i) : null;
    const count = cnt && (!cnt[2] || cnt[2].toLowerCase() === (every ?? unit) || (every === "hour" && /^hr$/i.test(cnt[2]))) ? countOf(cnt[1]) : undefined;
    const minor = minorOf(second ?? n1, second ? scale2 : scale1);
    if (!Number.isSafeInteger(minor)) continue;
    out.push({ index: m.index!, len, quote: raw.slice(m.index!, m.index! + len), minor, min: second ? minorOf(n1, scale1) : undefined, cur,
      approx: /(?:\b(?:around|about|approx(?:imately)?\.?|roughly|nearly|almost|lagbhag|kareeb|takriban|sumaru|daadapu)|~|करीब|लगभग|సుమారు|దాదాపు)\s*(?:a\s+|of\s+)?$/i.test(before) || /^\s*(?:ish\b|or so\b|ke aas ?paas|ke aaspaas|के आसपास)/i.test(after),
      cap: /\b(?:max(?:imum)?|upto|up to|not more than|no more than|under|within|below|at most|stretch(?:ed)?(?: it)? (?:to|up to))\b[^\d]{0,20}$/i.test(before) || /^\s*(?:max(?:imum)?\b|tak\b|at most|ke andar|से ज्यादा नहीं|तक|లోపు|వరకు|lopu\b|varaku\b)/i.test(after),
      every, unit, count });
  }
  // "between 20k and 25k", and pairs the range pattern swallowed: read what is left over once more.
  const holes = [...text.matchAll(RANGE)].filter(m => m[6] && out.some(o => o.index === m.index && o.min === undefined && o.len < m[0].trimEnd().length));
  for (const m of holes) {
    const first = out.find(o => o.index === m.index)!, at = first.index + first.len, rest = amounts(MONEY_PAD + raw.slice(at));
    for (const r of rest) { const i = r.index - MONEY_PAD.length + at; if (i >= at && !out.some(o => i < o.index + o.len && o.index < i + r.len)) out.push({ ...r, index: i }); }
  }
  for (const s of spoken(raw)) if (!out.some(o => o.index < s.index + s.len && s.index < o.index + o.len)) out.push(s);
  out.sort((x, y) => x.index - y.index);
  // "2 lakh 50 thousand" is one amount.
  for (let i = out.length - 2; i >= 0; i--) {
    const a = out[i], b = out[i + 1], big = a.quote.match(LAST_SCALE)?.[1], small = b.quote.match(LAST_SCALE)?.[1];
    if (!big || !small || a.min !== undefined || b.min !== undefined || scaleOf(small) >= scaleOf(big) || b.minor >= scaleOf(big) * 100 || /^\D/.test(western(b.quote)) || !/^\s+$/.test(raw.slice(a.index + a.len, b.index))) continue;
    const len = b.index + b.len - a.index; out.splice(i, 2, { ...a, ...{ every: b.every, unit: b.unit, count: b.count, cap: a.cap || b.cap }, minor: a.minor + b.minor, cur: a.cur || b.cur, len, quote: raw.slice(a.index, a.index + len) });
  }
  return out;
}
const LAST_SCALE = new RegExp(`(${SCALE})\\s*(?:${POST})?$`, "iu");
/** An amount in digits with its scale: "25,000", "25k", "2 lakh", "2 lakh 50 thousand". For places that need the words, not the sum. */
export const DIGITS = `${NUM}(?:\\s?(?:${SCALE})(?![a-zA-Z])(?:\\s\\d{1,2}(?:\\.\\d+)?\\s?(?:${SCALE})(?![a-zA-Z]))?)?`;
const MONEY_PAD = "price ";

/** "₹1,20,000" or "$1,200.50". An amount without a currency stays without one. */
export function show(minor: number, cur = "INR"): string {
  const neg = minor < 0, v = Math.abs(minor), whole = Math.floor(v / 100), rest = v % 100;
  return (neg ? "− " : "") + (SYMBOL[cur] ?? (cur ? cur + " " : "")) + whole.toLocaleString(cur === "INR" || !cur ? "en-IN" : "en-US") + (rest ? "." + String(rest).padStart(2, "0") : "");
}
/** Commas the way people write them: 1,50,000 or 150,000 or none. "25,00" is a slip, not an amount. */
const GROUPS = /^(?:\d+|\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})*,\d{3})(?:\.\d+)?$/;
/** Larger than any project here. It keeps every sum far away from numbers a computer cannot hold exactly. */
export const MOST = 1e12;
/** What somebody typed in a money box: "18000", "18k", "1.5 lakh". Null when it is not an amount. With a currency, "$100" is not an amount in rupees. */
export function typed(s: string, cur = ""): number | null {
  const m = western(s).trim().match(new RegExp(`^(${PRE})?\\s?(${NUM})\\s?(${SCALE})?\\s?(${POST})?$`, "iu")); if (!m || !GROUPS.test(m[2])) return null;
  const a = curOf(m[1] ?? ""), b = curOf(m[4] ?? ""), said = a || b;
  if (a && b && a !== b && !(m[1] === "$" && /^(?:SGD|AUD|CAD)$/.test(b))) return null; // "₹500 USD" says two different things
  if (cur && said && said !== cur && !(/^\$$/.test(m[1] ?? "") && /^(?:SGD|AUD|CAD)$/.test(cur))) return null;
  // Nothing is smaller than one paisa or cent, and nothing is rounded here.
  const scale = scaleOf(m[3]), rest = (m[2].split(".")[1] ?? "").replace(/0+$/, ""); if (rest.length > 2 + Math.log10(scale)) return null;
  const v = minorOf(m[2], scale); return v <= MOST ? v : null;
}
/** An amount from a conversation, in words that keep "up to", "about" and "per month". */
export const showSaid = (s: Said) => `${s.approx ? "about " : ""}${s.min !== undefined ? show(s.min, s.cur) + " to " : s.cap ? "up to " : ""}${show(s.minor, s.cur)}${s.every ? " per " + s.every : s.unit ? " per " + s.unit : ""}${s.count ? ` for ${s.count} ${s.every ?? s.unit}${s.count === 1 ? "" : "s"}` : ""}`;
/** A part of a total in whole paise. The parts of 100% always add up to the total exactly (see pays.ts). */
export const share = (minor: number, pct: number) => Math.round((minor * Math.round(pct * 100)) / 10000);
