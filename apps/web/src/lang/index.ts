import { WORDS, LANGS, type Lang } from "./words";
export { LANGS, type Lang };

const fill = (s: string, a: (string | number)[]) => s.replace(/\{(\d)\}/g, (_, i) => String(a[+i] ?? ""));
/** A fixed line in the chosen language. An unknown line stays in English rather than breaking the page. */
export const say = (lang: Lang, en: string, ...a: (string | number)[]): string => fill(lang === "en" ? en : WORDS[en]?.[lang === "hi" ? 0 : 1] ?? en, a);

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Lines with {0} in them, as patterns, longest first so the most specific one wins. */
const SHAPES = Object.keys(WORDS).filter(k => /\{0\}/.test(k) && /[“:]/.test(k)).sort((a, b) => b.length - a.length)
  .map(k => ({ k, re: new RegExp("^" + esc(k).replace(/\\\{\d\\\}/g, "([^]+?)") + "$") }));
const VALUE = /^[\d\s,.₹/:%+-]*$/;
/** Reads as names, numbers and codes, which stay the same in every language. */
const same = (s: string) => VALUE.test(s) || /^\d{1,2}(?:[:.]\d\d)?\s*[ap]\.?m\.?(?:\s+[A-Z]{2,5})?$/i.test(s) || /[\u0900-\u097f\u0c00-\u0c7f]/.test(s) || /^(?:UPI|Razorpay|PhonePe|Paytm|Stripe|PayPal|Google(?: Ads)?|Instagram|Facebook|LinkedIn|YouTube|Android|iPhone|iOS|API|PNG|SVG|PDF|JPG)$/i.test(s);

const MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const MONTHS: Record<"hi" | "te", string[]> = {
  hi: ["जनवरी", "फ़रवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"],
  te: ["జనవరి", "ఫిబ్రవరి", "మార్చి", "ఏప్రిల్", "మే", "జూన్", "జూలై", "ఆగస్టు", "సెప్టెంబర్", "అక్టోబర్", "నవంబర్", "డిసెంబర్"],
};
/** "20 Jan 2027" with the month in the chosen language. Undefined when it is not just a date. */
export function dateIn(s: string, lang: Lang): string | undefined {
  const m = s.trim().match(/^(?:(\d{1,2})(?:st|nd|rd|th)?\s+)?([A-Za-z]{3,9})\.?(?:\s+(\d{1,2})(?:st|nd|rd|th)?)?(?:,?\s+(\d{4}))?$/);
  const i = m ? MON.findIndex(x => x.slice(0, 3).toLowerCase() === m[2].slice(0, 3).toLowerCase() && x.toLowerCase().startsWith(m[2].toLowerCase().replace(/^sept$/, "sep"))) : -1;
  const day = m?.[1] ?? m?.[3];
  if (!m || i < 0 || !day) return;
  return `${+day} ${lang === "en" ? MON[i] : MONTHS[lang][i]}${m[4] ? " " + m[4] : ""}`;
}

const SPAN: Record<string, [string, string]> = { day: ["दिन", "రోజులు"], week: ["हफ़्ते", "వారాలు"], month: ["महीने", "నెలలు"], hour: ["घंटे", "గంటలు"], "working day": ["कामकाजी दिन", "పని దినాలు"], round: ["राउंड", "రౌండ్లు"] };
const PER: Record<string, [string, string]> = { hour: ["हर घंटे", "గంటకు"], day: ["हर दिन", "రోజుకు"], month: ["हर महीने", "నెలకు"], reel: ["हर रील", "ఒక్కో రీల్‌కు"], piece: ["हर पीस", "ఒక్కో పీస్‌కు"], post: ["हर पोस्ट", "ఒక్కో పోస్ట్‌కు"], video: ["हर वीडियो", "ఒక్కో వీడియోకు"] };
/** Prices and lengths of time follow a fixed pattern, so they never need the AI. The numbers are copied as they are. */
function pattern(t: string, lang: "hi" | "te"): string | undefined {
  const i = lang === "hi" ? 0 : 1, m = t.match(/^(\d+) (working day|day|week|month|hour|round)s?$/i); if (m) return `${m[1]} ${SPAN[m[2].toLowerCase()][i]}`;
  const est = t.match(/^About (\S+) \(estimate\)$/); if (est) return lang === "hi" ? `लगभग ${est[1]} (अंदाज़ा)` : `సుమారు ${est[1]} (అంచనా)`;
  const range = t.match(/^(\D?[\d.,]+) to (\D?[\d.,]+)$/); if (range) return lang === "hi" ? `${range[1]} से ${range[2]}` : `${range[1]} నుంచి ${range[2]}`;
  const per = t.match(/^(\D{0,4}[\d.,]+) per (\w+)( × \d+ = \D{0,4}[\d.,]+)?$/); if (per && PER[per[2]]) return `${PER[per[2]][i]} ${per[1]}${per[3] ?? ""}`;
  return;
}

const MATTER: Record<string, [string, string]> = { logo: ["लोगो", "లోగో"], logos: ["लोगो", "లోగోలు"], photos: ["फ़ोटो", "ఫోటోలు"], images: ["फ़ोटो", "ఫోటోలు"], pictures: ["फ़ोटो", "ఫోటోలు"], videos: ["वीडियो", "వీడియోలు"], text: ["टेक्स्ट", "టెక్స్ట్"], content: ["कंटेंट", "కంటెంట్"], menu: ["मेन्यू", "మెనూ"], "product photos": ["प्रोडक्ट की फ़ोटो", "ప్రోడక్ట్ ఫోటోలు"], "product list": ["प्रोडक्ट की सूची", "ప్రోడక్ట్ జాబితా"] };
/** "send the logo and photos": what the client hands over, when every item is one of the usual ones. */
function matter(t: string, lang: "hi" | "te"): string | undefined {
  const m = t.match(/^(?:(?:send|give|share|provide)s? )?((?:the |all |my |our )?[a-z ]+(?:(?:, | and |, and )(?:the |my |our )?[a-z ]+)*)$/i); if (!m) return;
  const ps = m[1].split(/, and |, | and /).map(x => MATTER[x.trim().toLowerCase().replace(/^(?:the|all|my|our) /, "")]);
  return ps.every(Boolean) ? [...new Set(ps.map(p => p[lang === "hi" ? 0 : 1]))].join(", ").replace(/, ([^,]+)$/, lang === "hi" ? " और $1" : ", $1") : undefined;
}

const HUE: Record<string, [string, string]> = { white: ["सफ़ेद", "తెలుపు"], black: ["काला", "నలుపు"], red: ["लाल", "ఎరుపు"], green: ["हरा", "ఆకుపచ్చ"], blue: ["नीला", "నీలం"], yellow: ["पीला", "పసుపు"], gold: ["सुनहरा", "బంగారు రంగు"], golden: ["सुनहरा", "బంగారు రంగు"], pink: ["गुलाबी", "గులాబీ"], orange: ["नारंगी", "నారింజ"], purple: ["बैंगनी", "ఊదా"], brown: ["भूरा", "గోధుమ రంగు"], grey: ["स्लेटी", "బూడిద రంగు"], gray: ["स्लेटी", "బూడిద రంగు"] };
const SHADE: Record<string, [string, string]> = { soft: ["हल्का", "లేత"], light: ["हल्का", "లేత"], pastel: ["हल्का", "లేత"], dark: ["गहरा", "ముదురు"], deep: ["गहरा", "ముదురు"] };
/** "soft green", "white, gold": colours are always the same few words. */
function hues(t: string, lang: "hi" | "te"): string | undefined {
  const i = lang === "hi" ? 0 : 1, one = t.trim().split(/\s*,\s*|\s+and\s+/i).map(p => { const m = p.toLowerCase().match(/^(?:([a-z]+)\s+)?([a-z]+)$/); return m && HUE[m[2]] && (!m[1] || SHADE[m[1]]) ? (m[1] ? SHADE[m[1]][i] + " " : "") + HUE[m[2]][i] : undefined; });
  return one.every(Boolean) ? one.join(", ") : undefined;
}

const PART = "(Hosting|Domain|Hosting and domain): (the client|you arrange (?:it|them))", WHO_HOSTS = new RegExp(`^${PART}(?:\\. ${PART})?$`);
/** The app writes a few lines to the freelancer: "Hosting: you arrange it". The client reads the same line, and there "you" is the client. So it is turned round. */
export function turned(line: string, me = "the freelancer", client = "you"): string {
  const does = me === "I" ? "I arrange" : me + " arranges", m = line.trim().match(WHO_HOSTS);
  const part = (what: string, who: string) => `${what}: ${who === "the client" ? (client === "you" ? "you take care of it" : client) : who.replace("you arrange", does)}`;
  if (m) return part(m[1], m[2]) + (m[3] ? ". " + part(m[3], m[4]) : "");
  return line.trim() === "Ad spend: paid by the client, separate from your fee" ? `Ad spend: paid by ${client}, separate from ${me === "I" ? "my" : me + "’s"} fee` : line;
}

/** A line in the client's language when every part of it is known. Undefined means it needs a translation. */
export function known(line: string, lang: Lang): string | undefined {
  if (lang === "en") return line;
  const t = line.trim();
  // "Budget: ₹30,000", also when the client typed the second half in their own script.
  const [, label, rest] = t.match(/^([^:“]{3,40}):\s*([^]+)$/) ?? [];
  if (label && WORDS[label]) { const v = known(rest.replace(/^“([^”]+)”$/, "$1"), lang); if (v !== undefined) return `${say(lang, label)}: ${v}`; }
  if (!t || same(t)) return t;
  if (label === "Colours") { const c = hues(rest, lang); if (c) return `${say(lang, label)}: ${c}`; }
  if (WORDS[t]) return say(lang, t);
  const cap = t.charAt(0).toUpperCase() + t.slice(1);
  if (WORDS[cap]) return say(lang, cap);
  const date = dateIn(t, lang) ?? pattern(t, lang) ?? matter(t, lang); if (date) return date;
  // "Home, Shop and Contact": every name has to be known.
  if (/,/.test(t) && !/[.?!:]/.test(t)) { const ps = t.split(/\s*,\s*(?:and\s+)?|\s+and\s+/).map(p => known(p, lang)); if (ps.every(p => p !== undefined)) return ps.join(", "); }
  const ex = t.match(/^Excluded:\s*(.+)$/i);
  if (ex) { const v = known(ex[1], lang); if (v !== undefined) return say(lang, "Not included: {0}", v); }
  for (const { k, re } of SHAPES) {
    const m = t.match(re); if (!m) continue;
    // The client's own words are quoted as they wrote them. Anything else has to be known.
    const parts = m.slice(1).map((p, i) => (new RegExp(`“\\{${i}\\}”`).test(k) ? p : known(p, lang) ?? listed(p, lang)));
    if (parts.every(p => p !== undefined)) return say(lang, k, ...(parts as string[]));
  }
  return undefined;
}
/** "₹30,000 or ₹40,000" */
const listed = (p: string, lang: Lang) => { const ps = p.split(/\s+(?:or|and)\s+/); if (ps.length < 2) return; const k = ps.map(x => known(x, lang)); return k.every(x => x !== undefined) ? k.join(lang === "hi" ? " या " : " లేదా ") : undefined; };

const BACK = new Map(Object.entries(WORDS).flatMap(([en, [hi, te]]) => [[hi, en], [te, en]] as [string, string][]));
/** The English for an answer the client tapped in another language. */
export const english = (s: string): string | undefined => (WORDS[s] ? s : BACK.get(s) ?? (same(s) && !/[\u0900-\u0c7f]/.test(s) ? s : undefined));

const ROMAN_HI = /\b(?:mujhe|humko|hume|humein|hamein|mera|meri|mere|apna|apni|apne|hamara|hamari|chahiye|chahie|chaiye|hai|hain|hoga|hogi|hona|honi|nahi|nahin|aur|lekin|karna|karo|kar|dunga|dungi|denge|bhai|bhaiya|tak|pehle|baad|kitna|kya|accha|thoda|jaldi|banana|banao|banani|liye|wala|wali)\b/g;
const ROMAN_TE = /\b(?:naaku|naku|maaku|maku|naa|maa|kavali|kaavali|undali|vaddu|voddu|cheyyandi|cheyandi|cheyali|avvali|istanu|isthanu|istha|pampistanu|nenu|memu|kosam|lopu|varaku|andi|anna|ippudu|tarvata|taruvata|enta|entha|oka|velu|sare|ledu|undi|chestara)\b/g;
const SURE_HI = /\b(?:mujhe|hume|hamein|mera|meri|apna|apni|hamara|hamari|chahiye|chahie|chaiye|hai|hain|hoga|hogi|nahi|nahin|mein|aur|lekin|karna|karo|kar|karke|dunga|dungi|denge|banana|banao|bana|banani|rakho|rakhna|lagao|lagana|laga|hatao|hata|dono|ke|ki|ka|ko|se|tak|bhi|abhi|baad|pehle|agar|warna|wala|wali|yaar|bhai|usko|isko|raha|rahi|dekhte|dekhenge|sochte|zaroori|zaroorat|zarurat|sirf|bas|hazaar|bola|bole|tha|thi|dena|dijiye|matlab|kuch|kya|kab|pakki|pakka)\b/g;
const SURE_TE = /\b(?:isthe|iste|vasthe|vaste|cheppanu|cheppina|annanu|anukunnam|migatha|petdam|ayithe|aithe|ivvandi|cheyandi|chesi|naaku|naku|maaku|maku|kavali|kaavali|undali|vaddu|voddu|oddu|ledhu|ledu|avasaram|cheyyandi|cheyandi|cheyali|cheyyali|chey|pettandi|pettu|pettali|petti|teeseyandi|teesesey|teeseyyandi|matram|matrame|kuda|kooda|kani|kaani|mariyu|ippudu|tarvata|tarvatha|taruvata|taruvatha|varaku|lopu|nunchi|velu|asalu|akkarledu|chuddam|cheddam|undi|unte|istanu|isthanu|istha|nenu|memu|kosam|gurinchi|alochistunna|lo)\b/g;
const ONLY_HI = /\b(?:chahiye|chahie|chaiye|chahye|nahi|nahin|banwani|banao|lagao|hatao|rakhna|zaroori|karwana)\b/, ONLY_TE = /\b(?:kavali|kaavali|kaavaali|undali|vaddu|voddu|cheyyandi|cheyandi|cheyyali|pettandi|teeseyandi|cheppandi)\b/;
/** The language to offer first: the one the client writes in, also when they type it in English letters. */
export function guessLang(text: string): Lang {
  const hi = (text.match(/[\u0900-\u097f]/g) ?? []).length, te = (text.match(/[\u0c00-\u0c7f]/g) ?? []).length;
  if (hi + te >= 6) return hi >= te ? "hi" : "te";
  // "Mujhe website chahiye": Hindi or Telugu in English letters. Three different words of it, so one "accha" in an English message is not enough.
  const n = (re: RegExp) => new Set((text.toLowerCase().match(re) ?? [])).size, h = n(ROMAN_HI), l = n(ROMAN_TE);
  if (Math.max(h, l) >= 3) return h >= l ? "hi" : "te";
  // A short message has fewer of them. Two sure words that no English sentence uses are enough when they are a fair part of it.
  const all = text.toLowerCase().match(/[a-z]+/g)?.length ?? 0, a = n(SURE_HI), b = n(SURE_TE);
  if (Math.max(a, b) >= 2 && Math.max(a, b) * 9 >= all && a !== b) return a > b ? "hi" : "te";
  // "Website chahiye. Budget 40k max": one word is enough when no English message would ever have it.
  const one = (re: RegExp) => re.test(text) && all <= 16; return one(ONLY_HI) !== one(ONLY_TE) ? (one(ONLY_HI) ? "hi" : "te") : "en";
}
/** Devanagari and Telugu digits as 0-9. The length never changes, so positions stay right. */
export const western = (s: string) => s.replace(/[\u0966-\u096f\u0c66-\u0c6f]/g, c => String((c.charCodeAt(0) - (c.charCodeAt(0) < 0x0c00 ? 0x0966 : 0x0c66))));
/** Rarer ways to type "no" in English letters, as the usual ones. "Vara vadhu" is a bride and groom. The length never changes here either. */
export const spelled = (s: string) => s.replace(/\bnakko\b/gi, "nahin").replace(/\b(?:nako|oddu)\b/gi, "nahi").replace(/(?<!\b(?:vara?|new|nava|and|aur|mariyu|the|a|our|&)\s)\bvadhu(?=\s*(?:[.,!?;\n]|$|andi\b|bro\b|ippudu\b|payment\b))/g, "vaddu");
export const speechTag: Record<Lang, string> = { en: "en-IN", hi: "hi-IN", te: "te-IN" };
