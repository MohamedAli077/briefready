import type { ChatMsg } from "../chat";
import { last } from "../details";
import { moneyRefused } from "../refused";
import { amounts, type Said } from "./money";

/** One line of a conversation. "client" also covers a plain pasted message, which always comes from the client. */
export interface Line { who: "client" | "me"; text: string; at?: string; from?: string }
export type Role = "budget" | "quote" | "counter" | "old" | "paid" | "advance" | "total" | "expense" | "adspend" | "other";
export interface Money extends Said { role: Role; line: number; who: Line["who"]; what?: string; included?: string[] }
export interface Offer { money: Money; by: Line["who"]; line: number }
export interface Commercial {
  all: Money[];
  budget?: { min?: number; max: number; cur: string; cap: boolean; approx: boolean; every?: Said["every"]; quote: string; line: number };
  /** The freelancer's latest price, from their own message or as the client repeats it. */
  quote?: Money;
  counter?: Money;
  old: Money[]; paid: Money[]; advance?: Money; expenses: Money[]; adspend?: Money;
  /** Set only when one offer was open and the other side clearly said to go ahead. */
  agreed?: { money: Money; offer: string; yes: string };
  /** Somebody only said "ok" or sent a thumbs up after a price. Ask before treating it as agreed. */
  maybe?: { money: Money; offer: string; yes: string };
}

export const EXPENSES: [RegExp, string][] = [[/\bdomain\b|डोमेन|డొమైన్/i, "Domain name"], [/\bhosting\b|\bserver\b|\bcloud\b|होस्टिंग|హోస్టింగ్/i, "Hosting"], [/\bssl\b/i, "SSL certificate"], [/\bplugins?\b/i, "Plugins"], [/\bapi\b/i, "API usage"], [/\bsms\b|\botp charges\b/i, "SMS charges"],
  [/whatsapp (?:business |api |message |charges)/i, "WhatsApp messages"], [/stock (?:images?|photos?|videos?)/i, "Stock images"], [/\bfonts?\b/i, "Fonts"], [/\bsubscriptions?\b|\blicen[cs]es?\b/i, "Software subscription"], [/\bmaintenance\b|\bamc\b|\bsupport\b/i, "Maintenance"]];
const ADS = /\b(?:ad|ads|advert\w*|google ads|meta ads|facebook ads|boost\w*)\s*(?:spend\w*|budget|money|kharcha|cost)?\b/i;
const BUDGET = /(?:\bnot|n['’]?t) (?:cross|exceed|go (?:above|over|beyond))\b|\bse (?:zyada|jyada|upar) (?:na?hi+n?)\b|\b(?:budget|afford|spend|stretch|kharcha|kharch|maximum|max)\b|बजट|బడ్జెట్/i;
/** "Photos bhej di hain", "I sent the logo": sent, but not money. The words are blanked out, so every place in the text stays the same. */
const FILES = "photos?|pictures?|pics?|images?|files?|logos?|videos?|content|text|details?|docs?|documents?|menu|list|samples?|links?|references?|designs?|catalog(?:ue)?s?|pdfs?|brochures?|guides?|guidelines?|flyers?|ppts?|sheets?|कैटलॉग|गाइड|पीडीएफ|ब्रोशर|కేటలాగ్|బ్రోచర్|గైడ్|फोटो\\S*|फ़ोटो\\S*|तस्वीर\\S*|फाइल\\S*|फ़ाइल\\S*|लोगो|वीडियो|कंटेंट|टेक्स्ट|डिटेल\\S*|मेनू|लिस्ट|लिंक|सामग्री|ఫోటో\\S*|చిత్రా\\S*|ఫైల్\\S*|లోగో\\S*|వీడియో\\S*|కంటెంట్\\S*|వివరాలు|మెనూ|మెను|లిస్ట్|లింక్\\S*";
const CASH_WORD = "\\d|₹|\\$|\\b(?:advance|payments?|deposit|money|amount|balance|paise|paisa|dabbulu?|upi|fees?)\\b|एडवांस|पेमेंट|भुगतान|पैसे|यूपीआई|అడ్వాన్స్|పేమెంట్|డబ్బు|యూపీఐ";
const GAVE = "bhej\\w*(?:\\s?(?:di\\w*|chuk\\w*))?|de\\s?di\\w*|pamp\\w*|icch?\\w*|ich\\w*|sent|shared|given|भेज\\S*(?:\\s*(?:दि|दी|चुक)\\S*)?|दे\\s*(?:दि|दी)\\S*|పంప\\S*|పంపి\\S*|ఇచ్చ\\S*";
const SENT_FILES = new RegExp(`(?<![\\p{L}\\p{M}])(?:${FILES})(?![\\p{L}\\p{M}])(?:(?!${CASH_WORD})[^.?!।\\n]){0,30}?\\s(?:${GAVE})|\\b(?:sent|shared|gave|given|send|share|give)\\s+(?:(?:you|the|my|our|all|some|a|few|you)\\s+){0,3}(?:(?!${CASH_WORD})\\w+\\s+)?(?:${FILES})\\b(?!\\s+(?:advance|payment|money|amount|fee))`, "giu");
/** "I sent the logo with ₹8,500", "logo sent ₹8,000 via UPI": the money went along with the file. "Photos sent, ₹45,000 mein site" is a price. */
const ALONG = /^\s*(?:(?:along\s+)?with|and|&|\+|plus|aur|और|మరియు)?\s*(?:the\s+|my\s+|a\s+|an\s+|your\s+)?(?:advance\s+|deposit\s+|payment\s+)?(?:of\s+)?(?:₹|rs\.?|inr)?\s?\d[\d,]{2,}(?:\.\d+)?k?(?![\d,]*\s*(?:mein|mei|me|main|में|lo\b|లో|is\b|budget|total|max|tak|for\b|ka\b|ke\b|का|के))/i;
export const noFiles = (t: string) => t.replace(SENT_FILES, (m, ...rest) => (ALONG.test(t.slice((rest[rest.length - 2] as number) + m.length)) || /\s(?:ke liye|kosam|के लिए|కోసం)\s/i.test(m) ? m : " ".repeat(m.length)));
/** "₹45,000 mein", "₹45,000 లో": a price for the work, whatever was sent as well. */
const FOR_IT = /^\s*(?:mein|mei|me|main|में|lo|లో)(?![\p{L}\p{M}])/iu;
/** "… including ₹6,000 for ads": what stands before it is the whole amount. */
const PART_OF = /\b(?:including|incl\.?|includes?|of which|out of which)\b/i;
/** "₹45,000 mein site chahiye UPI se bhej diye": a new thought starts after the wish, also without a full stop. */
const thought = (t: string, at: number) => { let from = 0; for (const m of t.matchAll(/(?<![\p{L}\p{M}])(?:cha(?:hiye|hie|iye|hye|ie)|chahie|ka+[vw]a+li+|kaavali|चाहिए|चाहिये|కావాలి)(?:\s+(?:hai|है))?\s+/giu)) { const end = m.index! + m[0].length; if (end > at) return t.slice(from, end); from = end; } return t.slice(from); };
const PAID = /\b(?:already|have|i'?ve|we'?ve)\s+(?:already\s+)?(?:paid|sent|transferred|given)\b|\b(?:paid|sent|transferred|received|gave|bhej diya|bhej diye|de diya|de diye|kar diya|pampinchanu|ichanu|(?:g ?|phone ?)?(?:pay|upi|gpay|phonepe|paytm|neft|imps|transfer|deposit|jama|payment) ches(?:a|aa|anu|esa\w*|amu)|bhej (?:di|chuk\w*)|bhej[aei]|de di|(?:transfer|pay|payment|jama) (?:ki(?:ya|ye|a)|kar (?:di\w*|chuk\w*))|chuka (?:diy\w*|chuk\w*)|kar chuk\w*|daa?l diy\w*|di(?:ya|ye) (?:hain?|tha|the)|pamp(?:anu|amu|esa\w*|inchamu|inches\w*)|icch?(?:anu|amu|esa\w*)|katt(?:anu|amu|esa\w*)|ves(?:anu|esa\w*)|chellinch\w*)\b|\bpayment\b[^.?!]{0,20}\b(?:done|made|completed?|successful|credited)\b|\bcredited\b|(?:भेज|दे|डाल|चुका|जमा कर)\s*(?:दि(?:या|ए|ये)|दी|चुक\S*)|भेज(?:ा|ी|े(?!ं))(?!ए|ग)|(?:भुगतान|पेमेंट|ट्रांसफर|ट्रांसफ़र|जमा) (?:कि(?:या|ए|ये)|कर (?:दि|दी|चुक))|दि(?:ए|ये|या) (?:हैं?|था|थे)|పంపించేశా|పంపించా(?:ను|ము|ం)|పంపా(?:ను|ము|ం)|పంపేశా|ఇచ్చా(?:ను|ము|ం)|ఇచ్చేశా|కట్టా(?:ను|ము|ం)|కట్టేశా|చెల్లించేశా|చెల్లించా(?:ను|ము|ం)|వేశా(?:ను|ము|ం)|వేసేశా|(?:పేమెంట్|పే|ట్రాన్స్\S*|జమ|డిపాజిట్|యూపీఐ)\s*చే[శస]ా|(?:पैसे |रुपये )?डाल(?:े|ा) (?:हैं?|था|थे)/i;
/** "₹20,000 kal bhejunga": a transfer that will come. It says nothing about the whole price. */
const WILL_SEND = /\b(?:will|'ll|shall|going to)\s+(?:\w+\s+)?(?:send|transfer|deposit)\b|\b(?:bhejunga|bhejungi|bhejenge|bhej (?:dunga|dungi|denge)|pampist\w*|pamputh?a\w*|(?:upi|gpay|phonepe|transfer|jama|pay) ches?th?a(?:nu|mu))\b|भेज(?:ूंगा|ूँगा|ूंगी|ूँगी|ेंगे| दूंगा| दूँगा| दूंगी| देंगे)|పంపిస్తా|పంపుతా/i;
const FUTURE = /\b(?:will|'ll|going to|shall|kal|tomorrow|dunga|dungi|denge|bhejunga|isthanu|istanu|pampistha\w*|after|once|before)\b|दूंगा|दूँगा|భేజ|ఇస్తాను|పంపిస్తాను/i;
const ADVANCE = /\b(?:advance|upfront|up front|token|deposit|booking amount)\b|एडवांस|అడ్వాన్స్/i;
const OLD = /\b(?:old|earlier|previous|last|original|initial|first|pehle (?:ka|ki|wala)|purana)\s+(?:\w+\s+)?(?:estimate|quote|quotation|price|rate|offer)\b/i;
const FEE = /\b(?:quote[ds]?|quotation|estimate[ds]?|(?:management |design |development |professional |service |my |your )fees?|charge[ds]?|(?:my|your|our|aapka|aapki|tumhara|final|total)\s+(?:\w+\s+)?(?:price|rate|cost|quote|quotation|amount|charges?)|will cost|it costs|can (?:do|complete|build|make|finish|deliver) (?:it|this|that|the \w+)?|development)\b/i;
// The word is found first and only then the words in front of it are looked at. The other way round a very long line takes minutes.
const YOURS = /\b(?:your|aapka|aapki|aapke|tumhara|mee|nee)\s+(?:\S+\s+){0,2}?(?:quote|quotation|price|rate|fees?|estimate|charges?|cost)\b|\byou (?:quoted|said|charge)\b|\b(?:bola|bole|kaha|bataya|bataye) (?:tha|the|thi)\b(?<!\b(?:maine|humne|hamne)\b.*)|\b(?:annaru|cheppaa?ru|chepperu|cheppinaru)\b(?<!\b(?:nenu|memu)\b.*)|(?:बोला|बोले|कहा|बताया) (?:था|थे)(?<!मैंने.*)|(?:చెప్పారు|అన్నారు)(?<!నేను.*)/i;
const ASKS = /\b(?:can you do|could you do|do it (?:for|in|at)|will you do|how about|what about|make it|kar do(?:ge|gi)?|kar denge|karoge|(?:mein|me|mei|main) ho (?:jay?ega|jay?e?gi|paa?y?ega|sakta)|(?:lo|ki) ches?th?aa?r?a|mein karo|lo avutunda|ki chestara|ki chesthara|final (?:kar\w*|cheyy?\w*|chey\w*)|reduce|negotia\w*|discount|settle)\b|में हो जाएगा|कर दोगे|లో అవుతుందా|కి చేస్తారా/i;
/** "Budget 35,000 kar do": the client sets a new budget. "35,000 mein kar do" without that word is still an offer. */
/** "Reduce the budget to 35,000": a new budget, not a question about your price. */
const BUDGET_TO = /\b(?:reduce|cut|lower|drop|bring|decrease|increase|raise|set|change|move)\s+(?:the |my |our )?budget\s+(?:down |up )?to\s*$/i;
/** "It will save 4,000", "5,000 off": a difference, never the whole budget. */
const SAVES = /\b(?:sav(?:e|es|ed|ing)|discount(?: of)?|reduc(?:e|es|ed|ing)\s+(?:\w+\s+){0,3}by|refund(?: of)?|cheaper by|less by)\s+(?:us\s+|me\s+)?(?:about\s+|around\s+|at least\s+)?$/i, OFF = /^\s*(?:rupees\s+|rs\s+)?(?:off\b|discount\b|less\b(?!\s+than)|cheaper\b|refund\b)/i;
const SETS = /\b(?:budget|kharcha)\b[^?]*$/i, SET_DO = /^\s*(?:rupees|rs|tak)?\s*(?:kar\s?(?:do|dena|dijiye|lo|lete|denge)|karo|cheyandi|cheyyandi|cheddam)\b/i;
/** "Only 15,000 remains", "the balance is 20,000": what is still to be paid. The full price is another amount. */
const OWED_AFTER = /^\s*(?:rupees\s+|rs\s+)?(?:(?:is|are|still|only|now|amount|payment)\s+)*(?:remain(?:s|ing)?\b|pending\b|outstanding\b|due\b(?!\s+date)|left to pay|to be paid|baa?ki\b|migil\w+|बाकी|మిగిల)/i, OWED_BEFORE = /(?:\b(?:remaining|balance|outstanding|pending|baa?ki|owe(?: you)?|left to pay)|बाकी|మిగిలిన)(?:\s+(?!budget)\S+){0,3}\s*$/i;
/** "₹10,000 per month plus ₹5,000 setup": paid once, next to something that comes back. */
const SETUP = /^\s*(?:rupees?\s+|rs\s+)?(?:for\s+)?(?:the\s+)?(?:one[- ]time\s+)?(?:set[- ]?up|joining|onboarding|one[- ]time)\b/i;
const TOTAL = /\b(?:entire|whole|full|complete|total|poora|pura)\b/i;

/** Paid again and again after the work is finished: not what the client pays for the work itself. */
const UPKEEP = /\bafter (?:the |it (?:is|goes) )?(?:launch\w*|live|delivery|handover)\b|\bonce (?:it|the \w+) (?:is|goes) live\b|\b(?:maintain\w*|upkeep|look(?:ing)? after)\b|\b(?:keep|update|updating) (?:the |our |my )?(?:web ?site|site|app)\b/i;
/** "My cousin paid 3,000 for hers": somebody else's money. */
const THEIR_MONEY = /\b(?:cousin|friend|brother|sister|uncle|aunt\w*|neighbou?r|competitor|rival|someone|somebody|dost)\b[^.?!\n]*\b(?:paid|pays|spent|gave|charged)\b(?!\s+(?:to )?you\b)/i;

/** "My receptionist costs me 15,000 a month", "rent is 40,000", "our yearly budget is 6 lakh": money of the business, not for this work. */
const RUNNING = /\b(?:salary|salaries|wages|rent|turnover|revenue|kiraya|kiraaya|tankhwah|jeetam|addhe|adde)\b(?!\s+(?:page|calculator|slip|app|site|website|module|system|software))[^.?!\n]*$|\bcosts (?:me|us)\s+(?:about |around )?(?:₹|rs\.?|inr)?\s*$|किराय[ाे]|तनख़?्?वाह|वेतन|అద్దె|జీతం/i;
const YEARLY = /\b(?:yearly|annual|whole[- ]year)\s+(?:\w+\s+)?budget\b/i, THE_WORK = /\b(?:web ?site|site|app|logo|video|design|project|store|shop)\b|वेबसाइट|వెబ్‌?సైట్/i;
/** "Ma cousin shop ki 1 lakh ayyindi", "board banane wala 7 hazaar le raha hai": what somebody else paid or takes. */
const PERSON = /\b(?:cousin|friend|brother|sister|uncle|neighbou?r|competitor|dost|padosi|snehitudu|snehithudu)\b/i, WENT = /^\s*(?:rupees|rs|rupaye)?\s*(?:ayy?ind[iy]|ayyay\w*|ayindh?i|lag(?:e|a|aye|aaye)\b|kharch\w*|mein (?:bana|bani|banwa\w*))/i;
const TAKER = /\b\w+\s?(?:wala|wale|waala|waale|wali)\s*$/i, TAKES = /^\s*(?:rupees|rs|rupaye)?\s*(?:le raha|le rahe|le rahi|leta|lete|leti|maang\w*|mang\w*)\b/i;
/** A budget for something next to the project: "hosting budget", "budget for photography". */
const SIDE = "ads?|advert\\w*|hosting|domain|server|maintenance|upkeep|photo\\w*|print\\w*|travel|old|previous|last|earlier|sms";
const SIDE_BUDGET = new RegExp(`\\b(?:${SIDE})(?:\\s+\\w+)?\\s+(?:budget|allowance)\\b|\\bbudget\\s+(?:for|of)\\s+(?:the\\s+|our\\s+)?(?:${SIDE})\\b|(?:विज्ञापन|होस्टिंग|डोमेन|मेंटेनेंस|ప్రకటన\\S*|హోస్టింగ్|డొమైన్|మెయింటెనెన్స్)\\s+(?:\\S+\\s+)?(?:बजट|బడ్జెట్)`, "i");
/** "The photographer gets 9,000 separately." */
const APART = /\b(?:separately|separate|alag(?: se)?|vidiga|veruga)\b|अलग|వేరుగా/i;
/** "28,000 after sign-off": the second part of a price. */
const PART_AFTER = /^\s*(?:rupees\s+|rs\s+)?(?:(?:will be paid|to be paid|paid)\s+)?(?:after|on|at|once|when|upon)\s+(?:the\s+|it\s+is\s+|we\s+|you\s+)?(?:final\s+)?(?:sign|deliver|complet|finish|launch|approv|hand ?over|half|end\b)/i;

/** Splits a message where the subject changes, so "budget is 50k, but your quote is 35k" gives two different facts. */
function pieces(text: string): { at: number; t: string }[] {
  const out: { at: number; t: string }[] = []; let from = 0;
  for (const m of text.matchAll(/[.!?](?=\s|$)|[\n;।]|,?\s+(?:but|lekin|kaa?ni|par|however|whereas|while|and|aur|और|लेकिन|కానీ|మరియు)\s+|,(?!\d)/gi)) { out.push({ at: from, t: text.slice(from, m.index! + (/^[?]/.test(m[0]) ? 1 : 0)) }); from = m.index! + m[0].length; }
  out.push({ at: from, t: text.slice(from) });
  return out;
}

function roles(line: Line, n: number): Money[] {
  const found = amounts(line.text), parts = pieces(line.text), out: Money[] = [];
  found.forEach((s, i) => {
    const k = parts.findIndex((p, j) => s.index >= p.at && s.index < (parts[j + 1]?.at ?? Infinity)), p = parts[Math.max(0, k)], t = p.t;
    const before = t.slice(0, s.index - p.at), after = t.slice(s.index - p.at + s.len), prev = found[i - 1];
    const included = /\b(?:including|includes?|included|inclusive|with|ke saath|milake)\b/i.test(after) ? EXPENSES.filter(([re]) => re.test(after)).map(x => x[1]) : [];
    let role: Role, what: string | undefined;
    // "Budget 60,000 including 20,000 upfront": the word belongs to the amount next to it, and the other one keeps its own meaning.
    const now = noFiles(thought(t, s.index - p.at)), adv = ADVANCE.test(now) ? t.match(ADVANCE) : null, near = (x: Said) => { const a = x.index - p.at, b = a + x.len, i = adv!.index!, j = i + adv![0].length; return a >= j ? a - j : i - b; };
    const upfront = !!adv && !found.some(x => x !== s && x.index >= p.at && x.index < p.at + t.length && near(x) < near(s));
    // "₹30,000 per month including ₹6,000 for ads": the first one is everything, only the second one is for the ads.
    const whole = line.who === "client" && ADS.test(t) && !ADS.test(before) && PART_OF.test(after) && !ADS.test(after.slice(0, after.search(PART_OF)));
    // "I sent the photos and the ₹7,000 payment": the verb stands before the "and".
    const carried = k > 0 && PAID.test(parts[k - 1].t) && /^\s*(?:the|my|your|a|also)?\s*$/i.test(before) && /^\s*(?:payment|advance|deposit|money|amount)?\s*(?:(?:via|by|through)\s+\w+)?\s*$/i.test(after);
    const outOf = prev && /\bout of\b|\bof the\b|\bmein se\b|\bme se\b|में से/i.test(line.text.slice(prev.index + prev.len, s.index));
    const cost = included.length ? undefined : EXPENSES.find(([re]) => re.test(before)) ?? EXPENSES.find(([re]) => re.test(after));
    const no = line.who === "client" ? moneyRefused(line.text, s.index, s.len) : undefined, tied = no?.kind === "cond";
    // "₹30,000 is too high": your price as they repeat it. An old or open amount is no budget either.
    if (no && !tied) role = no.label === "Price turned down" ? "quote" : no.label === "Deposit only" ? "advance" : "other";
    else if (outOf) role = "total";
    else if (line.who === "client" && (SAVES.test(before) || OFF.test(after))) role = "other";
    else if (line.who === "client" && BUDGET_TO.test(before) && !/\?/.test(t)) role = "budget";
    else if (!s.every && SETUP.test(line.text.slice(s.index + s.len)) && found.some(x => x.every)) { role = "expense"; what = "One-time setup"; }
    else if (OLD.test(t)) role = "old";
    else if (whole) role = "budget";
    else if (ADS.test(t) && !FEE.test(before)) role = "adspend";
    else if (SIDE_BUDGET.test(t)) { role = "expense"; what = cost?.[1]; }
    else if (line.who === "client" && APART.test(t) && !/\bbudget\b|बजट|బడ్జెట్/i.test(t)) role = "other";
    else if (line.who === "client" && PART_AFTER.test(after) && !BUDGET.test(before) && !TOTAL.test(t)) role = "other";
    else if (s.every && UPKEEP.test(t) && !/\bbudget\b/i.test(before)) { role = "expense"; what = "Maintenance"; }
    else if (line.who === "client" && THEIR_MONEY.test(before)) role = "other";
    else if (line.who === "client" && (RUNNING.test(before) || (YEARLY.test(before) && !THE_WORK.test(t)) || (PERSON.test(before) && WENT.test(after)) || (TAKER.test(before) && TAKES.test(after)))) role = "other";
    else if (cost && !BUDGET.test(before)) { role = "expense"; what = cost[1]; }
    else if (line.who === "client" && !/\bbudget\b|बजट|బడ్జెట్/i.test(t) && (OWED_AFTER.test(after) || OWED_BEFORE.test(before))) role = "other";
    else if (((PAID.test(now) && !FOR_IT.test(after) && !/^\s*(?:is|hai)?\s*(?:my|the|our)?\s*(?:total\s+)?budget\b/i.test(after)) || carried) && !FUTURE.test(now) && !/\bbudget\b|बजट|బడ్జెట్/i.test(before)) role = "paid";
    else if (line.who === "client" && WILL_SEND.test(now) && !BUDGET.test(t) && !TOTAL.test(t) && !upfront) role = "other";
    else if (upfront) role = "advance";
    else if (line.who === "client" && SETS.test(before) && SET_DO.test(after) && !/\?/.test(t) && !YOURS.test(t)) role = "budget";
    else if (line.who === "client" && YOURS.test(t)) role = "quote";
    else if (line.who === "client" && (ASKS.test(t) || (/\?\s*$/.test(t) && !BUDGET.test(before)))) role = "counter";
    else if (BUDGET.test(t) && line.who === "client") role = "budget";
    else if (FEE.test(t)) role = "quote";
    else if (TOTAL.test(t)) role = "total";
    else if (line.who === "me") role = BUDGET.test(t) ? "budget" : "quote";
    // "20k but I can stretch to 25k": the second amount belongs to the same subject as the first.
    else role = prev && out[i - 1]?.role === "budget" ? "budget" : s.every || s.unit ? "quote" : "budget";
    // "40,000 unless my boss says no" is no budget yet.
    if (tied && role === "budget") role = "other";
    out.push({ ...s, role, line: n, who: line.who, what, included: included.length ? included : undefined });
  });
  return out;
}

const GO = /\b(?:let'?s (?:proceed|start|begin|go|do it)|go ahead|(?:please |you can )?(?:proceed|start (?:the )?work|start kar\w*|shuru kar\w*)|deal(?: done)?|(?:it'?s|that'?s) (?:final|fine|okay|ok) (?:for|with) (?:me|us)|i (?:accept|agree)|agreed|accepted|kaam shuru|start cheyyandi|cheyyandi|chesey?andi|pakka)\b|शुरू कर|काम शुरू|మొదలుపెట్టండి|ప్రారంభించండి/i;
const OKAY = /^\W*(?:ok(?:ay|ie)?|yes|yeah|yep|sure|done|fine|great|haa?n?(?: ji)?|theek(?: hai)?|thik(?: hai)?|sahi hai|chalega|avunu|sare|sarey|alright|perfect|cool|हाँ|हां|ठीक है|అవును|సరే)?\W*$/iu;
/** "Great, confirmed at ₹21,000": a yes that repeats the amount. */
const YES_TO = /\b(?:ok(?:ay)?|yes|yeah|sure|done|fine|great|perfect|confirm(?:ed)?|agreed?|accept(?:ed)?|deal|theek|thik|chalega|sare|sarey|pakka)\b|ठीक|పర్వాలేదు|సరే/i;
const BUTS = /\?|\b(?:but|if|only if|lekin|par|agar|unless|first|pehle|kaani|less|reduce|expensive|costly|too much|zyada|mehnga|not|no|na?hi|don'?t)\b|लेकिन|अगर|पहले|नहीं|కానీ|ముందు|వద్దు/i;

/** Reads who said which amount. A budget never becomes a price here: only a clear yes to one open offer does. */
export function readMoney(lines: Line[]): Commercial {
  const all = lines.flatMap(roles);
  // An amount that only repeats the other side's open price, together with a yes, is that price and not a budget.
  for (const m of all) { const t = lines[m.line].text, was = last(all.filter(x => x.line < m.line && (x.role === "quote" || x.role === "counter"))); if (was && was.who !== m.who && was.minor === m.minor && !BUDGET.test(t) && !BUTS.test(t) && YES_TO.test(t) && !m.every && !m.unit) m.role = "quote"; }
  const of = (r: Role) => all.filter(m => m.role === r), late = (r: Role) => last(of(r));
  const c: Commercial = { all, quote: late("quote"), counter: late("counter"), old: of("old"), paid: of("paid"), advance: late("advance"), expenses: of("expense"), adspend: late("adspend") };
  const bs = of("budget");
  if (bs.length) {
    const at = last(bs)!.line, same = bs.filter(b => b.line === at), per = same.find(b => b.every)?.every, now = same.filter(b => b.every === per), top = now.reduce((a, b) => (b.minor > a.minor ? b : a)), low = Math.min(...now.map(b => b.min ?? b.minor));
    c.budget = { min: low < top.minor ? low : undefined, max: top.minor, cur: now.find(b => b.cur)?.cur ?? "", cap: top.cap, approx: now.some(b => b.approx), every: top.every, quote: lines[at].text.slice(now[0].index, last(now)!.index + last(now)!.len), line: at };
  }
  let open: Offer | undefined;
  lines.forEach((l, n) => {
    const here = all.filter(m => m.line === n && (m.role === "quote" || m.role === "counter" || (m.role === "total" && l.who === "me")));
    if (here.length && here.every(m => m.minor === (c.agreed?.money ?? open?.money)?.minor) && !BUTS.test(l.text) && (c.agreed || (l.who !== open!.by && YES_TO.test(l.text)))) {
      c.agreed ??= { money: open!.money, offer: lines[open!.line].text, yes: l.text }; c.maybe = undefined; return;
    }
    if (here.length) {
      // Two prices in one message ("18k basic, 25k with app") leave nothing that a plain yes could mean.
      open = new Set(here.map(m => m.minor)).size === 1 ? { money: here[0], by: l.who, line: n } : undefined;
      c.agreed = c.maybe = undefined;
      return;
    }
    if (!open || l.who === open.by || c.agreed) return;
    const t = l.text, offer = lines[open.line].text;
    if (GO.test(t) && !BUTS.test(t)) { c.agreed = { money: open.money, offer, yes: t }; c.maybe = undefined; }
    else if (OKAY.test(t) && t.trim()) c.maybe = { money: open.money, offer, yes: t };
  });
  return c;
}

/** A WhatsApp chat, or a pasted message with its replies, as lines. Voice notes that were not transcribed say nothing. */
export const linesOf = (chat: { msgs: ChatMsg[]; me: string; exclude?: string[] } | null, texts: string[]): Line[] =>
  [...(chat ? chat.msgs.filter(m => !m.media).map((m): Line => ({ who: m.sender === chat.me ? "me" : "client", text: m.text, at: m.date && `${m.date}, ${m.time}`, from: m.sender })) : []), ...texts.map((text): Line => ({ who: "client", text }))];
