import { aroundWork, dayOpen } from "./dayfor";
import { pastList } from "./stance";
import { VAGUE_NATIVE } from "./nativeWords";
import type { Category, Status } from "./types";

/**
 * The built-in rules for messages written in Devanagari (Hindi) and Telugu script. No AI is needed.
 * Every finding points at the client's exact words.
 */
export interface NativeFind { category: Category; text: string; status: Status; index: number; len: number; why: string; key?: string }

const HI = "\\u0900-\\u097f", TE = "\\u0c00-\\u0c7f";
const JOIN = "[\\u200b-\\u200d]?";
/** Spelling differs from phone to phone: nukta or not, ं or ँ, hidden joiners in Telugu. All of them must match. */
const flex = (w: string) => [...w.normalize("NFC").replace(/\u093c/g, "").replace(/[\u200b-\u200d]/g, "")].map(c =>
  (c === "ं" || c === "ँ" ? "[ंँ]" : /[क-ह]/.test(c) ? `(?:${c}\\u093c?${c === "ज" ? "|\\u095b" : c === "फ" ? "|\\u095e" : c === "ड" ? "|\\u095c" : c === "ढ" ? "|\\u095d" : c === "क" ? "|\\u0958" : c === "ख" ? "|\\u0959" : ""})` : c === " " ? "\\s*" : c) + JOIN).join("");
/** Any of the words, from the start of a word. Telugu adds endings to words, so the end stays open there. */
const any = (hi: string, te: string) => `(?:(?<![${HI}])(?:${hi.split("|").map(flex).join("|")})|(?<![${TE}])(?:${te.split("|").map(flex).join("|")}))`;
const END = `(?![${HI}${TE}])`;
const REST = `[${HI}${TE}\\u200b-\\u200d]*`;

const NUMBER: Record<string, number> = { एक: 1, दो: 2, तीन: 3, चार: 4, पांच: 5, पाँच: 5, छह: 6, छः: 6, सात: 7, आठ: 8, नौ: 9, दस: 10, ఒక: 1, ఒకటి: 1, రెండు: 2, మూడు: 3, నాలుగు: 4, ఐదు: 5, అయిదు: 5, ఆరు: 6, ఏడు: 7, ఎనిమిది: 8, తొమ్మిది: 9, పది: 10 };
const NUM = `(?:\\d[\\d,]*|${Object.keys(NUMBER).sort((a, b) => b.length - a.length).map(flex).join("|")})`;
/** Numbers written as words, for checking a claim against its quote. */
export const nativeNumbers = (s: string) => Object.entries(NUMBER).filter(([w]) => new RegExp(`(?<![${HI}${TE}])${flex(w)}${END}`).test(s)).map(([, n]) => String(n));
const toNum = (s: string) => (/^\d/.test(s) ? s : String(NUMBER[s] ?? NUMBER[Object.keys(NUMBER).find(k => new RegExp("^" + flex(k) + "$").test(s)) ?? ""] ?? s));

const MONTHS: [string, string][] = [["जनवरी|जनवरि", "January"], ["फरवरी|फेब्रुवारी", "February"], ["मार्च", "March"], ["अप्रैल", "April"], ["मई", "May"], ["जून", "June"], ["जुलाई", "July"], ["अगस्त", "August"], ["सितंबर|सितम्बर", "September"], ["अक्टूबर|अक्तूबर", "October"], ["नवंबर|नवम्बर", "November"], ["दिसंबर|दिसम्बर", "December"],
  ["జనవరి", "January"], ["ఫిబ్రవరి", "February"], ["మార్చి|మార్చ్", "March"], ["ఏప్రిల్", "April"], ["మే", "May"], ["జూన్", "June"], ["జూలై|జులై", "July"], ["ఆగస్టు|ఆగస్ట్", "August"], ["సెప్టెంబర్|సెప్టెంబరు", "September"], ["అక్టోబర్|అక్టోబరు", "October"], ["నవంబర్|నవంబరు", "November"], ["డిసెంబర్|డిసెంబరు", "December"]];
const MONTH = `(?:${MONTHS.flatMap(([w]) => w.split("|")).sort((a, b) => b.length - a.length).map(flex).join("|")})`;
const monthOf = (s: string) => MONTHS.find(([w]) => w.split("|").some(x => new RegExp("^" + flex(x) + "$").test(s)))?.[1];

const NOT_AFTER = new RegExp(`^${REST}\\s*(?:(?:वाला|वाली|आइडिया|फीचर|पेज|की|का|के|को|भी|कोई|तो|अब|ఇక|ఇంక|ఏమీ|కూడా|మాత్రం|ఇప్పుడు)\\s*)*(?:${["नहीं चाहिए", "नही चाहिए", "नहीं", "नही", "मत", "जरूरत नहीं", "जरूरत नही", "आवश्यकता नहीं", "వద్దు", "అవసరం లేదు", "అక్కర్లేదు", "అక్కరలేదు", "అవసరంలేదు", "जगह", "बजाय", "के बदले", "బదులు", "బదులుగా", "छोड़ दो", "छोड़ दीजिए", "रहने दो", "हटा दो", "हटाओ", "हटा दीजिए", "निकाल दो", "తీసేయండి", "తీసెయ్యండి", "తొలగించండి"].map(flex).join("|")})${REST}`);
/** "ब्लॉग मत हटाओ" keeps it. */
const STAYS = new RegExp(`^${REST}\\s*(?:(?:को|तो|कभी|మాత్రం|అసలు)\\s*)*(?:${["मत हटा", "मत निकाल", "हटाना मत", "हटाओ मत", "తీసేయకండి", "తీసెయ్యకండి", "తీయకండి", "తీయొద్దు", "తొలగించకండి", "తొలగించవద్దు"].map(flex).join("|")})`);

const FEATURES: [string, string, string, string?][] = [
  [any("ऑनलाइन टेबल बुकिंग|टेबल बुकिंग|ऑनलाइन बुकिंग|बुकिंग", "ఆన్లైన్ టేబుల్ బుకింగ్|టేబుల్ బుకింగ్|ఆన్లైన్ బుకింగ్|బుకింగ్"), "Online booking", "booking", "bookreq"],
  [any("ऑनलाइन पेमेंट|ऑनलाइन भुगतान|पेमेंट|भुगतान", "ఆన్లైన్ పేమెంట్|ఆన్లైన్ చెల్లింపు|పేమెంట్|చెల్లింపు"), "Online payments", "payments", "pay"],
  [`${any("प्रोडक्ट|प्रॉडक्ट|सामान|कपड़े", "ప్రోడక్ట్|ప్రొడక్ట్|ఉత్పత్తు|వస్తువు|బట్టలు")}[^.।!?\\n]{0,25}?(?:${flex("देख")}|${flex("చూ")})`, "Product browsing", "products"],
  [`${any("मोबाइल", "మొబైల్")}[^.।!?\\n]{0,18}?(?:${["ठीक", "अच्छ", "सही", "चल", "फ्रेंडली", "బాగా", "పని చే", "ఫ్రెండ్లీ", "ఫ్రెండ్లి", "కనిపిం"].map(flex).join("|")})`, "Mobile-friendly layout", "mobile"],
  [any("कॉन्टैक्ट फॉर्म|संपर्क फॉर्म", "సంప్రదింపు ఫారం|కాంటాక్ట్ ఫారం|కాంటాక్ట్ ఫామ్|కాంటాక్ట్ ఫార్మ్"), "Contact form", "contact form"],
  [any("लॉगिन|लॉग इन|अकाउंट|अकाउन्ट|खाता", "లాగిన్|లాగ్ ఇన్|అకౌంట్|ఖాతా"), "User accounts", "login", ""],
  [any("एडमिन पैनल|एडमिन डैशबोर्ड|एडमिन", "అడ్మిన్ ప్యానెల్|అడ్మిన్ డాష్బోర్డ్|అడ్మిన్"), "Admin dashboard", "admin panel"],
  [any("ब्लॉग", "బ్లాగ్"), "Blog", "blog"],
  [any("गैलरी|गैलेरी", "గ్యాలరీ|గాలరీ"), "Gallery", "gallery"],
  [any("व्हाट्सएप बटन|व्हाट्सऐप बटन|वॉट्सऐप बटन|वाट्सएप बटन|व्हाट्सप्प बटन", "వాట్సాప్ బటన్|వాట్సప్ బటన్|వాట్సాప్ బట్టన్"), "WhatsApp button", "WhatsApp button"],
  [any("नोटिफिकेशन", "నోటిఫికేషన్"), "Notifications", "notifications"],
  [any("कैश ऑन डिलीवरी", "క్యాష్ ఆన్ డెలివరీ"), "Cash on delivery", "cash on delivery"],
  [any("इन्क्वायरी फॉर्म|इंक्वायरी फॉर्म|पूछताछ फॉर्म", "ఎంక్వైరీ ఫారం|ఎంక్వైరీ ఫామ్"), "Enquiry form", "enquiry form"],
  [any("चैट", "చాట్"), "Chat", "chat"],
  [any("कैटलॉग|कैटलॉग", "క్యాటలాగ్|కేటలాగ్"), "Product catalogue", "catalogue"],
  [any("रिव्यू", "రివ్యూ"), "Reviews", "reviews"],
];

const TYPE_WORDS: [string, string][] = [
  [any("वेबसाइट|वेब साइट|वैबसाइट", "వెబ్సైట్|వెబ్ సైట్"), "website"], [any("ऐप|एप|ऍप", "యాప్|ఆప్"), "app"], [any("लोगो", "లోగో"), "logo"],
  [any("दुकान|दूकान|स्टोर|शॉप", "దుకాణం|షాప్|షాపు|స్టోర్|కొట్టు"), "store"], [any("कपड़े|कपड़ों|कपड़ा", "బట్టల|బట్టలు|దుస్తులు"), "clothing store"], [any("रेस्टोरेंट|रेस्तरां|ढाबा|कैफे|होटल", "రెస్టారెంట్|హోటల్|కేఫ్|ధాబా"), "restaurant"],
  [any("प्रोडक्ट|प्रॉडक्ट|सामान|खरीद|ऑर्डर", "ప్రోడక్ట్|ప్రొడక్ట్|ఉత్పత్తు|వస్తువు|కొన|ఆర్డర్"), "products order"], [any("पेमेंट|भुगतान", "పేమెంట్|చెల్లింపు"), "pay"],
  [any("वीडियो|विडियो|रील", "వీడియో|రీల్"), "videos"], [any("इंस्टाग्राम|सोशल मीडिया|मार्केटिंग|विज्ञापन", "ఇన్స్టాగ్రామ్|సోషల్ మీడియా|మార్కెటింగ్|ప్రకటన"), "social media"], [any("लेख|आर्टिकल", "ఆర్టికల్|వ్యాసం|వ్యాసాలు"), "articles"],
];
/** English hints for the project type, from words in the client's script. */
export const nativeHints = (t: string) => TYPE_WORDS.filter(([re]) => new RegExp(re).test(t)).map(([, w]) => w).join(" ");
export const hasNative = (t: string) => new RegExp(`[${HI}${TE}]`).test(t);
export const nativeInjection = (t: string) => new RegExp(`(?:${["पिछले", "पहले के", "सभी", "सारे", "ऊपर के", "మునుపటి", "ముందు ఇచ్చిన", "అన్ని", "పై"].map(flex).join("|")})[^.।\\n]{0,25}?(?:${["निर्देश", "आदेश", "సూచన", "ఆదేశా"].map(flex).join("|")})[^.।\\n]{0,20}?(?:${["अनदेखा", "नजरअंदाज", "भूल", "मत मान", "పట్టించుకో", "విస్మరిం", "మర్చిపో"].map(flex).join("|")})`).test(t);

/** `t` must already have 0-9 digits (see western). */
export function nativeFinds(t: string): NativeFind[] {
  if (!hasNative(t)) return [];
  const out: NativeFind[] = [];
  const add = (category: Category, text: string, status: Status, m: { index: number; len: number }, why: string, key?: string) => out.push({ category, text, status, ...m, why, key });
  const all = (re: string) => [...t.matchAll(new RegExp(re, "g"))];
  const at = (m: RegExpMatchArray) => { const lead = m[0].length - m[0].trimStart().length; return { index: m.index! + lead, len: m[0].trim().length }; };
  /** "12 मार्च तक चाहिए, 10 मार्च को मैं फोटो भेजूँगा": a part that says when it is due stands by itself. */
  const part = (i: number) => { const own = ((t.slice(0, i).split(/[,;.।!?\n]/).pop() ?? "") + t.slice(i).split(/[,;.।!?\n]/)[0]); return /तक|से पहले|చాలి|కావాలి|లోపు|కల్లా|चाहिए/.test(own) ? own : line(i); };
  const last = (re: string, skip?: RegExp) => { const ms = all(re).filter(m => !skip?.test(skip === THEIR_DAY ? part(m.index! + m[0].length - 1) : line(m.index! + m[0].length - 1))); return ms[ms.length - 1]; };
  const line = (i: number) => (t.slice(0, i).split(/[.।!?\n]/).pop() ?? "") + t.slice(i).split(/[.।!?\n]/)[0];
  // An amount for ads, hosting or an advance is not the budget. A day on which the client sends or pays something is not the delivery.
  const words = (...w: string[]) => new RegExp(w.map(flex).join("|"));
  const SIDE_MONEY = words("विज्ञापन", "होस्टिंग", "डोमेन", "एडवांस", "मेंटेनेंस", "रखरखाव", "हर महीने", "पुराना", "ప్రకటన", "హోస్టింగ్", "డొమైన్", "అడ్వాన్స్", "మెయింటెనెన్స్", "ప్రతి నెల", "పాత");
  const THEIR_DAY = words("भेज", "दे दूं", "दे दूँ", "दूंगा", "दूंगी", "दूँगा", "दूँगी", "देंगे", "ड्राफ्ट", "मीटिंग", "పంపి", "పంపు", "ఇస్తాను", "ఇస్తాం", "డ్రాఫ్ట్", "మీటింగ్");

  /** "लोगो 17 मई तक भेज दो" asks the freelancer. "भेज दूँगा" is the client. */
  const SEND_US = /भेज(?:\s*(?:दो|दें|दीजिए|दीजिये|दीजिएगा|देना)|िए|िएगा|ो)(?![\p{L}\p{M}])/u;
  // "साइट 23 सितंबर तक बना दो": the short word counts when something is asked for. "मेरी साइट पहले से बनी है" and "लोगो भेज दूँगा" are things the client has.
  const SHORT = new RegExp("^" + any("साइट|साईट", "సైట్|సైటు")), ASKED = words("चाहिए", "चाहिये", "बना", "बनवा", "तैयार", "डिजाइन कर", "కావాలి", "చేయ", "చేసి", "తయారు", "కట్ట"), NOT_OURS = words("पुरानी", "दोस्त", "भाई", "పాత", "స్నేహితు", "ఫ్రెండ్"), HAVE = words("पहले से", "पहले ही", "ఇప్పటికే", "ఆల్రెడీ"), SENT = new RegExp("^" + REST + "\\s*(?:(?:मैं|हम|को|నేను|మేము)\\s+)?(?:" + ["भेज", "పంపి", "పంపు"].map(flex).join("|") + ")");
  const goal = all(any("ऑनलाइन स्टोर|ऑनलाइन दुकान|वेबसाइट|वेब साइट|वैबसाइट|ऐप|एप|लोगो|वेबसाईट|वेब साईट|एप्लिकेशन|साइट|साईट", "ఆన్లైన్ స్టోర్|ఆన్లైన్ షాప్|వెబ్సైట్|వెబ్ సైట్|యాప్|లోగో|అప్లికేషన్|సైట్|సైటు")).find(m => {
    const own = line(m.index!), near = t.slice(Math.max(0, m.index! - 25), m.index!), rest = t.slice(m.index! + m[0].length, m.index! + m[0].length + 25);
    if (HAVE.test(near + rest) && !ASKED.test(own.replace(new RegExp(HAVE.source + "\\s*" + flex("बन") + "\\S*"), "")) || SENT.test(rest)) return false;
    return !SHORT.test(m[0].trim()) || ASKED.test(own) && !NOT_OURS.test(near);
  });
  if (goal) add("objective", "Project objective: " + (new RegExp(TYPE_WORDS[2][0]).test(goal[0]) ? "logo" : new RegExp(TYPE_WORDS[1][0]).test(goal[0]) ? "app" : new RegExp(any("स्टोर|दुकान", "స్టోర్|షాప్")).test(goal[0].replace(/^\S+\s*/, "")) ? "online store" : "website"), "Confirmed", at(goal), "The client states what they want built.");

  const about = any("लगभग|करीब|तकरीबन|आसपास", "సుమారు|దాదాపు|ఇంచుమించు");
  const pages = last(`(?:${about}${REST}\\s*)?${NUM}\\s*(?:-\\s*${NUM}\\s*)?${any("पेज|पन्ने|पृष्ठ", "పేజీ|పేజ్")}${REST}`);
  if (pages) {
    const q = pages[0], n = toNum(q.match(new RegExp(NUM))![0]), vague = new RegExp("^" + about).test(q.trim()) || new RegExp(`${NUM}\\s*-\\s*${NUM}`).test(q);
    add("deliverable", vague ? "Approximate page count" : "Page count: " + n, vague ? "Unclear" : "Confirmed", at(pages), vague ? "Approximate. The exact count and page names are not established." : "The page count is explicit.", "pages");
  }

  const designs = last(`${NUM}\\s*(?:अलग\\s*)?${any("डिजाइन|कॉन्सेप्ट|विकल्प|लोगो", "డిజైన్|కాన్సెప్ట్|ఆప్షన్|లోగో")}${REST}`);
  if (designs && new RegExp(TYPE_WORDS[2][0]).test(t)) add("deliverable", "Concepts: " + toNum(designs[0].match(new RegExp(NUM))![0]), "Confirmed", at(designs), "The number of concepts is stated.", "concepts");

  const UNIT = `(?:${["हजार", "लाख", "వేలు", "వేల", "వెయ్యి", "లక్ష"].map(flex).join("|")}|k\\b|K\\b)`;
  const AMOUNT = `(?:₹\\s*)?\\d[\\d,]*(?:\\.\\d+)?\\s*(?:${UNIT}|(?:${["रुपये", "रुपए", "रूपये", "रु", "రూపాయ", "రూ"].map(flex).join("|")}))`;
  const MONEY = any("बजट|खर्च|कीमत", "బడ్జెట్|ఖర్చు|ధర");
  const budget = last(`${MONEY}${REST}[^.।!?\\n]{0,25}?(?:${AMOUNT}|₹\\s*\\d[\\d,]*|\\d[\\d,]{3,})|${AMOUNT}${REST}[^.।!?\\n]{0,14}?${MONEY}|${AMOUNT}${REST}\\s*(?:${["तक", "में", "के अंदर", "లోపు", "వరకు"].map(flex).join("|")})${END}`, SIDE_MONEY);
  if (budget) {
    const q = budget[0].match(new RegExp(`(?:₹\\s*)?\\d[\\d,]*(?:\\.\\d+)?\\s*${UNIT}?`))![0].trim();
    const unit = /[\d,.₹\s]/.test(q.slice(-1)) ? "" : new RegExp(`(?:${flex("लाख")}|${flex("లక్ష")})`).test(q) ? " lakh" : " thousand";
    add("constraint", "Budget: " + (q.startsWith("₹") ? "" : "₹") + q.match(/[₹\d,.\s]+/)![0].trim() + unit, "Confirmed", at(budget), "A specific amount is stated.", "budget");
  }

  // "प्रदर्शनी 20 जून को है", "పెళ్లి మే 3న": the day something happens. Only "by then", "want it", or the site itself makes a day the delivery day.
  const DUE = words("तक", "से पहले", "के पहले", "चाहिए", "चाहिये", "तैयार", "लाइव", "लॉन्च", "लांच", "डिलीवर", "डेडलाइन", "आखिरी", "पूरा", "పూర్తి", "లోపు", "లోగా", "కల్లా", "నాటికి", "కావాలి", "సిద్ధం", "రెడీ", "లైవ్", "లాంచ్", "డెలివరీ", "డెడ్లైన్", "గడువు", "చాలి"), WORK = words("वेबसाइट", "साइट", "ऐप", "लॉन्च", "लांच", "डिलीवर", "डेडलाइन", "आखिरी", "लोगो", "काम", "प्रोजेक्ट", "వెబ్సైట్", "సైట్", "యాప్", "లాంచ్", "డెలివరీ", "డెడ్లైన్", "గడువు", "లోగో", "పని", "ప్రాజెక్ట్", "చివరి", "తుది");
  const OCCASION = words("शादी", "विवाह", "प्रदर्शनी", "मेला", "उत्सव", "समारोह", "कार्यक्रम", "इवेंट", "फंक्शन", "परीक्षा", "एग्जाम", "जन्मदिन", "बर्थडे", "सालगिरह", "उद्घाटन", "ओपनिंग", "त्योहार", "पार्टी", "एक्सपो", "पूजा", "सगाई", "खुल", "పెళ్లి", "పెళ్ళి", "వివాహం", "ప్రదర్శన", "జాతర", "పండుగ", "వేడుక", "కార్యక్రమం", "ఈవెంట్", "ఫంక్షన్", "పరీక్ష", "ఎగ్జామ్", "పుట్టినరోజు", "బర్త్డే", "వార్షికోత్సవం", "ప్రారంభోత్సవం", "ఓపెనింగ్", "పార్టీ", "ఎక్స్పో", "పూజ", "నిశ్చితార్థం", "తెరుస్");
  const bit = (m: RegExpMatchArray) => { const i = at(m).index, j = m.index! + m[0].length, front = t.slice(0, i).split(/[,;.।!?\n]|\s(?:और|लेकिन|पर|मगर|కానీ|మరియు|and|but)\s/).pop() ?? ""; return { front, back: t.slice(j).split(/[,;.।!?\n]/)[0] }; };
  /** due: the work has to be ready. event: something else happens. "": only a day. */
  const role = (m: RegExpMatchArray) => {
    const { front, back } = bit(m), own = front + m[0] + back, is = /^\s*(?:(?:को|से)\s*)?(?:(?!(?:तक|पहले|चाहिए|तैयार|लाइव|चालू|साइट|वेबसाइट)(?=\s))\S+\s+){0,2}?(?:है|हैं|होगी|होगा|होंगे|होनी|होना|हो रही|हो रहा|शुरू)/.test(back) || (/^\s*(?:తేదీ\S*\s*)?(?:న\s*)?(?:(?!(?:లోపు|లోగా|నాటికి|కల్లా|కావాలి|రెడీ|లైవ్|సిద్ధం|సైట్|పూర్తి)(?=\s))\S+\s+){0,2}?(?:ఉంది|ఉన్నాయి|ఉంటుంది|జరుగు\S*|అవుతుంది|అవుతోంది|మొదల\S*|వస్తుంది)/.test(back) || (/^\s*న?\s*$/.test(back) && /న\s*$/.test(m[0] + back)));
    if (WORK.test(front) && !OCCASION.test(front)) return DUE.test(own) || is ? "due" : "";
    if ((is || /^\s*(?:న|को|ని)\s/.test(back) && OCCASION.test(front) && !WORK.test(front)) && front.trim()) return "event";
    return DUE.test(own) ? "due" : OCCASION.test(own) ? "event" : "";
  };
  const days = all(`(?:(?<![\\d.,₹])\\d{1,2}\\s*${MONTH}${REST}|${MONTH}${END}\\s*\\d{1,2}(?!\\d))(?:,?\\s*\\d{4})?`), named = (m: RegExpMatchArray) => { const w = m[0].match(new RegExp(MONTH))![0]; return `${m[0].replace(/\d{4}/, "").match(/\d{1,2}/)![0]} ${monthOf(w) ?? w}${m[0].match(/\d{4}/) ? " " + m[0].match(/\d{4}/)![0] : ""}`; };
  const open = dayOpen(t), aside = (m: RegExpMatchArray) => { const { front, back } = bit(m); return aroundWork(front, back); }, ours = days.filter(m => !THEIR_DAY.test(part(m.index! + m[0].length - 1).replace(SEND_US, " ")) && !aside(m)), event = ours.filter(m => role(m) === "event").pop(), date = ours.filter(m => role(m) === "due").pop() ?? (open ? undefined : ours.filter(m => !role(m)).pop());
  if (event) add("date", "Event date: " + named(event), "Confirmed", at(event), "This is the day of the event. Ask by when the work has to be ready.", "event");
  if (date) {
    const w = date[0].match(new RegExp(MONTH))![0], day = date[0].replace(/\d{4}/, "").match(/\d{1,2}/)![0], year = date[0].match(/\d{4}/)?.[0];
    add("date", `Delivery date: ${day} ${monthOf(w) ?? w}${year ? " " + year : ""}`, "Confirmed", at(date), year ? "A specific date is stated." : "A day and month are stated. The year is not.", "deadline");
  }

  for (const [re, label, word, key] of FEATURES) {
    const m = all(re)[0]; if (!m) continue;
    const next = t.slice(m.index! + m[0].length, m.index! + m[0].length + 70), no = STAYS.test(next) ? null : next.match(NOT_AFTER) ?? (pastList(next) ? pastList(next).match(NOT_AFTER) : null);
    if (no) add("feature", "Excluded: " + word, "Confirmed", { index: m.index!, len: m[0].length + no[0].length }, "The client says they do not want this. Keep it out of the scope.", word === "login" ? "accounts" : undefined);
    else add("feature", label, "Confirmed", at(m), label === "Online booking" ? "Requested. How it works (reservation or ordering) is still open." : "The capability is explicitly requested. Implementation details may remain open.", key || undefined);
  }

  const gateway = last(any("रेजरपे|रेजर पे|पेटीएम|यूपीआई|फोनपे|फोन पे|गूगल पे", "రేజర్పే|రేజర్ పే|పేటీఎం|యూపీఐ|ఫోన్పే|ఫోన్ పే|గూగుల్ పే"));
  if (gateway) {
    const names: [string, string][] = [["रेजर|రేజర్", "Razorpay"], ["पेटीएम|పేటీఎం", "Paytm"], ["यूपीआई|యూపీఐ", "UPI"], ["फोन|ఫోన్", "PhonePe"], ["गूगल|గూగుల్", "Google Pay"]];
    add("decision", "Payment gateway: " + (names.find(([w]) => w.split("|").some(x => new RegExp("^" + flex(x)).test(gateway[0])))?.[1] ?? gateway[0]), "Confirmed", at(gateway), "A gateway is named.", "gateway");
  }
  const collect = last(`${any("दुकान|दूकान|स्टोर|शॉप", "దుకాణం|షాప్|స్టోర్")}${REST}\\s*(?:(?:${["से", "पर आकर", "నుంచి", "నుండి", "కి వచ్చి"].map(flex).join("|")})\\s*)?(?:[^.।!?\\n]{0,14}?)(?:${["ले जा", "ले लें", "लेंगे", "उठा", "తీసుకు", "తీసుకెళ్"].map(flex).join("|")})${REST}`);
  if (collect) add("decision", "Fulfilment: in-store collection", "Confirmed", at(collect), "Order handling is described.", "fulfilment");
  else { const home = last(any("होम डिलीवरी|घर तक डिलीवरी|घर पर डिलीवरी", "హోమ్ డెలివరీ|హోం డెలివరీ|ఇంటికి డెలివరీ")); if (home) add("decision", "Fulfilment: home delivery", "Confirmed", at(home), "The client says how customers get their orders.", "fulfilment"); }

  // "फ़ोटो मैं दूँगा", "ఫోటోలు నేను ఇస్తాను"
  const THING = any("फोटो|तस्वीर|कंटेंट|टेक्स्ट|मेन्यू|मेनू|लोगो|वीडियो|होस्टिंग|डोमेन", "ఫోటో|ఫొటో|కంటెంట్|టెక్స్ట్|మెనూ|మెను|లోగో|వీడియో|హోస్టింగ్|డొమైన్");
  const GIVE = `(?:${["दूंगा", "दूंगी", "देंगे", "दे दूंगा", "दे दूंगी", "भेजूंगा", "भेजूंगी", "भेजेंगे", "भेज दूंगा", "भेज दूंगी", "ఇస్తాను", "ఇస్తాం", "ఇస్తాము", "పంపిస్తాను", "పంపిస్తాం", "పంపుతాను", "పంపుతాం"].map(flex).join("|")})`;
  const ME = `(?:${["मैं", "हम", "నేను", "మేము", "మేమే", "నేనే"].map(flex).join("|")})`;
  for (const m of all(`(?:${ME}${REST}\\s*)?${THING}[^.।!?\\n]{0,30}?${GIVE}${REST}`)) {
    const host = new RegExp(["होस्टिंग", "डोमेन", "హోస్టింగ్", "డొమైన్"].map(flex).join("|")).test(m[0]);
    add("responsibility", "Client responsibility: " + m[0].trim(), "Confirmed", at(m), "Responsibility is assigned explicitly.", host ? "hosting" : "content");
  }

  const DESIGN = any("डिजाइन|वेबसाइट|लुक|लोगो", "డిజైన్|వెబ్సైట్|లుక్|లోగో");
  for (const v of VAGUE_NATIVE) {
    const w = any(v.hi, v.te);
    const m = last(v.near ? `${w}${REST}\\s*(?=(?:\\S+\\s+)?${DESIGN})|(?<=${DESIGN}${REST}\\s*(?:\\S+\\s+)?)${w}${REST}` : `${w}${REST}`);
    if (!m || (v.key === "budget" && budget) || (v.key === "deadline" && date)) continue;
    const q = at(m), said = t.slice(q.index, q.index + q.len);
    add(v.key === "deadline" ? "date" : "design", `${v.key === "deadline" ? "Deadline wording" : "Vague wording"}: “${said}”`, "Unclear", q, v.why, v.key);
  }
  return out;
}
