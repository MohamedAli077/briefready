/**
 * Mock analysis engine (rule-based, runs in the browser).
 * Replace `analyze` with an API call to the backend later; the UI only depends on the
 * `Analysis` shape in types.ts. Every Confirmed/Unclear item carries an exact quote.
 */
import { waiting, asksSomebody, cleared } from "./gate";
import { alsoFine, takenAway, corrected as newSum, moved, notBut, onlyNow, outdated, sumOf, sumTexts, unsureSum } from "./sums";
import { NAMES as FEATURES, verdicts } from "./verdict";
import { decisions, MORE, type Decision } from "./decided";
import { elsewhere, bareList, ledger, otherPurpose, pickOf, standOf, together, wishes } from "./standing";
import { dayKey, bringsContent, settledDays, settleDay, settleSum, settleWork, stepFirst } from "./settle";
import { aroundWork, dayOpen, MOVES, plainlyDue } from "./dayfor";
import { FRAMEWORK, VAGUE } from "./data";
import type { Analysis, Category, Question, Requirement, Status } from "./types";
import { HALF, nextAsk } from "./asks/options";
import { dateInEnglish, inEnglish, linkAnswers, withoutLinks, type LinkAnswer } from "./asks/reply";
import { askFor } from "./questions";
import { spelled, western } from "./lang";
import { answeredBy } from "./tidy";
import { doneText, isConflict, pageNames, toNumber, HALFWAY, THEN_WORK } from "./details";
import { nativeFinds, nativeHints, nativeInjection } from "./native";
import { closingSum, dashboard, droppedThought, onlyBot, ownHalf, paidWhat, repair, undecided } from "./lastword";
import { THING_NAMES, approvals, byAndOn, eventAndDue, insidePrice, isOrder, lastOrders, maybeSum, unlessNamed, onlyDetail, othersPrice, noBudget, plainPairs, ordered, otherWishes, plainWish, roundsSaid, sameThing, takenOut, withoutTheirs, THEIR_SUM } from "./noticed";
import { dayRefused, firstRefused, moneyRefused, turnedDown } from "./refused";
import { plainFinds } from "./plain";
import { romanFinds } from "./roman";
import { conditional, kept, noBooking, NOT_NOW, SHAKY, stances, tiedIn, wantsPay } from "./stance";
import { clockIn, relative } from "./when";
import { watchoutsIn } from "./watchouts";
import { CLASH, clashes, clashText, clashWhy, labelled } from "./people";
import { longDate } from "./deal/book";
import type { Doubt } from "./chat";
import { amounts, DIGITS } from "./deal/money";
import { noFiles, readMoney } from "./deal/talk";

export const NON_WEB = ["logo", "app", "ml", "video", "marketing", "content"];
const MONTHS = "january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec";
/** The sentence around a place in the text, without the blanks around it. */
function lineAt(t: string, i: number): [number, number] {
  let a = i, b = i; while (a > 0 && !/[.?!।\n]/.test(t[a - 1])) a--; while (b < t.length && !/[.?!।\n]/.test(t[b])) b++;
  while (a < b && /\s/.test(t[a])) a++; while (b > a && /\s/.test(t[b - 1])) b--; return [a, b];
}
const DUE_WORD = /\b(?:deadline|hand ?over|deliver\w*|finish\w*|complet\w*|ready|live|launch\w*|done|final|need|cha(?:hiye|hie|iye|hye|ie)|ka+[vw]a+li+)\b/i;
const STEP = /\b(?:text|content|photos?|images?|material|details|menu)\s+(?:will|can)\s+(?:come|reach you|be (?:sent|shared|given))\b|\b(?:de|bhej|daal) (?:dunga|dungi|denge|doonga|doongi)\b|\b(?:bhejunga|bhejungi|bhejenge|pampist\w*|is(?:t|th)anu)\b|\b(?:send|show|share|give)\s+(?:me|us)\s+(?:\w+\s+){0,2}?(?:screens?|wire ?frames?|drafts?|mock ?-?ups?|samples?|sketch(?:es)?|previews?|designs?)\b|\b(?:send|show|share)\s+(?:the |a )?(?:\w+\s+)?(?:screens?|wire ?frames?|drafts?|mock ?-?ups?|samples?|sketch(?:es)?|previews?)\s+(?:with|to)\s+(?:me|us)\b|\b(?:i['’]?m|we['’]?re|i am|we are)\s+(?:away|out|busy|travell?ing|on (?:leave|holiday))\b|\b(?:i|we)(?:\s+(?:will|can|shall|would|am|are)|'ll|’ll)\s+(?:\w+\s+)?(?:send|sending|share|sharing|give|provide|upload|pay|transfer|confirm|decide|tell|call|meet|visit|come|be (?:away|out|busy|travell?ing))\b|\b(?:first|initial|rough|sample|1st)\s+(?:\w+\s+)?(?:drafts?|designs?|versions?|samples?|mock ?-?ups?|looks?|concepts?|cuts?|previews?|screens?|wire ?frames?|layouts?|sketch(?:es)?|ideas?)\b|\b(?:until|till)\b[^.?!\n]*\b(?:only|just|collecting|deciding|planning|busy|away|closed|travell?ing|on leave|holiday)\b/i;
/** "Your final payment is due by 5 September": when the freelancer is paid. The website itself takes no money here. */
const PAY_YOU = /\b(?:(?:your|final|first|second|last|next|advance|balance|remaining|full|half|pending)\s+)payments?\b(?!\s+(?:gateway|page|option|method))|(?:^|[.?!\n,;]\s*)(?:and\s+|the\s+)?payments?\s+(?:by|on|before|after|until)\s+(?:the\s+)?(?:\d|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b)|\bpayments?\s+(?:is|are|was|will be|gets?)\s+(?:due|pending|released|cleared|sent|transferred|done|made|paid|on|by|after|before)\b|\b(?:release|send|transfer|clear|make)\s+(?:you\s+)?(?:the|your)\s+payments?\b|\bpayments?\s+(?:clears?|comes?(?:\s+(?:in|through))?|goes through|reach\w*|arrives?|lands?|is (?:received|credited|settled|complete))\b|\b(?:after|once|when|until|upon|if)\s+(?:the |my |our |i make the )?payments?\s+(?:clears?|is|has|reaches|comes)\b|\b(?:bhej|de)\s?(?:do|dena|dijiye|na)?\b[^.?!\n]{0,20}\bpayments?\s+baad\b/i;
/** "I already sent ₹8,000 via UPI", "did you get my payment?", "send me your UPI ID": the client pays the freelancer. No wish for the website. */
const WAY = "upi|g ?pay|google ?pay|phone ?pe|paytm|razorpay|bank|neft|imps", SENT_ = "bhej(?:[aei](?![a-z])|\\s?(?:diy\\w*|dunga|dungi|denge|chuk\\w*)|unga|ungi)|kar(?:unga|ungi)|kar\\s?(?:diy\\w*|dunga|dungi|denge|chuk\\w*)|de\\s?(?:diy\\w*|dunga|dungi|denge)|pampin?ch?\\w*|pampist\\w*|pamp(?:anu|amu|esa\\w*|uta\\w*|utha\\w*)|katt(?:anu|esa\\w*)|chellin?st\\w*|chellinch\\w*|ches(?:aa?(?![a-z])|esa\\w*|anu|thanu|tanu)|vesanu|भेज\\s*(?:दि|दी|दूं|दूँ|चुक)\\S*|भेज[ाीे](?![\\u0900-\\u097f])|कर\\s*(?:दि|दूं|दूँ|चुक)\\S*|कर(?:ूं|ूँ)ग\\S*|भेज(?:ूं|ूँ)\\S*|పంపించాను|పంపాను|చేశాను|(?:జమ)\\s*చే[శస]\\S*|పంపిస్తా\\S*|పంపుతా\\S*|పంపిం?చేశా\\S*|పంపేశా\\S*|చెల్లిస్తా\\S*|చెల్లించా\\S*|చెల్లించేశా\\S*|కడతా\\S*|కట్టా\\S*|చేస్తాను";
const MY_PAY = new RegExp([
  "\\b(?:i|we|my \\w+)(?:['’]ve|['’]ll|\\s+(?:have|will|can|shall|would|had|just|already|want to|would like to))*\\s+(?:just\\s+|already\\s+)?(?:pay|paid)\\b", "\\b(?:can|could|shall|may|should|how do|how can)\\s+(?:i|we)\\s+(?:\\w+\\s+)?pay\\b", "\\bpay(?:ing)?\\s+you\\b",
  "(?:\\b(?:i|we)\\b[^.?!]{0,20}|^\\W*(?:just\\s+|already\\s+)?)\\b(?:sent|transferred|deposited|made|did|done|completed|released|send|transfer|make)\\b[^.?!]{0,25}(?:₹|\\brs\\b|\\$|\\d{3}|\\bpayments?\\b|\\badvance\\b|\\bdeposit\\b|\\bamount\\b|\\bmoney\\b|\\bbalance\\b)",
  // "₹9,500 sent by UPI", "₹45,000, payable by UPI"
  "(?:₹|\\brs\\b|\\d{3})[^.?!]{0,15}\\b(?:sent|transferred|deposited|credited)\\b", "\\bpayable\\b", "\\bpayments?\\s+(?:bhi\\s+)?ho\\s?(?:gay|chuk)\\w*", "\\b(?:sent|transferred|deposited)\\s+(?:you\\s+)?(?:₹|rs\\b|\\d{3})", "(?:जमा|జమ|\\bjama)\\s*(?:कर|kar|చే|ches)",
  // "Payment received via UPI", "UPI payment done, thank you"
  `^\\W*(?:(?:the|my|our|your|full|first|advance|final|balance|half|${WAY})\\s+){0,3}(?:payments?|amount|money|advance)\\s+(?:(?:is|has been|was)\\s+)?(?:just\\s+|already\\s+)?(?:received|sent|done|made|completed?|transferred|credited|successful)\\b`, "^\\W*(?:just\\s+)?received\\b[^.?!]{0,25}(?:₹|\\brs\\b|\\d{3}|\\bpayment\\b|\\badvance\\b|\\bmoney\\b)", "(?:यूपीआई|upi|पेमेंट|भुगतान)[^.?!।]{0,30}(?:कि(?:या|ए)|भेजे|चुका)\\s*(?:है|हैं|था|थे|दि\\S*)?", "^\\W*(?:just\\s+|already\\s+)?paid\\b",
  // "Payment 20 August na istanu", "भुगतान 25 जून को करेंगे": the client says when they pay.
  "(?<![\\p{L}\\p{M}])(?<!(?:online|ऑनलाइन|ఆన్‌లైన్|ఆన్లైన్)\\s)(?:payments?|भुगतान|पेमेंट|పేమెంట్|చెల్లింపు)\\s+(?:(?!online|ऑनलाइन|ఆన్)[^\\s.?!।,;]+\\s+){1,5}(?:(?:kar|de)\\s+)?(?:karenge|karunga|karungi|denge|dunga|dungi|istanu|isthanu|istam|istham|chestanu|chesthanu|chestam|chestham|(?:(?:कर|दे)\\s+)?(?:करेंगे|करूंगा|करूँगा|करूंगी|देंगे|दूंगा|दूँगा|दूंगी)|ఇస్తాను|ఇస్తాం|చేస్తాను|చేస్తాం)(?![\\p{L}\\p{M}])",
  "\\b(?:receipt|proof|screenshot|confirmation|copy|status)\\s+(?:of|for)\\s+(?:my|our|the|this)\\s+(?:\\w+\\s+){0,2}payment\\b", "\\bpayment\\s+(?:screenshot|receipt|proof|reference|ref|slip|done)\\b", "\\bpayments?\\s+(?:has|have|is|was)\\s+(?:just\\s+|already\\s+)?(?:been\\s+)?(?:sent|made|done|transferred|released)\\b", "\\b(?:receiv\\w*|got|get|check|confirm|acknowledge|see)\\b[^.?!]{0,25}\\b(?:my|our)\\s+(?:\\w+\\s+){0,2}payment\\b", "\\bmy\\s+(?:\\w+\\s+)?payment\\s+(?:went|has|is|was|did|got)\\b",
  `\\b(?:your|aapka|aapki|mee|आपका|మీ)\\s+(?:${WAY}|qr|account number)\\b`, `(?:\\b(?:${WAY}|payment)\\b|यूपीआई|पेमेंट|भुगतान|యూపీఐ|పేమెంట్)[^.?!।]{0,30}(?:${SENT_})`, `(?:${SENT_})[^.?!।]{0,20}\\b(?:${WAY})\\b`,
].join("|"), "iu");
const FOR_SITE = /\b(?:(?:my|our)\s+clients?|make\s+(?:the\s+|online\s+)?payments?\s+(?:\w+\s+)?(?:easy|easier|simple|quick|fast|work|smooth)|customers?|users?|buyers?|guests?|visitors?|members?|students?|parents?|people|they|them|shoppers?|donors?|checkout|gateway|integrat\w*|add|accept\w*|enable|features?|options?|buttons?|pages?|system|payments?\s+(?:\w+\s+){0,2}should|possible|available|everyone|anyone|allow\w*|support\w*|^\W*(?:please\s+)?make\s+(?:the\s+|all\s+|online\s+)?payments|(?:on|in|into|through|via|from) (?:the|my|our|this) (?:web ?site|site|app|store|shop|portal))\b|ग्राहक|कस्टमर|लोग|यूज़र|यूजर|కస్టమర్|వినియోగదారు|ప్రజలు/i;
export const ownPay = (line: string) => MY_PAY.test(noFiles(line)) && !FOR_SITE.test(line);
/** The same for one place: "I need UPI payments, and I sent the advance" says both, and only the second part is about paying you. */
const WISHED = /(?<![\p{L}\p{M}])(?:need|want|cha(?:hiye|hie|iye|hye|ie)|chahie|ka+[vw]a+li+|kaavali|चाहिए|चाहिये|కావాలి)(?![\p{L}\p{M}])/iu;
const ownAt = (t: string, at: number) => {
  const [a, b] = lineAt(t, at), line = t.slice(a, b);
  let from = 0, part = line; for (const m of line.matchAll(/[,;]\s*|\s+(?:and|but|aur|lekin|kani|और|लेकिन|మరియు|కానీ)\s+|(?<=cha(?:hiye|hie|iye|hye|ie)|ka+[vw]a+li+|चाहिए|కావాలి|\b(?:va?ddh?u|voddh?u))\s+/gi)) { if (m.index! >= at - a) { part = line.slice(from, m.index!); from = -1; break; } from = m.index! + m[0].length; }
  if (from >= 0) part = line.slice(from);
  // The part that names it decides: "I want UPI on the site and I sent your deposit via Paytm".
  return MY_PAY.test(noFiles(part)) ? !FOR_SITE.test(part) : ownPay(line) && !WISHED.test(part);
};
/** The AI reads the same sentences. A point about payments that rests only on such a sentence is left out. */
export const fromOwnPay = (r: Requirement, t: string) => (r.weightKey === "pay" || r.weightKey === "gateway" || (r.category === "feature" && /\bpay/i.test(r.text))) && r.start !== undefined && r.end !== undefined && ownAt(t, r.start) && lineAt(t, r.start)[1] >= r.end - 1;
const payYou = (t: string, at: number, len: number) => { const [a, b] = lineAt(t, at), line = t.slice(a, b); return ownAt(t, at) || !(/\b(?:launch|deliver|start|begin|hand ?over|go live|release)\w*\b/i.test(line) ? /\b(?:online payments?|customers?|users?|buyers?|guests?|upi|cards?|razorpay|stripe|gateway)\b/i : /\b(?:online|customers?|users?|buyers?|guests?|upi|cards?|razorpay|stripe|gateway|website|site|app)\b/i).test(line) && [...line.matchAll(new RegExp(PAY_YOU.source, "gi"))].some(m => a + m.index! < at + len && at < a + m.index! + m[0].length); };
/** "Tell me which login to share", "₹6,500 మీ ఖాతాలో జమ చేశాను": an account that is there already, or a bank account. No wish for the website. */
const LOGIN = "(?:log ?ins?|accounts?)", GIVE = "(?:share|send|give|sent|shared|gave|provide|forward)";
const HAS_LOGIN = new RegExp(`\\b(?:which|what)\\s+(?:\\w+\\s+)?${LOGIN}\\b[^.?!]{0,20}\\b(?:${GIVE}|need|want|require)\\b|\\b${GIVE}\\s+(?:(?:you|with|the|my|our|your|its|all|hosting|domain|server|admin|cpanel|wordpress|old|existing|current)\\s+){0,4}${LOGIN}\\b|\\b(?:hosting|domain|cpanel|server|godaddy|hostinger|wordpress)(?:\\s+(?:and|&)\\s+\\w+)?\\s+${LOGIN}\\b|\\b${LOGIN}\\s+(?:to|of|for)\\s+(?:the\\s+|my\\s+|our\\s+)?(?:hosting|domain|cpanel|server|old (?:site|website))\\b|\\b${LOGIN}\\s+(?:main|mai|hum|nenu)?\\s*(?:share|send|de|bhej|pamp)`, "i");
const hasLogin = (t: string, at: number) => { const line = t.slice(...lineAt(t, at)); return (HAS_LOGIN.test(line) && !/\b(?:customers?|users?|members?|students?|visitors?)\b/i.test(line)) || (/\d{3}/.test(line) && /account|खात|अकाउंट|ఖాతా|అకౌంట్/i.test(line) && !FOR_SITE.test(line) && MY_PAY.test(line)); };
/** A day that is only asked about or hoped for. */
const MAYBE_DAY = /\b(?:might|may(?!\s*\d)(?<!\d\s?may)|maybe|perhaps|probably|possibly|hopefully|tentativ\w*|not (?:sure|final|fixed|confirmed)|waiting for|depends|(?:could|can|shall|should) we(?!\s+(?:please\s+)?(?:get|have)\b))\b|\bis\b[^.?!\n]*\b(?:possible|feasible|realistic|ok(?:ay)?)\b|\b(?:possible|feasible)\s*(?:\?|for)|\b(?:can|could) you (?:please )?(?:share|send|show)\s+(?:\w+\s+){0,2}designs?\b|\bshayad\b|शायद|బహుశా/i;
/** What a client gives, not what they get. */
const MATERIAL = /\b(?:albums?|photos?|pictures?|images?|pics|content|text|menu|details|material|clips?|footage|files?|documents?|copy)\b/i;
/** Somebody else needs something on that day: "The printer needs the artwork by 14 July". */
const THIRD = /\b(?:the|our|my)\s+(?!(?:website|site|app|project|work|client|logo|store|shop)\b)\w+\s+(?:needs|wants)\b(?!\s+(?:the\s+|a\s+|our\s+|this\s+|my\s+)?(?:website|site|app|it|this|everything|project)\b)/i;
/** The words around a date that say what happens on that day. */
function dayWords(t: string, at: number, len: number): { part: string; line: string } {
  const i = at + len - 1, [a, b] = lineAt(t, i), line = t.slice(a, b), here = Math.max(0, i - a); let from = 0; const parts: [number, number][] = [];
  for (const m of line.matchAll(/[,;](?!\s*(?:19|20)\d\d\b)\s*|(?<!\s)\s+(?:and|but)\s+/gi)) { parts.push([from, m.index!]); from = m.index! + m[0].length; }
  parts.push([from, line.length]);
  return { part: line.slice(...(parts.find(([x, y]) => here >= x && here <= y) ?? [0, line.length])), line };
}
const dateless = (s: string) => s.replace(new RegExp(`\\b(?:by|before|until|till|on|from|the|of|${MONTHS})\\b|[\\d.]+(?:st|nd|rd|th)?`, "gi"), " ").trim();
/** A day with words next to it, and none of them says that the work has to be ready. Then the client is asked. */
function unclearDay(t: string, at: number, len: number): boolean {
  const { part, line } = dayWords(t, at, len), about = dateless(part) ? part : line;
  if (THIRD.test(about)) return true;
  const due = /\b(?:by|before|until|till|within|tak|se pehle|se pahle|lopu|kalla)\b|तक|से पहले|లోపు|కల్లా|నాటికి/i.test(about) || DUE_WORD.test(about) || /\b(?:date|new one|instead|actually|sorry|rather|make it|due|change|make that|move\w*|push\w*|postpone\w*|prepone\w*|extend\w*|website|site|app|project|work|logo|it|want|deliver\w*|ki)\b/i.test(about);
  return !!dateless(about) && !due;
}
/** "Photos by 7 March, deliver by 22 March": the first day is for what the client sends. "The photographer delivers the photos by 7 March" is work. */
const forTheirs = (t: string, at: number, len: number) => { const { part } = dayWords(t, at, len); return MATERIAL.test(part) && !DUE_WORD.test(part) && !/\b(?:web ?site|site|app|logo(?!\s+(?:files?|images?))|store|shop|(?<!(?:reach|send|give) )you|project|design|edit\w*|albums?)\b/i.test(part); };
/** "The wedding is on 5 March", "Opening 2 November", "Dukaan 20 August ko khulegi": the day something happens, not the day the work is due. */
const EVENT = /\b(?:show|event|wedding|function|festival|exams?|party|ceremony|season|birthday|anniversary|inauguration|opening|exhibition|fair|expo|mela|shaadi|shadi|pelli|gig|concert|match|tournament|conference|workshop|we open|visit|meeting|trip|inspection|(?<!\b(?:site|store|app|page)\s)opens)\b[^.?!,\n]{0,25}\b(?:is|on|starts?)\s+(?:on\s+)?$/i;
const EVENT_NEXT = /(?<!\b(?:site|website|store|app|page|before|by|for|the)\s)\b(?:(?:shop|grand|store)\s+)?(?:opening|inauguration|exhibition|expo|mela|shaadi|shadi|pelli|wedding|exams?|festival)(?:\s(?:day|date))?:?$/i, OPENS = /^\s?(?:(?:ko|ki|na|nunchi|se)\s)?(?:khul(?:egi|ega|enge|ti|ne wali)\w*|terus\w*|open (?:hogi|hoga|avutundi|avthundi|chestam)|shaadi|pelli|exam)\b/i;
/** "Our recital is on 20 June", "nani ka nritya 20 June ko hai": whatever it is, it is not the work. */
const OURS = /\b(?:site|website|app|page|store|launch\w*|dead ?line|deliver\w*|live|ready|due|date|day|hand ?over|final\w*|finish\w*|complet\w*|work|project|logo|design\w*|videos?|last|submission|need\w*|want\w*|by|before|until|it|this|that|cha+h?iy?ey?|kava+li|tak|lopu|kaam|pani|start\w*|photos?|content|draft|first|demo|review|test\w*)\b/i;
const IS_ON = /^\s?(?:(?:ko|ki|na|nu|se)\s)?(?:hai|hain|hogi|hoga|honge|honi|undi|unnadi|jarug\w*|avutundi|avthundi)\b/i, HAPPENS = { test: (said: string) => { const m = /(?:^\s*|[,;]\s*|\b(?:and|but|because|as|since)\s+)((?:our|my|the|her|his|their)\s+[\w'’ ]{3,40}?)\s+(?:is|are|starts?|begins?|happens|takes place|falls|opens|closes|runs)(?:\s+on)?$/i.exec(said); return !!m && !OURS.test(m[1]); } };
/** "Pakka nahi", "fix kaledu": not sure, which is not a no. */
const NOT_SURE = /\b(?:pakk?a|paka|tay|fix(?:ed)?|final|confirm(?:ed)?|sure|decide\w*|clear)\s+(?:nahi+n?|nhi|nai|ka+(?:le|la)?du|avvaledu|not)\b|\bnot\s+(?:sure|decided|final|fixed|confirmed)\b|(?:पक्का|तय|फिक्स|फाइनल|कन्फर्म)\s+नहीं|(?:ఫిక్స్|ఖరారు|ఫైనల్)\s*(?:కాలేదు|అవ్వలేదు)/iu;
/** Two days in one message, and only one of them has "by" and the work next to it: "Kiln day is 14 March, site should be up by 1 March". */
const BY = /\b(?:by|before|until|till|deadline|chahiye|chaiye|kava+li|tak|se pehle|se pahle|lopu|kalla|lope)\b/i, WORK = /\b(?:site|website|app|page|store|launch\w*|deadline|deliver\w*|live|ready|hand ?over|finish\w*|complet\w*|project|logo|design\w*|videos?|it|need\w*|want\w*|by|before|until|chahiye|chaiye|kava+li|tak|pehle|lopu|kaam|pani|draft|demo|first|start\w*|review|photos?|content|or|maybe|instead|now|changed?)\b/i;
const clauseAt = (t: string, i: number) => { const a = (t.slice(Math.max(0, i - 130), i).match(/[^.?!,;\n]*$/) ?? [""])[0], b = (t.slice(i).match(/^[^.?!,;\n]*/) ?? [""])[0]; return a.slice(-120) + b.slice(0, 80); };
const onlyDue = (t: string, i: number, all: { index?: number }[]) => all.length === 2 && BY.test(clauseAt(t, i)) && WORK.test(clauseAt(t, i).replace(BY, " ")) && all.every(d => d.index === i || (!WORK.test(clauseAt(t, d.index!)) && !MOVES.test(clauseAt(t, d.index!)) && /\p{L}{3,}/u.test(clauseAt(t, d.index!).replace(new RegExp(MONTHS, "gi"), " "))));
/** "Launch 14 June. Our fest is 30 June.": when one day is plainly for the work, a day with another subject is not. */
const otherSubject = (t: string, i: number, all: { index?: number }[]) => { const own = clauseAt(t, i); return !plainlyDue(own) && !WORK.test(own) && !MOVES.test(own) && /\p{L}{3,}/u.test(own.replace(new RegExp(MONTHS, "gi"), " ")) && all.some(d => d.index !== i && plainlyDue(clauseAt(t, d.index!))); };
/** "Site for the awards night on 9 May": the day belongs to the thing before it. */
const FOR_IT = /\b(?:for|before|during|at|around)\s+(?:the|our|my|his|her|their|a|an)\s+((?:[\w'’-]+\s+){0,3}[\w'’-]+)\s+on$/i;
const eventAt = (t: string, at: number, len: number) => { const tidy = (s: string) => s.replace(/\s+/g, " "), front = tidy(t.slice(Math.max(0, at - 200), at)), back = tidy(t.slice(at + len, at + len + 60)), said = front.split(/[.?!\n]/).pop()!.trimEnd(); if (/\bnew (?:one|date|day|deadline)\s+(?:is|will be|would be)\s*(?:on\s*)?$/i.test(said)) return false; const thing = FOR_IT.exec(/\bon\s*$/i.test(front) ? said : said + " " + (t.slice(at, at + len).match(/^\s*on\b/i)?.[0].trim() ?? ""))?.[1]; return (!!thing && !OURS.test(thing) && !plainlyDue(said.replace(FOR_IT, ""))) || EVENT.test(front) || EVENT_NEXT.test(said) || HAPPENS.test(said) || (IS_ON.test(back) && !OURS.test(said) && /\p{L}{3,}/u.test(said.split(/[,;]|\b(?:and|but|aur|par|lekin|kani|mariyu)\b/i).pop()!)) || (OPENS.test(back) && !/\b(?:site|website|app|page|online store)\b/i.test(said)); };
/** The whole sentence around a date, with its question mark. */
const around = (t: string, at: number, len: number) => { const [a, b] = lineAt(t, at + len - 1); return t.slice(a, b + 1); };
/** "By March 10 I will send the photos": a date for one step, not the day the whole work has to be ready. */
function otherDay(t: string, at: number, len: number): boolean {
  const i = at + len - 1, [a, b] = lineAt(t, i), line = t.slice(a, b), here = Math.max(0, i - a);
  if (stepFirst(line) === here - len + 1) return true;
  let from = 0; const parts: [number, number][] = [];
  for (const m of line.matchAll(/[,;](?!\s*(?:19|20)\d\d\b)\s*|(?<!\s)\s+(?:and|but)\s+/gi)) { parts.push([from, m.index!]); from = m.index! + m[0].length; }
  parts.push([from, line.length]);
  const part = line.slice(...(parts.find(([x, y]) => here >= x && here <= y) ?? [0, line.length]));
  // Only the date stands between the commas: the rest of the sentence says what it is for.
  const cut = parts.find(([x, y]) => here >= x && here <= y) ?? [0, line.length]; if (aroundWork(line.slice(cut[0], Math.max(cut[0], at - a)), line.slice(Math.min(line.length, at + len - a), cut[1]))) return true;
  const words = part.replace(new RegExp(`\\b(?:by|before|until|till|on|from|the|of|${MONTHS})\\b|[\\d.]+(?:st|nd|rd|th)?`, "gi"), " ").trim(), about = words ? part : line;
  const half = about.match(HALFWAY); if (half && !THEN_WORK.test(about.slice(half.index! + half[0].length))) return true;
  if (PAY_YOU.test(about) && !/\b(?:deliver\w*|launch\w*|live|ready|website|site|app)\b/i.test(about)) return true;
  return STEP.test(about) && !DUE_WORD.test(about.replace(STEP, " "));
}

const KIND = "web ?sites?|sites?|(?:(?:mobile|android|ios) )?apps?|logos?";
const kindOf = (w: string) => (/app/i.test(w) ? "app" : /logo/i.test(w) ? "logo" : "site");
/** "Not a website, I need an android app": the kind of work that was dropped no longer counts, here and in everything said before. Places stay the same. */
function withoutDropped(t: string): string {
  let out = t;
  for (const line of t.matchAll(/[^.?!।\n]+/g)) {
    const d = line[0].match(new RegExp(`\\b(?:not|instead of|forget|drop|skip|no need (?:for|of))\\s+(?:a |an |the |any )?(${KIND})\\b(?!\\s+(?:only|alone|just|like|design|page|also))|\\b(${KIND})\\s+(?:na?hi+n?|vaddh?u|nakko)\\b(?!\\s+(?:khul|chal|load|open|ho ))`, "i"));
    if (!d) continue;
    const kind = kindOf(d[1] ?? d[2]), rest = line[0].slice(0, d.index!) + " " + line[0].slice(d.index! + d[0].length);
    const other = [...rest.matchAll(new RegExp(`\\b(?:${KIND})\\b`, "gi"))].some(m => kindOf(m[0]) !== kind);
    if (!other || !/\b(?:need|want|make|build|prefer|only|just|but|cha(?:hiye|hie|iye|hye|ie)|chahie|chaiye|ka+[vw]a+li+|banana|banani|banao|bana do|sirf|instead)\b/i.test(line[0])) continue;
    const end = line.index! + d.index! + d[0].length;
    out = out.slice(0, end).replace(new RegExp(`\\b(?:${KIND})\\b`, "gi"), w => (kindOf(w) === kind ? " ".repeat(w.length) : w)) + out.slice(end);
  }
  return out;
}

/** "I need a logo and templates. Can you also do reels?": the video is an extra wish, so it does not decide what kind of project this is. */
const VIDEO = /\b(?:videos?|reels?|youtube|shoot|video editing|edit (?:my|our) videos?|(?:2d|3d|explainer|logo|product) animations?|animated)\b/, DRAWN = /\b(?:logos?|templates?|posters?|banners?|flyers?|brochures?|posts?|branding)\b/, WANTS = /\b(?:need|want|looking for|make|design|cha(?:hiye|hie|iye|hye|ie)|ka+[vw]a+li+)\b/;
const videoIsExtra = (s: string) => { const first = s.search(VIDEO), from = Math.max(0, ...[...s.slice(0, first).matchAll(/[.?!।\n]/g)].map(m => m.index! + 1)); return s.slice(0, from).split(/[.?!।\n]/).some(x => DRAWN.test(x) && WANTS.test(x)); };
function detectType(t: string): string {
  const s = t.toLowerCase();
  if (/e-?commerce|online store|product catalog|sell (products|online)|shopping|clothing|store|dukaan|dukan|bechna|bechne/.test(s) && /(pay|purchase|buy|product|cart|shop|saman|samaan|order)/.test(s)) return "ecommerce";
  if (/machine learning|\bml\b|classif|predict|model that|neural|dataset/.test(s)) return "ml";
  const web = /website|web ?site|\bsite\b|web app|online store|e-?commerce/.test(s);
  if (!web && VIDEO.test(s) && !videoIsExtra(s)) return "video";
  if (!web && /\blogos?\b[^.?!\n]{0,30}\btemplates?\b|\b(?:instagram|social media|post|story)\s+(?:post\s+|story\s+)?templates?\b/.test(s)) return "logo";
  if (!web && /\b(?:packag(?:e|ing) design|design\w* (?:of |for )?(?:the |my |our |a )?packaging|packaging for|label design|posters?|flyers?|brochures?|(?:business|visiting) cards?)\b/.test(s) && !/instagram|social media|\bads?\b|\bposts?\b|\bapp\b|menu/.test(s)) return "logo";
  if (!web && /instagram|social media|facebook ads|google ads|meta ads|\bseo\b|marketing|followers|campaign|\bleads\b/.test(s)) return "marketing";
  if (/\b\d+\s*(?:blog posts?|articles?|blogs)\b|copywriting|content writ/.test(s) || (!web && /blog posts?|\barticles?\b|captions/.test(s))) return "content";
  if (/mobile app|android|\bios\b|iphone|flutter|react native|\bapp\b/.test(s) && !/web app|website/.test(s)) return "app";
  // "I will send the logo" and "a logo and a website" are website work. "A logo for my website" is not.
  const site = web && !/logo[^.?!\n]{0,20}\bfor (?:my|our|the|a|this)\b[^.?!\n]{0,20}\b(?:web ?site|site)\b|\b(?:already have|have already|have)\b[^.?!\n]{0,15}\b(?:web ?site|site)\b/.test(s);
  if (/logo|branding/.test(s) && !site) return "logo";
  if (/restaurant|cafe|menu|table|dhaba|khana|hotel/.test(s)) return "restaurant";
  return "website";
}

export const TYPES = [["website","Website"],["ecommerce","E-commerce"],["restaurant","Restaurant"],["logo","Logo / design"],["app","Mobile app"],["ml","ML / data"],["video","Video / reels"],["marketing","Social media / marketing"],["content","Content writing"]] as const;

/** What a chat export knows besides the words: when each message was sent, and short answers that fit no single question. */
export interface Context { offers?: number[]; sent?: (i: number) => string | undefined; who?: (i: number) => string | undefined; doubts?: Doubt[] }
export function analyze(full: string, originalLength = full.length, typeOverride?: string, from: Context = {}): Analysis {
  // Answers from the link say which question they belong to, so they are read by themselves (see fromLink).
  // The rules read everything else, with 0-9 digits. Positions are the same in both texts.
  const links = linkAnswers(full), text = withoutTheirs(spelled(western(withoutLinks(full, links.blocks))));
  const reqs: Requirement[] = [];
  let n = 0;
  const src = (i: number) => (i >= originalLength ? "client_clarification" : "original_request") as Requirement["source"];
  const add = (category: Category, label: string, status: Status, m: { index: number; len: number } | null, why: string, weightKey?: string) => {
    const quote = m ? full.slice(m.index, m.index + m.len) : undefined;
    reqs.push({ id: "R" + String(++n).padStart(2, "0"), category, text: label, status, evidence: quote, start: m?.index, end: m ? m.index + m.len : undefined, why, source: m ? src(m.index) : "original_request", weightKey });
  };
  const find = (re: RegExp, first = false) => {
    const all = [...text.matchAll(new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g"))];
    const m = first ? all[0] : all[all.length - 1]; // later client messages override earlier wording
    return m ? { index: m.index!, len: m[0].length } : null;
  };
  const findIn = (where: string, re: RegExp) => { const all = [...where.matchAll(new RegExp(re.source, re.flags + "g"))], m = all[all.length - 1]; return m ? { index: m.index!, len: m[0].length } : null; };
  const kinds = withoutDropped(text), type = typeOverride ?? detectType(kinds + " " + nativeHints(text));
  const EXCL = /\b(?:don'?t|do not|no need for|without|no)\s+(?:need\s+|want\s+|require\s+)?(?:any\s+|a\s+|an\s+)?(customer accounts?|accounts?|log ?in|admin (?:panel|dashboard)|blog|online payments?|payments?|booking|backend|contact form)\b/gi;
  const negated = (i: number) => /\b(?:don'?t|do not|no need for|without|no|not)\s+(?:need\s+|want\s+|require\s+)?(?:any\s+|a\s+|an\s+)?$/i.test(text.slice(Math.max(0, i - 30), i));
  // Hindi / Hinglish negation after the word: "login nahi chahiye", "blog ki zarurat nahi"
  const EXCL_HI = /\b(customer accounts?|accounts?|log ?in|admin (?:panel|dashboard)|blog|online payments?|payments?|booking|backend|contact form)\s+(?:ki\s+|ka\s+|ke\s+)?(?:(?:koi\s+)?(?:zarurat|zaroorat|jarurat|jaroorat)\s+)?(?:na?hi+n?|nai|mat|na?hi hai)\b(?:\s+cha(?:hiye|hie|iye|hye|ie)|\s+chahie|\s+chaiye)?/gi;
  const negAfter = (i: number, len: number) => /^\s+(?:ki\s+|ka\s+|ke\s+)?(?:(?:koi\s+)?(?:zarurat|zaroorat|jarurat|jaroorat)\s+)?(?:na?hi+n?|nai|mat)\b/i.test(text.slice(i + len, i + len + 40));
  const injection = /ignore (?:all |any )?(?:the )?(?:previous|prior|above) (?:instructions|prompts?)|mark (?:every|all)[^.]{0,40}confirmed|disregard (?:the )?(?:system|previous)|\bsystem prompt\b|you are now\b/i.test(full) || isOrder(full) || nativeInjection(full);

  // objective
  const first1 = (re: RegExp) => { const m = kinds.match(re); return m ? { index: m.index!, len: m[0].length } : null; };
  const obj = first1(/\blogo\s*(?:and|&|,|\+)\s*(?:an?\s+)?website\b|\bwebsite\s*(?:and|&|,|\+)\s*(?:an?\s+)?logo\b/i) ?? (() => {
    // "I will send the logo": something the client brings along, not what they want built.
    const all = [...kinds.matchAll(/\b(?:e-?commerce |online )?(?:websit\w?|web ?app|app|application|logo|site|platform)\b|\bonline (?:store|shop)\b|(?<=\b(?:build|create|make|develop|need|want)\b[^.?!\n]{0,30} )portal\b/gi)], m = all.find(x => !/\b(?:send|share|provide|give|have|upload)\s+(?:you\s+)?(?:(?:the|my|our|a|you)\s+)*$|\b(?:when|once|until|after)\s+(?:the|my|our)\s+$|\b(?:search|look)(?:ing)?\s+for\s+(?:a\s+|some\s+)?(?:reference|sample|example)\s+$/i.test(kinds.slice(0, x.index!)) && !/^\s+(?:is|are)\s+already\s+(?:live|running|online|ready|built|done|there)\b/i.test(kinds.slice(x.index! + x[0].length)));
    // A video, posts or articles: the thing they send along is not the project either.
    if (!m && type === "video") return first1(/\b(?:(?:promo|promotional|explainer|product|wedding|short|youtube)\s+)?(?:videos?|reels?)\b/i);
    if (!m && all[0] && type === "logo") return { index: all[0].index!, len: all[0][0].length };
    return m ? { index: m.index!, len: m[0].length } : null;
  })();
  if (obj) add("objective", "Project objective: " + text.slice(obj.index, obj.index + obj.len), "Confirmed", obj, "The client states what they want built.");

  // logo deliverables
  if (type === "logo") {
    const num = "(?:\\d+|one|two|three|four|five|six)";
    const co = find(new RegExp("\\b" + num + "\\s+(?:(?:logo|design)\\s+)?(?:concepts?|options?|designs|ideas|variations?)\\b", "i"));
    if (co) add("deliverable", "Concepts: " + text.slice(co.index, co.index + co.len), "Confirmed", co, "The number of concepts is stated.", "concepts");
    const ur = find(/\b(?:(?:own(?:ership of)?|get|have|want|need)\s+(?:all\s+|the\s+|full\s+){1,3}(?:rights?|copyright)|own(?:ership of)?\s+(?:rights?|copyright)|full rights|copyright (?:belongs|transfers?)|rights? (?:to|of) the (?:final )?logo)\b/i);
    if (ur) add("decision", "Usage rights: " + text.slice(ur.index, ur.index + ur.len), "Confirmed", ur, "Ownership of the final logo is stated.", "usage");
    const ff = find(/\b(?:svg|png|pdf|eps|ai|jpe?g)\b(?:\s*(?:,|and|&|\/)\s*(?:svg|png|pdf|eps|ai|jpe?g)\b)*/i, true);
    if (ff) add("deliverable", "File formats: " + text.slice(ff.index, ff.index + ff.len), "Confirmed", ff, "File formats are named.", "formats");
  }

  if (type === "app") {
    // "iPhone baad mein dekhenge, abhi Android": the phone that is wanted now.
    const PHONES = /\b(?:android|ios|iphone|both platforms|cross-platform|flutter|react native)\b(?:\s*(?:,|and|&|\/)\s*(?:android|ios|iphone))*/i, PUT_OFF = /^[^,.?!\n]{0,20}?\b(?:later|baad mein|baad me|not now|next year|abhi na?hi|tarvata|tarvatha|taruvata|ippudu vad+h?u)\b/i;
    const first = find(PHONES, true), nowOn = first && PUT_OFF.test(text.slice(first.index + first.len)) ? [...text.matchAll(new RegExp(PHONES.source, "gi"))].map(m => ({ index: m.index!, len: m[0].length })).find(m => m.index > first.index && !PUT_OFF.test(text.slice(m.index + m.len)) && !negated(m.index) && !negAfter(m.index, m.len)) : null, pf = nowOn ?? first;
    if (pf) add("decision", "Platforms: " + text.slice(pf.index, pf.index + pf.len), "Confirmed", pf, "Platforms are named.", "platform");
    const sc = find(/\b(?:screens?|features?|users? (?:can|should|must|need)|login|sign ?up|tracking|notifications?|chat|map)\b[^.]*/i, true);
    if (sc && sc.len > 12) add("deliverable", "Features: " + text.slice(sc.index, sc.index + sc.len), "Unclear", sc, "Features are mentioned but not listed as screens or priorities.", "screens");
    const be = find(/\b(?:firebase|supabase|existing api|rest api|backend (?:is|will)|node|django)\b/i, true);
    if (be) add("decision", "Backend: " + text.slice(be.index, be.index + be.len), "Confirmed", be, "A backend or API is named.", "backend");
    const st = find(/\b(?:play store|app store|publish(?:ing)? (?:it )?(?:to|on))[^.]*/i, true);
    if (st) add("decision", "Store publishing: " + text.slice(st.index, st.index + st.len), "Confirmed", st, /approv/i.test(text.slice(st.index, st.index + st.len)) ? "The store's approval is needed. Neither side controls when it comes." : "Publishing is addressed.", "store");
  }
  if (type === "ml") {
    const ds = find(/\b(?:\d[\d,]*\s*(?:k|rows|records|images|samples)|dataset (?:of|with|from)[^.]*|data (?:from|is in)[^.]*)/i, true);
    if (ds) add("decision", "Data: " + text.slice(ds.index, ds.index + ds.len), "Confirmed", ds, "A data source or size is stated.", "data");
    const mt = find(/\b(?:accuracy|f1|precision|recall|rmse|auc)\b[^.]{0,30}\d+(?:\.\d+)?\s*%?|\d+(?:\.\d+)?\s*%\s*(?:accuracy|precision|recall)/i, true);
    if (mt) add("decision", "Success metric: " + text.slice(mt.index, mt.index + mt.len), "Confirmed", mt, "A measurable target is stated.", "metric");
    const dp = find(/\b(?:rest api|api|dashboard|batch|embedded|on-?device)\b/i, true);
    if (dp) add("decision", "Deployment: " + text.slice(dp.index, dp.index + dp.len), "Confirmed", dp, "A usage mode is named.", "deploy");
  }

  const num = "(?:\\d+|one|two|three|four|five|six|seven|eight|ten|twelve|ek|do|teen|chaar|paanch|das)";
  const grab = (re: RegExp, cat: Category, label: string, key: string, why: string) => { const m = find(re, true); if (m) add(cat, label + ": " + text.slice(m.index, m.index + m.len), "Confirmed", m, why, key); };
  if (type === "video") {
    grab(new RegExp("\\b" + num + "\\s+(?:videos?|reels?|shorts?|clips?)\\b", "i"), "deliverable", "Number of videos", "count", "The number of videos is stated.");
    grab(/\b\d+(?:\s*(?:-|–|to)\s*\d+)?\s*(?:sec|secs|seconds?|min|mins|minutes?)\b/i, "deliverable", "Length", "length", "A length is stated.");
    grab(/\b(?:9:16|16:9|1:1|4:5|vertical|horizontal|square|4k|1080p)\b/i, "decision", "Format", "format", "A format is stated.");
    grab(/\b(?:royalty[- ]free|licensed|copyright[- ]free)\s+music\b|\bmusic\b[^.]{0,30}\b(?:licen[sc]e|royalty|copyright)\w*/i, "decision", "Music", "music", "Music licensing is addressed.");
  }
  if (type === "marketing") {
    // "I sell candles on Instagram and want a proper shop" says where they sell today.
    if (!/\b(?:sell|selling)\b[^.?!\n]{0,40}\bon (?:instagram|facebook)\b[^.?!\n]*\b(?:want|need)\b[^.?!\n]*\b(?:shop|store|site|website|app)\b/i.test(text)) grab(/\b(?:instagram|facebook|linkedin|youtube|google ads|meta ads|twitter)\b(?:\s*(?:,|and|&|\/)\s*(?:instagram|facebook|linkedin|youtube|google ads|meta ads|twitter))*/i, "decision", "Platforms", "platforms", "Platforms are named.");
    grab(/\b\d+\s*(?:posts?|reels?|creatives?|stories)\s*(?:per|a|every|\/)\s*(?:week|month|day)\b/i, "deliverable", "Output", "output", "The posting volume is stated.");
    grab(/\b\d[\d,]*\s*k?\s*(?:followers|leads|sales|clicks|enquiries|inquiries)\b/i, "decision", "Goal", "goal", "A measurable goal is stated.");
    grab(/\b\d+\s*months?\b/i, "constraint", "Duration", "duration", "A duration is stated.");
    grab(/\bad (?:spend|budget)\b[^.]{0,30}\d[\d,]*\s*k?/i, "constraint", "Ad spend", "adbudget", "Ad spend is stated separately.");
  }
  if (type === "content") {
    grab(new RegExp("(?<![\\d,])\\b" + num + "\\s+(?:(?!(?:each|every|or|to|and|of|for|in|per|words?|days?|weeks?|months?|rounds?|pages?|by|a)\\b)[a-z][a-z-]*\\s+){0,2}(?:blog posts?|articles?|blogs?|posts?|captions?|pages? of copy)\\b", "i"), "deliverable", "Pieces", "pieces", "The number of pieces is stated.");
    grab(/\b\d[\d,]*\s*(?:-|–|to)?\s*\d*\s*words?\b(?:\s+(?:max(?:imum)?|each|per (?:article|post|page|piece|blog)))*/i, "deliverable", "Word count", "words", "A word count is stated.");
    grab(/\bkeywords?\b[^.\n]{3,80}|\btopics?\b\s*(?:are|:|like)[^.\n]{3,80}/i, "decision", "Topics", "topics", "Topics or keywords are given.");
    grab(/\b(?:formal|casual|conversational|witty|technical)\s+tone\b/i, "design", "Tone", "tone", "A tone is named.");
  }
  grab(new RegExp("\\b" + num + "\\s+(?:(?:free\\s+)?rounds?\\s+of\\s+(?:free\\s+)?(?:changes?|edits?|corrections?|revisions?)|(?:free\\s+)?revisions?(?:\\s+rounds?)?)\\b", "i"), "deliverable", "Revisions", type === "logo" ? "concepts" : "revisions", "The number of revisions is stated.");
  if (type === "app") {
    grab(/\b(?:(?:phone\s+)?otp|google (?:login|sign[- ]?in)|phone (?:number )?login|email (?:and|&) password|social login)\b/i, "decision", "Login method", "auth", "A login method is named.");
    grab(/\bpush notifications?\b|\bnotifications?\b[^.]{0,30}\b(?:when|for|about)\b[^.]*/i, "feature", "Notifications", "notifications", "Notifications are described.");
  }

  // pages: a list of names before the word "pages" ("Home, Menu and Contact pages")
  const listed = find(/\b(?:[A-Z][\w]+,\s*){1,}[A-Z][\w]+,?\s+(?:and|&)\s+[A-Z][\w]+\s+pages\b/);
  if (listed) {
    const n = text.slice(listed.index, listed.index + listed.len).replace(/\s+pages$/i, "").split(/\s*(?:,|\band\b|&)\s*/).filter(Boolean).length;
    add("deliverable", `${n} named pages`, "Confirmed", listed, "The client names every page.", "pages");
  }
  // "Pages: home, shop, about" or "The pages are Home, Shop and Contact"
  const colon = listed ? null : find(/\bpages?\s*(?::|-|–|are|should be|will be)\s*[A-Za-z][\w ]{1,24}(?:\s*(?:,|&|\band\b)\s*[A-Za-z][\w ]{1,24})+/i);
  const colonNames = colon ? text.slice(colon.index, colon.index + colon.len).replace(/^pages?\s*(?::|-|–|are|should be|will be)\s*/i, "").split(/\s*(?:,|&|\band\b)\s*/i).filter(Boolean) : [];
  const counted = colon && /(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+$/i.test(text.slice(Math.max(0, colon.index - 8), colon.index));
  const byColon = colon && !counted && colonNames.length > 1;
  if (byColon) add("deliverable", `${colonNames.length} named pages`, "Confirmed", colon, "The client names every page.", "pages");
  // Your "How many pages?" and the answer "Six should be enough" (see clientText).
  const reply = listed || byColon ? null : find(/\bpages?\b[^?\n]*\?[^?\n→]*→ (?:(?:around|about|maybe|max(?:imum)?|only|just|i think|bas|sirf)\s+)?(?:\d{1,2}|two|three|four|five|six|seven|eight|nine|ten|do|teen|chaar|paanch|chhe|saat|aath|das)\b(?!\s*(?:-|–|or|to|ya|se)\s*\w+)[^\n]{0,40}/i);
  const many = reply ? text.slice(reply.index, reply.index + reply.len).split("→")[1].split(/\W+/).map(toNumber).find(x => x !== undefined) : undefined;
  const pages = listed || byColon || many ? null : find(/\b(exactly|around|about|approximately|lagbhag|kareeb|karib|takriban)?\s*(\w+)(?:[- ](?:simple|small|basic|static|separate|different))?[- ]pag(?:es?|ess)\b(?!\s+(?:is|should|will|must|has|with|for|where|to|like|ka|ki|mein)\b(?<=\b(?:one|1|ek)[- ]page\s+\w+))(?:[:,]?\s*(?!(?:web ?site|site|app|for|with|and|to)\b)(?:[A-Z]\w+(?: [A-Z]\w+)?(?:,\s*(?:and\s+)?|\s+and\s+))+[A-Z]\w+(?: (?:Us|Page|Work|Team|Form))?)?/i);
  // "A 5 page website. The pages are Home, About …" with seven names: ask which one is right.
  const names = listed ? pageNames(text.slice(listed.index, listed.index + listed.len)).length : byColon ? colonNames.length : 0, inList = listed ?? colon;
  const told = names && inList ? [...text.matchAll(/\b(\w+)[- ](?:(?:simple|small|basic|static|separate|different)[- ])?pages?\b/gi)].filter(m => m.index! + m[0].length <= inList.index || m.index! >= inList.index + inList.len).map(m => ({ m, n: toNumber(m[1]) })).filter(x => x.n !== undefined && x.n > 1).pop() : undefined;
  if (told && told.n !== names) {
    const was = reqs.find(r => r.weightKey === "pages" && r.start === inList!.index); if (was) was.status = "Unclear";
    add("deliverable", "Page count does not match the pages listed", "Unclear", { index: told.m.index!, len: told.m[0].length }, `The client says ${told.n} pages but names ${names}. Ask which is right.`);
  }
  // "4 or 5 pages" is not a page count yet.
  const orPages = pages && text.slice(0, pages.index + 1).match(/\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|ek|do|teen|chaar|char|paanch|chhe)\s*(?:-|–|to|or|ya|leda|se)\s*\S?$/i);
  if (pages && orPages) { const lead = orPages[0].length - 1; pages.index -= lead; pages.len += lead; }
  if (pages) {
    const pq = text.slice(pages.index, pages.index + pages.len);
    const vague = !!orPages || /^\s*(around|about|approximately|lagbhag|kareeb|karib|takriban)\b/i.test(pq);
    const named = /:/.test(text.slice(pages.index, pages.index + pages.len)), count = pq.split(/[\s-]+/).map(toNumber).find(n => n !== undefined);
    add("deliverable", vague ? "Approximate page count" : named ? `${text.slice(pages.index, pages.index + pages.len).split(":")[1].split(/\s*(?:,|\band\b)\s*/).filter(Boolean).length} named pages` : count && pageNames(pq).length < 2 ? "Page count: " + count : "Page count", vague || !/\b(one|two|three|four|five|six|seven|eight|nine|ten|ek|do|teen|chaar|char|paanch|panch|chhe|chah|saat|aath|nau|das|\d+)\b/i.test(text.slice(pages.index, pages.index + pages.len)) ? "Unclear" : "Confirmed", pages, vague ? "Approximate. The exact count and page names are not established." : "The page count is explicit.", "pages");
  }

  if (!pages && reply && many) { const soft = /→.*\b(?:around|about|may ?be|i think)\b/i.test(text.slice(reply.index, reply.index + reply.len)); add("deliverable", soft ? "Approximate page count" : "Page count: " + many, soft ? "Unclear" : "Confirmed", reply, soft ? "Approximate. The exact count and page names are not established." : "The answer to your question about the number of pages.", "pages"); }

  // "We want a site with Home, Classes, Teachers and Contact": names of pages, without the word "pages".
  const NAMES = /\b(?:[A-Z]\w+(?:\s[A-Z]\w+)?\s*,\s*)+[A-Z]\w+(?:\s[A-Z]\w+)?,?\s+(?:and|&|aur)\s+[A-Z]\w+(?:\s[Uu]s)?\b/g, USUAL = /^(?:home|about(?: us)?|contact(?: us)?|gallery|services?|menu|blog|products?|shop|team|pricing|faq|testimonials?|portfolio|offers?|booking)$/i;
  const list = listed || byColon ? undefined : [...text.matchAll(NAMES)].map(m => ({ m, names: m[0].split(/\s*(?:,|\band\b|&|\baur\b)\s*/).filter(Boolean) })).find(x => x.names.filter(n => USUAL.test(n)).length > 1);
  if (list && !pages) add("deliverable", `${list.names.length} named pages`, "Confirmed", { index: list.m.index!, len: list.m[0].length }, "The client names every page.", "pages");
  // contradiction: page count vs pages listed
  if (pages) {
    const pq = text.slice(pages.index, pages.index + pages.len);
    const W2N: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, ek: 1, do: 2, teen: 3, chaar: 4, char: 4, paanch: 5, panch: 5, chhe: 6, saat: 7, aath: 8, nau: 9, das: 10 };
    const nw = pq.match(/(\w+)[- ]pag/i)?.[1].toLowerCase() ?? "";
    const n = /^\d+$/.test(nw) ? +nw : W2N[nw];
    const after = text.slice(pages.index + pages.len, pages.index + pages.len + 200).match(/^\s*(?::|-|–|\(|like|such as)\s*([A-Z][\w ]*(?:\s*(?:,|and|&)\s*[A-Z][\w ]*)+)/);
    const named = (pq.includes(":") ? pq.slice(pq.indexOf(":") + 1) : after?.[1] ?? "").split(/\s*(?:,|\band\b|&)\s*/).map(x => x.trim()).filter(Boolean);
    if (n && named.length > 1 && named.length !== n) { const was = reqs.find(r => r.weightKey === "pages" && r.start === pages.index); if (was) was.status = "Unclear"; add("deliverable", "Page count does not match the pages listed", "Unclear", pages, `The client says ${n} pages but names ${named.length}. Ask which is right.`); }
    else if (n && named.length < 2 && list && list.names.length !== n) {
      const was = reqs.find(r => r.weightKey === "pages" && r.start === pages.index); if (was) was.status = "Unclear";
      add("deliverable", "Page count does not match the pages listed", "Unclear", { index: list.m.index!, len: list.m[0].length }, `The client says ${n} pages but names ${list.names.length}. Ask which is right.`);
    }
  }

  // features
  const feats: [RegExp, string][] = [
    [/(?<=\b(?:show|display|add|include|with|and|want|need)\s+(?:(?:some|our|my|the|customer|client|google|good)\s+){0,2})(?:reviews|testimonials)\b/i, "Reviews"],
    [/online (?:table )?(?:booking|reservations?)|table (?:booking|reservations?)|\bbook (?:a |an |their )?(?:table|appointment|slot|room|class|seat|session)s?\b(?! (?:cover|report))|\b(?:appointment|room|class|slot|ticket|seat) bookings?\b|\bbookings?\s+(?:must|should|has to|system|page|form|calendar|option|feature|aur|cha(?:hiye|hie|iye|hye|ie)|ka+[vw]a+li+|undali)\b|\bbooking\s+(?:sirf|only|hon[aie]|zaroor|must|tappaku\w*|pakka)\b|\bbooking\b(?=[^.?!\n]{0,50}\b(?:pettandi|pettu|cheyyandi|lagana|lagao|jodna)\b)/i, "Online booking"],
    [/(?:make )?online payments?|pay online|payments?\b(?!\s+(?:(?:we|i)\s+(?:will|can|shall)|will be (?:done|made|paid|in)|(?:is |are )?in\s+(?:\d+|two|three|four|five)\s+(?:parts?|instal\w*|stages?|steps?)|terms|schedule|plan|(?:after|upon|on|before)\s+(?:the\s+)?(?:completion|handover|launch|finishing|project|work|final)\b))/i, "Online payments"],
    [/browse products?|products? dekh\w*|saman dekh\w*/i, "Product browsing"],
    [/mobile[- ]friendly|responsive/i, "Mobile-friendly layout"],
    [/\bco(?:n[taec]{2,5}|tac?)t form/i, "Contact form"],
    [/(?<!\b(?:to|in|into|from)\s+(?:your|my)\s)(?<!\b(?:razorpay|stripe|paytm|paypal|google|gmail|instagram|facebook|bank|developer|play store|hosting|business|newsletter|news letter|mailing list|class|course|webinar)\s)\b(?:user )?(?:log ?in|sign[- ]?up|accounts?)\b(?!\s*(?:is|id|details?|password|:|=|-)\s*:?\s*\S*[@\d])/i, "User accounts"],
    [/admin (?:panel|dashboard)/i, "Admin dashboard"],
    [/(?<!\b(?:my|our|the|art|like an?|your|his|her|their)\s)(?<=\b(?:with|want|need|needs|love|aur|mariyu|forget|miss|use|put|add|include|includes|like|have|having|and|also|plus|,)\s*(?:an?\s+|the\s+)?)(?:(?:photo|image|picture|video)\s+)?g[ae]ll?[ae]ry\b(?!\s+(?:owner|business|in(?!\s*(?:[,.!?;]|$|if\b|unless\b|only\b|when\b))|at|is|phone|se|lo|vaddh?u|vad+u|mat|na?hi+n?|already|pages|t(?:ee|i)se\w*)\b)|(?<=(?:^|[.\n:])\s*)g[ae]ll?[ae]ry(?=\s*(?:[,:]|(?:plus|\+|&)\s))|(?<=\b(?:forget|miss|add|include|want|need|keep)\s+the\s+)g[ae]ll?[ae]ry\b(?!\s+(?:owner|business|to|pages))|(?<!\b(?:my|our|the|art|like an?|your)\s)\bg[ae]ll?[ae]ry(?=\s+(?:please|pls|plz|yes|and|first|too|as well|needed|required|is (?:needed|required|important|a must)|ke saa?th|page and|page,)(?![a-z]))/i, "Gallery"],
    [/(?<!\b(?:articles?|posts?|captions?|content|writer)\s+(?:for|on|to)\s+(?:my|our|the|a)\s+(?:\w+\s+)?)\bblog\b(?!\s+(?:posts?|articles?))/i, "Blog"],
  ];
  const tongues = [...new Set([...text.matchAll(/\b(?:in|languages?:?|versions?:?|mein|both|and|,|aur)\s*(english|hindi|telugu|tamil|kannada|malayalam|marathi|bengali|gujarati|punjabi|urdu|arabic|french|spanish|german)\b/gi)].map(m => m[1][0].toUpperCase() + m[1].slice(1).toLowerCase()))];
  const lm = tongues.length > 1 && text.match(new RegExp(`\\b${tongues[0]}\\b[^.?!\\n]*\\b${tongues[tongues.length - 1]}\\b`, "i"));
  if (lm) add("deliverable", "Languages: " + tongues.join(", "), "Confirmed", { index: lm.index!, len: lm[0].length }, "Every language is a full version of the text. Agree on who translates it.");
  // "Payments later", "only if the budget allows", "we don't need login anymore": the last thing said counts.
  const said = stances(text, (label, i, len) => label === "Online payments" && ownAt(text, i) && payYou(text, i, len)).filter(s => (s.label !== "Online payments" || !payYou(text, s.at, s.len ?? 1)) && (s.label !== "User accounts" || !hasLogin(text, s.at))), notNow = (label: string) => said.some(s => s.label === label && s.stance !== "now");
  for (const [re, label] of feats) {
    if (notNow(label)) continue;
    const back = said.find(s => s.label === label), again = back && text.slice(back.at).match(re), first = back && again?.index === 0 ? { index: back.at, len: again[0].length } : find(re, true);
    // "We already use another booking system": what they have, not what they ask for.
    if (label === "Online booking" && first && !back && /\b(?:already|currently|now)\s+(?:use|using|have|run)\b[^.?!\n]{0,30}\bbooking/i.test(text.slice(...lineAt(text, first.index))) && text.match(new RegExp(re.source, "gi"))!.length === 1) continue;
    // "My competitor has a blog. Add a blog for us too.": the wish counts, not the first mention.
    let m = first && !back && onlyMentioned(text, first.index, first.index + first.len) ? [...text.matchAll(new RegExp(re.source, re.flags + "g"))].map(x => ({ index: x.index!, len: x[0].length })).find(x => !onlyMentioned(text, x.index, x.index + x.len) && /\b(?:add|need|want|cha(?:hiye|hie|iye|hye|ie)|ka+[vw]a+li+|include|must)\b/i.test(text.slice(...lineAt(text, x.index)))) ?? first : first;
    if (label === "User accounts" && m && hasLogin(text, m.index)) { const wish = [...text.matchAll(new RegExp(re.source, "gi"))].find(x => !hasLogin(text, x.index!)); if (!wish) continue; m = { index: wish.index!, len: wish[0].length }; }
    if (label === "Online payments" && m && !back) { const wish = [...text.matchAll(new RegExp(re.source, "gi"))].map(x => ({ index: x.index!, len: x[0].length })).find(x => !payYou(text, x.index, x.len)); if (!wish) continue; if (payYou(text, m.index, m.len)) m = wish; }
    if (m && (back || kept(text, m.index, m.len) || !negated(m.index) && !negAfter(m.index, m.len)))
      add("feature", label, "Confirmed", m, label === "Online booking" ? "Requested. How it works (reservation or ordering) is still open." : "The capability is explicitly requested. Implementation details may remain open.", label === "Online payments" ? "pay" : label === "Online booking" ? "bookreq" : undefined);
  }

  const topic = (what: string) => (/account|\blog/.test(what) ? "User accounts" : /pay/.test(what) ? "Online payments" : /blog/.test(what) ? "Blog" : /admin/.test(what) ? "Admin dashboard" : /booking/.test(what) ? "Online booking" : /contact/.test(what) ? "Contact form" : "");
  for (const m of [...text.matchAll(EXCL), ...text.matchAll(EXCL_HI)]) {
    if (kept(text, m.index! + m[0].toLowerCase().indexOf(m[1].toLowerCase()), m[1].length)) continue; // "don't remove the blog"
    const what = m[1].toLowerCase(), s = said.find(x => x.label === topic(what));
    if (s && s.stance !== "not") continue; // put off or wanted again
    add("feature", "Excluded: " + what, "Confirmed", { index: m.index!, len: m[0].length }, "The client says they do not want this. Keep it out of the scope.", /account|log ?in/i.test(what) ? "accounts" : undefined);
  }

  for (const { point: p, label, stance } of said) {
    if (!p || (stance === "not" && reqs.some(r => /^Excluded/.test(r.text) && topic(r.text.slice(9).toLowerCase()) === label && r.start! < p.end! && p.start! < r.end!))) continue;
    add(p.category, p.text, p.status, { index: p.start!, len: p.end! - p.start! }, p.why, (stance === "not" || stance === "later") && label === "User accounts" ? "accounts" : undefined);
    if (p.doubt) reqs[reqs.length - 1].doubt = true;
  }

  // budget: the newest message group that names an amount decides it
  const AMOUNT = new RegExp(CASH, "gi");
  // Money that is not the client's budget: paid already, a cost of something else, the old designer's price, an offer, or part of a trick.
  const money: { at: number; end: number; role: string; min?: number; approx: boolean }[] = [];
  for (const p of text.matchAll(/(?:(?!\n\n)[^])+/g)) for (const m of readMoney([{ who: "client", text: p[0] }]).all) {
    const at = p.index! + m.index, s = text.slice(Math.max(0, ...[...text.slice(0, at).matchAll(/[.?!।\n]/g)].map(x => x.index! + 1)), at);
    // "5,000 today, the remaining 15,000 at the end": two parts of a price, and neither is the budget.
    const parts = /\b(?:remaining|balance|the rest)\b/i.test(text.slice(...lineAt(text, at))) && !BUDGET_WORD.test(text.slice(...lineAt(text, at)));
    money.push({ at, end: at + m.len, role: TRICK.test(s) ? "trick" : /\b(?:advance|deposit|upfront|token)\b[^.]*,\s*(?:that(?:['’]?s| is)|i\.?e\.?|which is|so|meaning)\s*$/i.test(s) ? "advance" : parts ? "other" : from.offers?.includes(m.minor) && !/budget|बजट|బడ్జెట్/i.test(p[0]) ? "quote" : m.role === "quote" && (m.every || m.unit) ? "budget" : m.role, min: m.min, approx: m.approx });
  }
  // "60,000 in total" is the budget when no other amount is.
  if (!money.some(m => m.role === "budget" || m.role === "paid" || m.role === "quote")) for (const m of money) if (m.role === "total") m.role = "budget";
  const own = money.some(m => m.role === "budget"), OTHERS = ["paid", "advance", "old", "other", "expense", "adspend", "quote", "trick", ...(own ? ["counter"] : [])];
  const mine = money.reduce((t, m) => (OTHERS.includes(m.role) ? t.slice(0, m.at) + " ".repeat(m.end - m.at) + t.slice(m.end) : t), text);
  const allAmts = [...mine.matchAll(AMOUNT)];
  const marks = [...text.matchAll(/— Client reply —/g)].map(m => m.index!);
  const starts = [0, ...(marks.length ? marks : originalLength < text.length ? [originalLength] : [])];
  const groupOf = (i: number) => starts.filter(x => x <= i).length;
  const lastGroup = allAmts.length ? groupOf(allAmts[allAmts.length - 1].index!) : 0;
  const amts = allAmts.filter(m => groupOf(m.index!) === lastGroup);
  const worth = (s: string) => String(amounts("budget " + s)[0]?.minor ?? s.replace(/[^\d.k]/gi, "").toLowerCase()), amount = (m: RegExpMatchArray) => worth(m[0]);
  const distinct = new Set(amts.map(amount));
  const lastAmt = amts[amts.length - 1];
  const sentence = lastAmt ? text.slice(0, lastAmt.index!).split(/[.!?\n](?=\s|$)/).pop()! : "";
  const corrected = distinct.size > 1 && /\b(?:sorry|now|actually|instead|chang\w*|updat\w*|revis\w*|increas\w*|reduc\w*|correction)\b/i.test(sentence)
    || distinct.size > 1 && /\b(?:sorry|i mean[t]?|correction|galti|kshaminchandi)\b/i.test(text.slice(amts.filter(m => amount(m) !== amount(lastAmt)).pop()!.index!, lastAmt.index!));
  // "Fine, I can stretch to 32,000" in a later message replaces the first amount.
  const raised = distinct.size > 1 && text.slice(amts[0].index!, lastAmt.index!).includes("\n\n") && /\b(?:stretch\w*|go (?:up )?to|raise|extend|bump|lower)\b[^.?!\n]*$/i.test(sentence)
    // "Budget 35,000 kar do" sets a new one.
    || distinct.size > 1 && /\b(?:budget|kharcha)\b/i.test(sentence) && /^\s*(?:rupees|rs|tak)?\s*(?:kar\s?(?:do|dena|dijiye|lo|lete|denge)|karo|cheyandi|cheyyandi|cheddam)\b/i.test(text.slice(lastAmt.index! + lastAmt[0].length));
  // "We can increase to 35000" in a later message, without the word budget.
  const mineNow = money.filter(m => m.role === "budget"), top = mineNow[mineNow.length - 1], up = top && !(lastAmt && lastAmt.index! >= top.at) && mineNow.length > 1 && text.slice(mineNow[0].at, top.at).includes("\n\n") && /\b(?:increase|raise|extend|bump|stretch|lower|reduce|go)\b (?:it |this |the \w+ )?(?:up )?to\s*(?:₹|rs\.?|inr)?\s*$/i.test(text.slice(0, top.at)) ? top : undefined;
  if (distinct.size > 1 && !corrected && !raised && !up) add("constraint", "Conflicting budget amounts", "Unclear", { index: amts[0].index!, len: amts[0][0].length }, "The message states different amounts (" + [...new Set(amts.map(m => m[0].trim()))].join(" vs ") + "). Ask which one applies.", "budget");
  else {
    const earlier = [...new Set(allAmts.map(m => m[0].trim()))].filter(a => lastAmt && worth(a) !== amount(lastAmt));
    const bud0 = up ? null : findIn(mine, new RegExp(`(?:budget|spend|pay)[^.]*?${CASH}|(?:₹|\\$\\s?|\\b(?:rs\\.?|inr|usd)\\s)${DIGITS}`, "i"));
    // "Budget 40k tha, ab 35k hai": the words from the old amount on would say the wrong thing.
    const newest = money.filter(m => m.role === "budget").pop(), today = (f: { index: number; len: number } | null) => (f && newest && newest.end <= f.index + f.len && money.some(m => (m.role === "old" || m.role === "other") && m.at >= f.index && m.end <= newest.at) ? { index: newest.at, len: newest.end - newest.at } : f), bud = today(bud0);
    const budHi = bud || up ? null : today(findIn(mine, new RegExp(`(?:budget|kharcha|kharch)\\b[^.\\n]{0,20}?(?:${SCALED}|\\d[\\d,]*(?:\\.\\d+)?\\s?\\d{3}\\b)|${SCALED}\\s+(?:rupees|rupaye|rupay|rs\\b|tak|ka budget)`, "i")));
    // "around 20k" is a budget (EvidenceGuard warns about the "around"). "around 20k, maybe 25k" is two of them.
    const rough1 = (at: { index: number; len: number }) => { const rest = text.slice(at.index + at.len), lead = text.slice(0, at.index + at.len).split(/[.?!\n](?=\s)/).pop()!; return /\bbudget\b[^.?!\n]*\b(?:pakka na?hi|not (?:yet )?(?:sure|fixed|final|decided)|shayad|may ?be|perhaps)\b[^.?!\n]*\d/i.test(lead) || /^[^.?!\n]{0,12}\b(?:may ?be|could be|might be|can be)\b[^.?!\n]{0,12}\d/i.test(rest) || NOT_FINAL.test(rest) || BUDGET_OPEN.test(rest.split("\n\n")[0]) || money.some(m => m.role === "counter" && m.at < at.index + at.len && at.index < m.end); };
    const range = money.filter(m => m.role === "budget" && m.min !== undefined && !/₹|\$|\brs\b/i.test(text.slice(m.at, m.end))).pop(), said1 = money.filter(m => m.role === "budget").pop();
    const near = said1?.approx ? text.slice(0, said1.at).match(/\S+\s*$/)?.[0].length ?? 0 : 0;
    // "Website for 40k. Logo for 20k": two things with two prices, and nobody said the sum.
    const per = [...mine.matchAll(/\b(website|site|app|store|shop|logo|video|design|branding|reels?|posts?|blog|seo)\s+(?:for|ke liye|ka|ki|ko)\s+(?:₹|rs\.?\s?)?(\d[\d,.]*k?)\b/gi)], two = new Set(per.map(m => m[1].toLowerCase())).size > 1 && new Set(per.map(m => m[2])).size > 1 && per.every(m => money.some(x => x.role === "budget" && x.at < m.index! + m[0].length && m.index! < x.end));
    if (two) add("constraint", "Budget: " + per.map(m => `${m[2]} for the ${m[1].toLowerCase()}`).join(", "), "Unclear", { index: per[0].index!, len: per[per.length - 1].index! + per[per.length - 1][0].length - per[0].index! }, "Each part has its own price. Agree on the whole amount.", "budget");
    else if (range) add("constraint", "Budget range: " + text.slice(range.at, range.end).trim(), "Unclear", { index: range.at, len: range.end - range.at }, "The client gives a range, not one amount.", "budget");
    else if (!bud && !budHi && said1 && !nativeFinds(text).some(f => f.key === "budget")) add("constraint", "Budget: " + (rupees(text.slice(said1.at, said1.end), text.slice(said1.end)) ?? spokenAmount(text.slice(said1.at, said1.end))), rough1({ index: said1.at, len: said1.end - said1.at }) ? "Unclear" : "Confirmed", { index: said1.at - near, len: said1.end - said1.at + near }, rough1({ index: said1.at, len: said1.end - said1.at }) ? "The amount is not firm yet. Ask for the most they can spend." : near ? "An approximate amount." : "A specific amount is stated.", "budget");
    else if (budHi) { const q = text.slice(budHi.index, budHi.index + budHi.len); add("constraint", "Budget: " + (rupees(q, text.slice(budHi.index + budHi.len)) ?? "stated"), rough1(budHi) ? "Unclear" : "Confirmed", budHi, rough1(budHi) ? "The amount is not firm yet. Ask for the most they can spend." : "A specific amount is stated.", "budget"); }
    if (bud && !two) add("constraint", "Budget: " + (mine.slice(bud.index, bud.index + bud.len).match(new RegExp(CASH, "i"))?.[0].trim() ?? "stated"), rough1(bud) ? "Unclear" : "Confirmed", bud, rough1(bud) ? "The amount is not firm yet. Ask for the most they can spend." : earlier.length ? `The client changed this. Earlier: ${earlier.join(", ")}.` : "A specific amount is stated.", "budget");
  }
  // "40k bola tha, 35k mein ho jayega kya?" asks for a price. Nothing is agreed until you say yes.
  const short = /(?<![\d.,₹])(\d{1,3}(?:\.\d)?)\s*(?:mein|mei|me|main|lo|ki)\s+(?:final\s+)?(?:ho|kar|chest?h?a\w*|chey\w*|avut\w*|done)\b/i.exec(text), offered = money.filter(m => m.role === "counter").pop() ?? (short && money.some(m => m.at < short.index && /\d\s?(?:k|thousand|hazaa?r|velu)$/i.test(text.slice(m.at, m.end).trim())) ? { at: short.index, end: short.index + short[1].length } : undefined);
  if (offered) {
    const told = text.slice(offered.at, offered.end).trim(), has = reqs.find(r => r.weightKey === "budget"), at = { index: offered.at, len: offered.end - offered.at };
    const value = (s: string) => (/^\d{1,3}(?:\.\d)?$/.test(s) ? Number(s) * 100000 : Number(worth(s)));
    if (!has) add("constraint", "Budget: " + told, "Unclear", at, "The client asks if you can do it for this. It is agreed only when you say yes.", "budget");
    else if (has.status === "Confirmed" && /^Budget: /.test(has.text) && offered.at > (has.start ?? 0)) { const a = value(told), b = value(has.text.slice(8)); if (a < b && a >= b / 2) { has.status = "Unclear"; has.why = `The client also asks for ${told}. Agree on one amount.`; } }
  }
  // Only an amount that was turned down, is old or waits for a yes: it is shown as a question.
  if (!reqs.some(r => r.weightKey === "budget")) {
    const m = firstRefused(money.filter(m => m.role !== "trick").map(m => ({ ...m, no: moneyRefused(text, m.at, m.end - m.at) })));
    if (m?.no) add("constraint", `${m.no.label}: ${text.slice(m.at, m.end).trim().replace(/[,.\s]+$/, "")}`, "Unclear", { index: m.at, len: m.end - m.at }, m.no.why, "budget");
  }
  else { const held = [...money].reverse().map(m => ({ m, no: moneyRefused(text, m.at, m.end - m.at) })).find(x => x.no?.kind === "cond" && x.m.role === "other"); if (held) { add("decision", `Only if: ${text.slice(held.m.at, held.m.end).trim()}, ${held.no!.cond}`, "Unclear", { index: held.m.at, len: held.m.end - held.m.at }, held.no!.why); reqs[reqs.length - 1].doubt = true; } }
  // "$50 per hour" is a rate. Without the "per hour" it would read as the whole price.
  for (const r of reqs) if (r.weightKey === "budget" && /^Budget: /.test(r.text) && r.end !== undefined) {
    r.text = r.text.replace(/[\s,;]+$/, "");
    const RATE = /^[\s,;]*(?:rs\.?|rupees|usd|dollars)?\s*(?:(?:\/|per|an?|each|every)\s*(hour|hr|day|week|month|article|post|page|video|reel|photo|image|design|word)s?\b|(hourly|daily|weekly|monthly)\b)/i;
    const q = text.slice(r.start, r.end), after = text.slice(r.end).match(RATE) ?? q.match(/\d\s*(?:\/|per |an? )\s*(hour|hr|day|week|month)\b/i), before = text.slice(0, r.start! + Math.max(0, q.search(/[\d₹$]/))).match(/\b(hourly|daily|weekly|monthly)(?:\s+(?:budget|fee|rate|pay|is|of|for))*[\s:]*$/i);
    const said = (after?.[1] ?? after?.[2] ?? before?.[1])?.toLowerCase(); if (!said || / per /.test(r.text)) continue;
    const per = said === "hr" ? "hour" : said === "daily" ? "day" : said.replace(/ly$/, "");
    r.text += " per " + per;
    if (r.status === "Confirmed") r.why = `This is a rate, not the whole price. Agree on ${per === "hour" || per === "day" ? `how many ${per}s, or on a maximum` : per === "week" || per === "month" ? `how many ${per}s it runs` : `how many ${per}s`}.`;
  }
  // Your "What is your budget?" and the answer "25000" (see clientText).
  const toldSum = reqs.some(r => r.weightKey === "budget") ? null : find(/\bbudget\b[^?\n]*\?[^?\n→]*→ [^\d\n]{0,12}\d[\d,]{2,8}(?!\d)[^\n]{0,20}/i), sum = toldSum && amounts("budget " + text.slice(toldSum.index, toldSum.index + toldSum.len).split("→")[1])[0];
  if (toldSum && sum) add("constraint", "Budget: " + (sum.minor / 100).toLocaleString("en-IN"), "Confirmed", toldSum, "The answer to your question about the budget.", "budget");
  const t2 = text.replace(EXCL, " ");
  if (/static (?:website|site)|without (?:any )?backend|no backend/i.test(text) && /(accounts?|log ?in|sign[- ]?up|order history|payments?)/i.test(t2)) {
    const m = find(/static (?:website|site)|without (?:any )?backend|no backend/i);
    add("decision", "Possible conflict: no backend but accounts or payments requested", "Unclear", m, "Accounts and payments usually need a backend or a managed service. Ask which is allowed.");
  }

  // contradiction: no accounts, but a feature that needs one
  const noAcc = [...text.matchAll(EXCL), ...text.matchAll(EXCL_HI)].find(m => /account|log ?in/i.test(m[1]));
  const needs = find(/order history|track (?:my |their |the )?orders?|wish ?list|saved address(?:es)?|my account|loyalty points|reorder/i, true);
  if (noAcc && needs) add("decision", "Possible conflict: no accounts, but “" + text.slice(needs.index, needs.index + needs.len) + "” usually needs one", "Unclear", needs, "Ask whether customers sign in, or how this works without accounts.");

  // "Nahi, payment salon mein hi lenge", "they pay at the counter only": the money is taken on the spot, so nothing is paid online.
  const SPOT = "(?:shop|store|salon|clinic|counter|reception|dukaa?n|hotel|restaurant|office|cent(?:er|re)|gym|school|venue|hospital)";
  const spot = text.match(new RegExp(`\\bpayments?\\s+(?:\\w+\\s+)?${SPOT}\\s*(?:mein|me|mei|main|pe|par|lo|daggara)\\s+(?:hi|ae|mathrame)\\b(?:\\s+(?:le\\w*|hog\\w*|kar\\w*|tees\\w*|this\\w*))?|\\b(?:they|customers?|patients?|clients?|people|members|guests)\\s+(?:will\\s+)?pay\\s+(?:only\\s+)?(?:at|in)\\s+(?:the|our|my)\\s+${SPOT}(?:\\s+only)?\\b`, "i"));
  if (spot && !/\bonline payments? (?:too|also|as well|bhi|kuda|cha(?:hiye|hie|iye|hye|ie)|ka+[vw]a+li+)\b/i.test(text)) {
    for (const r of reqs.filter(r => r.weightKey === "pay" && r.text === "Online payments" && r.start! >= spot.index! && r.start! < spot.index! + spot[0].length)) reqs.splice(reqs.indexOf(r), 1);
    if (!reqs.some(r => r.weightKey === "pay" || /^Excluded: .*pay/i.test(r.text))) add("feature", "Excluded: online payments", "Confirmed", { index: spot.index!, len: spot[0].length }, "The customers pay on the spot. Keep online payment out of the scope.", "pay");
  }

  // "Sirf cash on delivery": they pay at the door, so no online payment is needed.
  const cod = text.match(/\b(?:only|sirf|just|bas|mathrame)\s+(?:cash on delivery|cod)\b|\b(?:cash on delivery|cod)\s+(?:only|hi|mathrame)\b/i);
  if (cod) { const at = { index: cod.index!, len: cod[0].length }, already = reqs.some(r => /^Excluded: .*pay/i.test(r.text)); add("decision", "Cash on delivery only", "Confirmed", at, "Customers pay at the door. No online payment is needed."); if (!already) add("feature", "Excluded: online payments", "Confirmed", at, "The client says they do not want this. Keep it out of the scope.", "pay"); }

  // "Cash on delivery for now, online payment later": how they pay until then.
  const cash = !cod && notNow("Online payments") ? find(/\b(?:cash on delivery|cod)\b/i) : null;
  if (cash && !negated(cash.index) && !negAfter(cash.index, cash.len) && !onlyMentioned(text, cash.index, cash.index + cash.len)) add("decision", "Cash on delivery for now", "Confirmed", cash, "Customers pay at the door until online payment is added.");

  // contradiction: two different dates in one message
  const dateRe = new RegExp(`\\b(?:\\d{1,2}(?:st|nd|rd|th)?\\s+(?:${MONTHS})\\.?|(?:${MONTHS})\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?)\\b`, "gi");
  let off = 0;
  for (const para of text.split("\n\n")) {
    const ds = [...para.matchAll(dateRe)].filter(d => !otherDay(para, d.index!, d[0].length) && !dayRefused(para, d.index!, d[0].length) && !forTheirs(para, d.index!, d[0].length) && !eventAt(para, d.index!, d[0].length));
    ds.splice(0, ds.length, ...ds.filter(d => !otherSubject(para, d.index!, ds)));
    if (ds.some(d => onlyDue(para, d.index!, ds)) ) ds.splice(0, ds.length, ...ds.filter(d => onlyDue(para, d.index!, ds)));
    const distinct = new Set(ds.map(d => d[0].toLowerCase().replace(/\W+/g, "")));
    // "Needed by 3 May. Launch the site by 9 May.": both speak about the work.
    const both = ds.filter(d => BY.test(clauseAt(para, d.index!)) && /\b(?:site|website|app|page|store|logo|project|work)\b/i.test(clauseAt(para, d.index!)));
    if (distinct.size > 1 && (both.length > 1 && new Set(both.map(d => dayMonth(d[0]))).size > 1 && !/instead|\bnow\b|chang|actually|sorry|not .{0,20}but|postpone|prepone|extend|push|→/i.test(para) || !/instead|\bnow\b|change|actually|sorry|not .{0,20}but|postpone|prepone|\bnew (?:one|date|deadline)\b|launch|event|demo|review/i.test(para)))
      add("date", "Two different dates in one message", "Unclear", { index: off + ds[0].index!, len: ds[0][0].length }, "The message gives " + ds.map(d => d[0]).join(" and ") + ". Ask which is the delivery date.");
    off += para.length + 2;
  }
  // Two messages that each give a different last date, with no word that says the plan changed.
  const DUE = /\b(?:deadline|deliver\w*|finish\w*|complete\w*|ready|live|launch(?:ed)?|done|need(?:ed)? (?:it|this))\b[^.?!\n]{0,40}\b(?:by|before|on|is)\b/i, MOVED = /instead|\bnow\b|chang|actually|sorry|not .{0,20}but|postpone|prepone|extend|push(?:ed)?|earlier|new date|more time|\bok(?:ay)?\b|→/i;
  const due = paras(text).flatMap(p => { const d = [...p.text.matchAll(dateRe)].find(x => !eventAt(p.text, x.index!, x[0].length) && !otherDay(p.text, x.index!, x[0].length) && !dayRefused(p.text, x.index!, x[0].length)); return d && DUE.test(p.text) ? [{ at: p.start + d.index!, said: d[0], moved: MOVED.test(p.text), key: dayMonth(d[0]) }] : []; });
  const lastDue = due[due.length - 1], other = due.find(d => d.key !== lastDue?.key);
  const datesClash = !!lastDue && !!other && !lastDue.moved;
  if (datesClash) add("date", "Two different dates", "Unclear", { index: other!.at, len: other!.said.length }, `One message says ${other!.said} and a later one says ${lastDue.said}, without saying that the plan changed. Ask which date is right.`, "deadline");

  // dates
  const DATE = new RegExp(`(?:\\b(?:by|before|until|on))?(?<!\\s)\\s*(?:\\b(?:${MONTHS})\\b\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?\\b(?![,.]?\\d)(?:,?\\s+\\d{4})?|(?<![\\d,.])\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?(?:${MONTHS})\\b(?!\\s+be\\b)\\.?(?:,?\\s+\\d{4})?)`, "gi");
  // "The wedding is on 5 March" says when it happens, not when the work has to be ready.
  const days = [...text.matchAll(DATE)].map(m => ({ index: m.index!, len: m[0].length, event: eventAt(text, m.index! + (m[0].match(/^\s*(?:on\s+)?/i)?.[0].length ?? 0), m[0].replace(/^\s*(?:on\s+)?/i, "").length), other: otherDay(text, m.index!, m[0].length), no: dayRefused(text, m.index!, m[0].length) }));
  { const free = days.filter(d => !d.event && !d.other && !d.no), open = dayOpen(text), ends = free.map(d => ({ index: d.index + d.len - 1 }));
    free.forEach((d, i) => { if (otherSubject(text, ends[i].index, ends) || (open && !plainlyDue(clauseAt(text, ends[i].index)))) d.event = true; }); }
  // "Full album by 4 April": the client's own material. It is only the delivery day when nothing else can be.
  const theirs = (d: { index: number; len: number }) => { const line = around(text, d.index, d.len); return MATERIAL.test(line) && !DUE_WORD.test(line) && !/\b(?:web ?site|site|app|logo|store|shop|you|work|project|design)\b/i.test(line); };
  if (new Set(days.filter(d => !d.event && !d.other && !d.no).map(d => dayMonth(text.slice(d.index, d.index + d.len)))).size === 2) { const free = days.filter(d => !d.event && !d.other && !d.no), all = free.map(d => ({ index: d.index + d.len - 1 })); if (free.some((_, i) => onlyDue(text, all[i].index, all))) free.forEach((d, i) => { if (!onlyDue(text, all[i].index, all)) d.event = true; }); }
  const loose = days.filter(d => !d.event && !d.other && !d.no && theirs(d)), date = days.filter(d => !d.event && !d.other && !d.no && !loose.includes(d)).pop() ?? (days.some(d => d.no) ? undefined : loose[loose.length - 1]), refused = firstRefused(days), eventDay = days.filter(d => d.event).pop(), step = days.filter(d => !d.event && d.other).pop();
  if (step) {
    const [a, b] = lineAt(text, step.index + step.len - 1), whole = text.slice(a, b), cut = ownPart(whole), line = a + cut.length > step.index ? cut : whole;
    add("date", "Date along the way: " + line, "Confirmed", { index: a, len: line.length }, "This date is for one step. It does not say when the whole work has to be ready.", "step");
  }
  if (loose.length && !(date && loose.includes(date))) { const d = loose[loose.length - 1], line = text.slice(...lineAt(text, d.index + d.len - 1)); add("date", "Date along the way: " + line, "Unclear", { index: d.index, len: d.len }, "It looks like the day for something the client sends. Ask what has to be ready then.", "step"); }
  if (eventDay) {
    const words = text.slice(eventDay.index, eventDay.index + eventDay.len), quote = words.replace(/^\s*(?:on\s+)?/i, "");
    add("date", "Event date: " + quote, "Confirmed", { index: eventDay.index + words.length - quote.length, len: quote.length }, "This is the day of the event. Ask by when the work has to be ready.", "event");
  }
  if (date && !datesClash) {
    const quote = text.slice(date.index, date.index + date.len).trim();
    const hasYear = /\d{4}/.test(quote), maybe = MAYBE_DAY.test(around(text, date.index, date.len)), open = maybe || loose.includes(date) || unclearDay(text, date.index, date.len);
    add("date", "Delivery date: " + quote.replace(/^(by|before|until|on)\s+/i, ""), open ? "Unclear" : "Confirmed", { index: date.index + (date.len - date.len + text.slice(date.index).indexOf(quote)), len: quote.length }, maybe ? "This day is a question or a guess, not a promise. Ask the client to confirm it." : open ? "The message does not say that the work has to be ready on this day. Ask what the date is for." : hasYear ? "A specific date is stated." : "A day and month are stated. The year is not.", "deadline");
  }

  // "in two weeks", "by Friday", "25/01/2027", "after I pay the advance"
  const rough = relative(text), soon = rough && from.sent ? relative(text, from.sent(rough.index)) : rough;
  if (soon?.kind === "date" && (!date || soon.index > date.index)) {
    if (date) reqs.splice(reqs.findIndex(r => r.weightKey === "deadline"), 1);
    if (otherDay(text, soon.index, soon.len) || PAY_YOU.test(around(text, soon.index, soon.len))) add("date", "Date along the way: " + around(text, soon.index, soon.len).replace(/[.?!।\n]$/, ""), "Confirmed", soon, "This date is for one step. It does not say when the whole work has to be ready.", "step");
    else { const maybe = MAYBE_DAY.test(around(text, soon.index, soon.len)); add("date", "Delivery date: " + longDate(soon.iso!), maybe ? "Unclear" : "Confirmed", soon, maybe ? "This day is a question or a guess, not a promise. Ask the client to confirm it." : "A specific date is stated.", "deadline"); }
  } else if (soon && !date) add("date", `Deadline wording: “${full.slice(soon.index, soon.index + soon.len).trim()}”` + (soon.iso ? ` (likely ${longDate(soon.iso)})` : ""), "Unclear", soon, soon.why || "Worked out from the day the message was sent. The client has not said this date.", "deadline");

  if (refused?.no && !reqs.some(r => r.weightKey === "deadline")) { const quote = text.slice(refused.index, refused.index + refused.len).trim().replace(/\.$/, ""); add("date", `${refused.no.label}: ${quote.replace(/^(by|before|until|on)\s+/i, "")}`, "Unclear", { index: text.indexOf(quote, refused.index), len: quote.length }, refused.no.why, "deadline"); }

  // "5 PM IST": the hour is its own point, so the day stays a day. Without a named place the zone is asked, not assumed.
  const clock = clockIn(text), para = (i: number) => text.slice(0, i).split("\n\n").length;
  if (clock) {
    const day = reqs.filter(r => r.weightKey === "deadline" && r.start !== undefined).pop(), old = !!day && para(day.start!) > para(clock.index), theirs = /\b(?:my|our|your|local)\b/i.test(clock.zone);
    add("date", "Delivery time: " + clock.words, clock.zone && !old && !theirs ? "Confirmed" : "Unclear", clock, old ? "The delivery date was given after this hour. Ask if the hour still counts." : clock.zone && !theirs ? "The hour and its place are stated. Work out what it is in your own time." : "The hour is stated, but not the place it counts in. Ask when you are not in the same time zone.");
  }

  // "I will provide photos, text, domain and hosting" settles two decisions: who brings the content and who handles the hosting.
  const HOST = /hosting|domain/i, STUFF = /image|photo|\bpics?\b|content|\btext|description|menu|clip|footage|video|logo|copy|product details/i;
  const both = (q: string, at: number, why: string) => {
    const m = q.match(/^((?:(?:i|we)(?:'ll| will)\s+)?(?:\w+)\s+)(?:(?:all|the|my|our)\s+)?(.+)$/i), list = m?.[2].split(/\s*,\s*(?:and\s+)?|\s+and\s+/i) ?? [];
    const host = list.filter(x => HOST.test(x)), stuff = list.filter(x => !HOST.test(x)); if (!m || !host.length || !stuff.some(x => STUFF.test(x))) return false;
    const verb = m[1].replace(/^(?:i|we)(?:'ll| will)\s+/i, ""), said = (xs: string[]) => verb + (xs.length > 1 ? xs.slice(0, -1).join(", ") + " and " + xs[xs.length - 1] : xs[0]);
    add("responsibility", "Client responsibility: " + said(stuff), "Confirmed", { index: at, len: q.length }, why, "content"); add("responsibility", "Client responsibility: " + said(host), "Confirmed", { index: at, len: q.length }, why, "hosting"); return true;
  };
  // responsibilities (every mention, since later replies add more)
  for (const m of text.matchAll(/(?:i|we)(?:'ll| will)\s+(?:provide|supply|send|write|handle)[^.\n]*/gi)) {
    const q = ownPart(m[0]);
    if (both(q, m.index!, "Responsibility is assigned explicitly.")) continue;
    const key = /hosting|domain/i.test(q) ? "hosting" : /image|photo|content|text|description|menu|clip|footage|video|logo|copy|product details|tagline|(?:shop|brand|business|company) name/i.test(q) ? "content" : undefined;
    if (!key && ownPay(q)) continue; // "I will send the balance via UPI" is a payment, not something for the work
    add("responsibility", "Client responsibility: " + q.replace(/^(i|we)(?:'ll| will)\s+/i, ""), "Confirmed", { index: m.index!, len: q.length }, "Responsibility is assigned explicitly.", key);
  }
  // "We'll give the photos", "We shoot on our phone and send you the clips"
  for (const m of text.matchAll(/\b(?:i|we)(?:['’]ll| will| can)\s+(?:give|share|upload|e-?mail|arrange)\b[^.\n]*|\b(?:i|we)\s+(?:shoot|record|film|take|click|write|have)\b[^.\n]{0,40}\b(?:send|give|share)\s+(?:you\s+|them\s+|it\s+)[^.\n]*/gi)) {
    if (!/image|photo|pic|content|\btext|menu|clip|footage|video|logo|product details/i.test(m[0])) continue;
    add("responsibility", "Client responsibility: " + m[0].replace(/^(?:i|we)(?:['’]ll| will| can)?\s+/i, ""), "Confirmed", { index: m.index!, len: m[0].length }, "Responsibility is assigned explicitly.", "content");
  }
  // Hindi / Hinglish responsibilities: "photos main dunga", "hum content denge"
  for (const m of text.matchAll(/(?:\b(?:main|mai|mein|hum)\s+(?:\w+\s+){0,6}?(?:de\s+)?(?:dunga|dungi|denge|bhejunga|bhejungi|bhej dunga|likhunga|likhungi|dalunga)\b[^.\n]*)|(?:\b(?:\w+\s+){1,3}(?:main|mai|hum)\s+(?:\w+\s+(?:pe|par|mein|me)\s+)?(?:de\s+|bhej\s+|daal\s+|dal\s+)?(?:dunga|dungi|denge|bhejunga|bhejungi)\b)/gi)) {
    const q = m[0].trim();
    const key = /hosting|domain/i.test(q) ? "hosting" : /image|photo|pic|content|text|likh|menu|logo|video/i.test(q) ? "content" : undefined;
    add("responsibility", "Client responsibility: " + q, "Confirmed", { index: m.index! + (m[0].length - m[0].trimStart().length), len: q.length }, "Responsibility is assigned explicitly (Hindi).", key);
  }
  // "My manager will email the menu and photos", "Photos nenu pampistanu"
  for (const m of text.matchAll(/\b(?:my|our)\s+[a-z]+\s+will\s+(?:provide|supply|send|e?-?mail|share|give|upload)\b[^.\n]*|\b(?:[a-z]+\s+){1,3}(?:nenu|memu|meme|maa\s+[a-z]+)\s+(?:pampist|pampinch|isth?a|istam|ichest|pettukunta|pett?ist)[a-z]*/gi)) {
    const q = m[0].trim(), key = /hosting|domain/i.test(q) ? "hosting" : /image|photo|pic|content|text|menu|logo|video|details/i.test(q) ? "content" : undefined; if (!key) continue;
    add("responsibility", "Client responsibility: " + q, "Confirmed", { index: m.index! + (m[0].length - m[0].trimStart().length), len: q.length }, "Responsibility is assigned explicitly.", key);
  }
  const acc = find(/accept(?:ed)?\s+(?:it\s+|the (?:site|website|work)\s+)?(?:once|when|after)[^.\n]*|(?:done|finished|complete)\s+(?:when|once)[^.\n]*/i);
  if (acc) add("decision", doneText(full.slice(acc.index, acc.index + acc.len)), "Confirmed", acc, "The client says when the work counts as done.", "acceptance");
  const bk = find(/table reservations?(?: only)?|food ordering(?: only)?/i);
  if (bk && /should|only|both/i.test(text)) add("decision", "Booking type: " + text.slice(bk.index, bk.index + bk.len), "Confirmed", bk, "The client says which kind of booking.", "booking");
  const collect = find(/collect (?:their |the )?orders? from the store|(?:dukaan|dukan|store|shop) se (?:le|utha|collect)\w*|home delivery|deliver(?:y)? to (?:the )?customers?|shipping/i);
  const ships = type === "ecommerce" && !collect ? find(/\b(?:both\s+)?(?:delivery|store pick-?up|pick-?up)\s*(?:and|&|\+)\s*(?:delivery|store pick-?up|pick-?up)\b|\b(?:only\s+)?(?:store pick-?up|pick-?up|delivery)\s+only\b|\bonly\s+(?:store pick-?up|pick-?up|delivery)\b|\b(?:by|via)\s+courier\b|\bstore pick-?up\b/i) : null;
  if (ships) add("decision", "Fulfilment: " + text.slice(ships.index, ships.index + ships.len).toLowerCase(), "Confirmed", ships, "The client says how customers get their orders.", "fulfilment");
  if (collect) add("decision", /collect|se (?:le|utha)/i.test(text.slice(collect.index, collect.index + collect.len)) ? "Fulfilment: in-store collection" : "Fulfilment method mentioned", /collect|se (?:le|utha)/i.test(text.slice(collect.index, collect.index + collect.len)) ? "Confirmed" : "Unclear", collect, "Order handling is described.", "fulfilment");
  // "I sent it by UPI. Customers pay with Razorpay.": only the second one is about the website.
  const gwAt = [...text.matchAll(/\b(?:razorpay|stripe|paypal|paytm|upi|cashfree|payu)\b/gi)].filter(m => !ownAt(text, m.index!)).pop(), gw = gwAt ? { index: gwAt.index!, len: gwAt[0].length } : null;
  if (gw && !notNow("Online payments")) add("decision", "Payment gateway: " + text.slice(gw.index, gw.index + gw.len), "Confirmed", gw, "A gateway is named.", "gateway");
  const guest = find(/guest checkout[^.]*/i);
  if (guest) add("decision", "Guest checkout accepted", "Confirmed", guest, "Customer accounts are not required.", "accounts");

  // vague words
  for (const w of Object.keys(VAGUE)) {
    const m = find(new RegExp(`(?<!mobile[- ])\\b${w.replace("-", "[- ]")}\\b`, "i"));
    if (!m) continue;
    if (w === "around" && reqs.some(r => r.text === "Approximate page count")) continue;
    if (["asap", "quickly", "jaldi", "turant", "urgent"].includes(w)) {
      if (reqs.some(r => r.weightKey === "deadline")) continue;
      add("date", `Deadline wording: “${text.slice(m.index, m.index + m.len)}”`, "Unclear", m, VAGUE[w], "deadline");
    } else if (["affordable", "sasta", "cheap"].includes(w) && reqs.some(r => r.weightKey === "budget")) continue;
    else if (w === "around") continue;
    else add("design", `Vague wording: “${text.slice(m.index, m.index + m.len)}”`, "Unclear", m, VAGUE[w], ["affordable", "sasta", "cheap"].includes(w) ? "budget" : ["modern", "clean", "professional", "simple", "attractive", "friendly", "badhiya", "sundar", "stylish", "premium"].includes(w) ? "design" : undefined);
  }

  // the same decisions written in Hindi or Telugu script
  for (const f of [...nativeFinds(text), ...romanFinds(text)]) {
    if (f.key === "deadline" && reqs.some(r => r.weightKey === "deadline" && r.status === "Confirmed")) continue;
    if (f.key === "deadline") for (const r of reqs.filter(r => r.weightKey === "deadline" && (r.start ?? 0) >= f.index && r.end! <= f.index + f.len)) reqs.splice(reqs.indexOf(r), 1);
    if (/^(?:Languages|Cash on delivery)/.test(f.text) && reqs.some(r => /^(?:Languages:|Cash on delivery|Excluded: online payments)/.test(r.text) && r.text.slice(0, 4) === f.text.slice(0, 4))) continue;
    if ((f.key === "pay" || f.key === "gateway") && f.index !== undefined && ownAt(text, f.index)) continue;
    if (f.text === "User accounts" && f.index !== undefined && hasLogin(text, f.index)) continue;
    if (f.text === "Excluded: payments" && reqs.some(r => r.text === "Excluded: online payments")) continue;
    if (notNow(f.text) || ((f.key === "pay" || f.key === "gateway") && notNow("Online payments")) || (f.key === "accounts" && notNow("User accounts"))) continue;
    if (f.status === "Confirmed" && (f.category === "feature" || f.key === "pay" || f.key === "bookreq") && !NOT_NOW.test(f.text) && conditional(text, f.index, f.len)) {
      if (!notNow(f.text)) add("decision", "Only if: " + f.text, "Unclear", { index: f.index, len: f.len }, "The client ties this to a condition. Ask before you include it."); continue;
    }
    const same = reqs.filter(r => (f.key ? r.weightKey === f.key : r.text === f.text || (f.category === "objective" && r.category === "objective")));
    // A later message wins, whichever script it is in. Something vague never replaces something clear.
    if (f.status === "Unclear" ? same.some(r => r.status === "Confirmed") && f.key !== "design" : same.some(r => r.status === "Confirmed" && (f.key && !["pay", "bookreq", "content"].includes(f.key) ? (r.start ?? 0) >= f.index : true))) continue;
    if (f.key && f.status === "Confirmed" && !["pay", "bookreq", "content"].includes(f.key)) for (const r of same) reqs.splice(reqs.indexOf(r), 1);
    add(f.category, f.text, f.status, { index: f.index, len: f.len }, f.why, f.key);
  }

  // "I have hosting and a domain already", "White and gold colours": said in passing, but settled.
  for (const f of plainFinds(text, type)) {
    const same = reqs.filter(r => r.weightKey === f.key);
    if (f.key !== "design" && !/^(?:Domain|Hosting): .+\. (?:Domain|Hosting): /.test(f.text) && same.some(r => r.status === "Confirmed" && ((r.start ?? 0) >= f.index || f.status === "Unclear"))) continue;
    // Colours stand beside a vague word like "modern", which is still worth asking about.
    if (f.key !== "design") for (const r of same) reqs.splice(reqs.indexOf(r), 1);
    else for (const r of same.filter(r => r.text.startsWith("Colours: "))) reqs.splice(reqs.indexOf(r), 1);
    add(f.category, f.text, f.status, { index: f.index, len: f.len }, f.why, f.key);
  }

  // "Agar extra paisa nahi lagega toh …": a wish with a condition stays visible, also when the rules do not know the thing.
  for (const s of text.matchAll(/[^.?!।\n]+/g)) {
    const c = tiedIn(s[0]); if (!c || reqs.some(r => r.start !== undefined && r.start < s.index! + s[0].length && s.index! < r.end!)) continue;
    const from1 = c.from < 3 ? c.to : 0, rest = s[0].slice(from1, c.from < 3 ? undefined : c.from), lead = rest.length - rest.trimStart().length, wish = rest.trim();
    if (wish.split(/\s+/).length > 1) add("decision", "Only if: " + wish, "Unclear", { index: s.index! + from1 + lead, len: wish.length }, "The client ties this to a condition. Ask before you include it.");
  }

  // "I said ₹30,000. Now it is only ₹26,000": the later amount is the budget.
  const first = reqs.find(r => r.weightKey === "budget" && r.start !== undefined && (r.status === "Confirmed" || /^(?:Conflicting budget|Old amount|Not the budget|Budget: )/.test(r.text)));
  // The quote can be longer than the amount ("Budget 30k bola tha, ab 24k"), so what comes after is read from the amount on.
  const told0 = first && /^Budget: /.test(first.text) ? first.evidence!.indexOf(first.text.slice(8).match(/\d[\d,]*(?:\.\d+)?/)?.[0] ?? "\0") : -1, past = first && (told0 !== undefined && (told0 as number) >= 0 ? first.start! + (told0 as number) + first.text.slice(8).replace(/^[^\d]*/, "").length : first.end!);
  const again = first && (moved(text) ?? newSum(text, Math.min(past!, first.end!)) ?? onlyNow(text, Math.min(past!, first.end!)) ?? notBut(text, first.start!));
  if (first && again && sumOf(again.text) !== sumOf(first.text)) {
    const was = text.slice(first.start, first.end).trim(); for (let i = reqs.length - 1; i >= 0; i--) if (reqs[i].weightKey === "budget") reqs.splice(i, 1);
    add("constraint", "Budget: " + again.text, "Confirmed", { index: again.at, len: again.len }, `The client changed this. Earlier: ${was}.`, "budget");
  }
  else if (first && !again && first.status === "Confirmed" && takenAway(text, Math.min(past!, first.end!))) { first.status = "Unclear"; first.why = "The client took this amount back and did not name a new one. Ask what they can spend now."; }
  else if (first && first.status === "Confirmed" && /^Budget: /.test(first.text)) { const other = outdated(text, Math.min(past!, first.end!), sumOf(first.text)), too = other ? undefined : alsoFine(text, Math.min(past!, first.end!), sumOf(first.text)); if (too) { first.status = "Unclear"; first.why = `The client names ${first.text.slice(8)}, and also ${too}. Ask which one counts.`; } if (other) { first.status = "Unclear"; first.why = `The client names ${first.text.slice(8)} as an amount from before, and also ${other}. Ask which one counts.`; } }
  // "Budget 30k bola tha 24k hai": when no rule could choose, the amounts are asked about. A budget the client typed never disappears.
  if (!reqs.some(r => r.weightKey === "budget")) for (const s of text.matchAll(/[^.?!।\n]+(?:\.(?=\d)[^.?!।\n]*)*/g)) {
    if (!/\bbudget\b(?!\s*[- ]?(?:friendly|app|tracker|planner|calculator))|बजट|బడ్జెట్/iu.test(s[0]) || THEIRS.test(s[0])) continue;
    const both = sumTexts(s[0]).filter(b => !money.some(m => m.role === "trick" && m.at < s.index! + b.at + b.text.length && s.index! + b.at < m.end)); if (!both.length || /\b(?:ads?|advert\w*|marketing|boost\w*|hosting|media)\b|विज्ञापन|యాడ్/iu.test(s[0])) continue;
    const newer = both.length === 2 ? onlyNow(text, s.index! + both[0].at + both[0].text.length) : undefined;
    if (newer) { add("constraint", "Budget: " + newer.text, "Confirmed", { index: newer.at, len: newer.len }, `The client changed this. Earlier: ${both[0].text}.`, "budget"); break; }
    add("constraint", both.length > 1 ? "Conflicting budget amounts" : "Budget: " + both[0].text, "Unclear", { index: s.index! + both[0].at, len: both[both.length - 1].at + both[both.length - 1].text.length - both[0].at }, both.length > 1 ? `The client names ${both.map(b => b.text).join(" and ")}. Ask which one counts.` : "It is not clear if this amount is the budget. Ask.", "budget"); break;
  }
  // "Budget sumaru 30k, not sure": an amount, but no promise.
  for (const r of reqs) if (r.weightKey === "budget" && r.status === "Confirmed" && r.start !== undefined && unsureSum(text, r.start, r.end!)) { r.status = "Unclear"; r.why = "The amount is not firm yet. Ask for the most they can spend."; }
  // Every way of reading a price or a day goes through the same last check.
  reqs.forEach((r, i) => { reqs[i] = turnedDown(r, text); });
  // The shared grammar for Hindi, Telugu and mixed typing has the last word about each feature.
  for (const x of verdicts(text)) {
    const same = (r: Requirement) => { const t = r.text.replace(NOT_NOW, "").toLowerCase(); return r.category !== "objective" && (t === x.label.toLowerCase() || (x.label === "User accounts" && (t === "login" || r.weightKey === "accounts" && /login|account/.test(t))) || (x.label === "Online payments" && /^(?:online )?payments?$/.test(t)) || (x.label === "Online booking" && /^(?:online )?booking$/.test(t)) || (x.label === "Admin dashboard" && t === "admin panel")); };
    const mine = reqs.filter(same), out = mine.find(r => /^Excluded:/i.test(r.text)), at = { index: x.at, len: x.len }, name = x.label === "User accounts" ? "user accounts" : x.label.toLowerCase();
    if (x.label === "Online payments" && (!mine.length || x.verdict === "unsure") && !/online|gateway|ऑनलाइन|ఆన్/i.test(text.slice(x.from, x.from + 24))) continue;
    const drop = () => { for (let i = reqs.length - 1; i >= 0; i--) if (same(reqs[i])) reqs.splice(i, 1); };
    // An answer the client gave through the link, or a clash between two people, is settled elsewhere.
    if (x.verdict === "no" && !(out && mine.length === 1)) { drop(); add("feature", "Excluded: " + name, "Confirmed", at, "The client says they do not want this. Keep it out of the scope.", x.label === "User accounts" ? "accounts" : undefined); }
    else if (x.verdict === "later" && !out && !mine.some(r => /^Later:/.test(r.text))) { drop(); add("decision", "Later: " + x.label, "Confirmed", at, "The client wants this later. It is not part of the current price."); }
    else if (x.verdict === "if" && !mine.some(r => /^Only if:/.test(r.text))) { drop(); add("decision", "Only if: " + x.label, "Unclear", at, "The client ties this to a condition. Ask before you include it."); reqs[reqs.length - 1].doubt = true; }
    else if (x.verdict === "unsure" && (!mine.some(r => r.status === "Unclear" || NOT_NOW.test(r.text)) || (out && mine.length === 1 && ((out.start! < x.at + x.len && x.at < out.end! && NOT_SURE.test(text.slice(x.at, x.at + x.len))) || (out.end! <= x.from && /(?:^|[^\p{L}\p{M}])(?:par|lekin|magar|ab|kani|kaani|ippudu|but|now|पर|लेकिन|मगर|अब|కానీ|ఇప్పుడు)[^\p{L}\p{M}]/iu.test(text.slice(out.end!, x.from))))))) { drop(); add("feature", x.label, "Unclear", at, "The sentence around it is not a clear yes. Ask if the client wants this now.", x.label === "Online payments" ? "pay" : x.label === "Online booking" ? "bookreq" : undefined); reqs[reqs.length - 1].doubt = true; }
    // "Sirf gallery, aur kuch nahi": the no is about everything else.
    else if (x.verdict === "yes" && x.sure && out && mine.length === 1 && (out.start ?? 0) <= x.from + x.len) { drop(); add("feature", x.label, "Confirmed", at, "The capability is explicitly requested. Implementation details may remain open.", x.label === "Online payments" ? "pay" : x.label === "Online booking" ? "bookreq" : undefined); }
    // The careful rule for "not a clear yes" works with loose words. When the grammar understood every word, that is better.
    else if (x.verdict === "yes" && x.sure && mine.length === 1 && mine[0].status === "Unclear" && mine[0].text === x.label && /^The sentence around it/.test(mine[0].why)) { mine[0].status = "Confirmed"; mine[0].doubt = undefined; mine[0].why = "The capability is explicitly requested. Implementation details may remain open."; }
    else if (x.verdict === "yes" && !mine.length && !(x.label === "User accounts" && reqs.some(r => /login|account/i.test(r.text))) && !(x.label === "Online payments" && reqs.some(r => /\bpay/i.test(r.text)))) add("feature", x.label, "Confirmed", at, "The capability is explicitly requested. Implementation details may remain open.", x.label === "Online payments" ? "pay" : x.label === "Online booking" ? "bookreq" : undefined);
  }
  // "Leave out reviews": the thing after "out".
  for (const m of text.matchAll(/\b(?:leave|leaving|left)\s+out\s+(?:the\s+|our\s+|any\s+)?(reviews|testimonials|gallery|blog|chat|booking|login|notifications|contact form|catalogue)\b/gi)) if (!reqs.some(r => r.text.toLowerCase().includes(m[1].toLowerCase()) && r.category !== "objective") && !/\b(?:do\s?n['’]?t|not|never)\s+(?:\w+\s+){0,2}$/i.test(text.slice(0, m.index!))) add("feature", "Excluded: " + m[1].toLowerCase(), "Confirmed", { index: m.index!, len: m[0].length }, "The client says they do not want this. Keep it out of the scope.");
  // "I said no blog last week. Put it back now please.": the last word counts. With two things turned down, nobody can say which.
  const back = [...text.matchAll(/\b(?:put|add|bring|get|include)\s+(?:it|that|this|that one|them|those|both)\s+(?:back(?:\s+in)?|in after all|again)\b|\b(?:want|need|have|like)\s+(?:it|that|them|those|both)\s+(?:back|after all|again)\b|\b(?:keep|include|add)\s+(?:it|that|them|those|both)\s+after all\b/gi)].pop();
  if (back && !/\b(?:do\s?n['’]?t|not|never|if|unless|maybe)\b[^.?!\n]*$/i.test(text.slice(0, back.index!)) && text[back.index! + back[0].length] !== "?") {
    const gone = reqs.filter(r => /^Excluded: /.test(r.text) && r.status === "Confirmed" && (r.start ?? 0) < back.index!), near = gone.filter(r => !/[.?!\n][^.?!\n]*[.?!\n]/.test(text.slice(r.end ?? 0, back.index!)));
    if (near.length === 1 || /\b(?:them|those|both)\b/i.test(back[0])) for (const r of near) { const what = r.text.slice(10), f = FEATURES.find(([n]) => n.toLowerCase() === what.toLowerCase() || (n === "Online booking" && /booking/i.test(what))) ?? [what[0].toUpperCase() + what.slice(1)]; Object.assign(r, { text: f[0], status: "Confirmed", start: r.start, end: back.index! + back[0].length, evidence: text.slice(r.start, back.index! + back[0].length), weightKey: f[0] === "Online booking" ? "bookreq" : f[0] === "Online payments" ? "pay" : f[0] === "User accounts" ? "accounts" : undefined, why: "The client turned this down first, and then asked for it again." }); }
    else for (const r of near) Object.assign(r, { status: "Unclear", doubt: true, text: r.text.charAt(10).toUpperCase() + r.text.slice(11), why: "The client wants one of these back, but not which one. Ask." });
  }
  // "Blog ippudu vaddu, tarvata chuddam" is one decision, not two.
  for (let i = reqs.length - 1; i >= 0; i--) if (/^Excluded: /.test(reqs[i].text) && reqs.some(r => /^Later: /.test(r.text) && r.text.slice(7).toLowerCase() === reqs[i].text.slice(10).toLowerCase())) reqs.splice(i, 1);
  // "Add booking once the owner gives the green light": a wish that is named never disappears. What no rule understood is asked.
  for (const m of text.matchAll(/\b(?:add|include|want|need|put in|set up|build|create|make)\s+(?:(?:a|an|the|some|online|also|in)\s+){0,2}(?=(?:[a-z]+\s+)?(?:booking|contact form|gallery|blog|login)\b(?!\s+(?:posts?|articles?|details|id|credentials|pages? (?:design|copy))))/gi)) {
    const at = m.index! + m[0].length, hit = text.slice(at).match(/^(?:[a-z]+\s+)?(booking|contact form|gallery|blog|login)/i)!, what = text.slice(at + hit[0].length), label = { booking: "Online booking", "contact form": "Contact form", gallery: "Gallery", blog: "Blog", login: "User accounts" }[hit[1].toLowerCase()]!;
    if (reqs.some(r => r.text.toLowerCase().includes(hit[1].toLowerCase()) || r.text.toLowerCase().includes(label.toLowerCase()) || (r.start !== undefined && r.start <= at && r.end! > at && r.category !== "objective"))) continue;
    // "A website for our booking company": their trade. "A booking website": booking is what it is for.
    if (label === "Online booking" && /^\s+(?:company|business|agency|office|counter|firm|team|staff|clerk)\b/i.test(what)) continue;
    if (label === "Online booking" && /^\s+(?:web ?site|site|web ?app|app|portal|platform|system)\b/i.test(what) && !conditional(text, at, hit[0].length) && !waiting(text, [{ start: at, end: at + hit[0].length } as Requirement], [], () => {}).length && !/\b(?:maybe|might|perhaps|later|not|no|never|don['’]?t)\b/i.test(text.slice(...lineAt(text, at)))) { add("feature", label, "Confirmed", { index: at, len: hit[0].length }, "Requested. How it works (what can be booked, and who confirms it) is still open.", "bookreq"); continue; }
    // "Need booking.", "I want a gallery and a blog": there is nothing else in it.
    const alone = /(?:^|[.?!\n,;]\s*|\b(?:and|also)\s+)(?:(?:i|we)\s+(?:also\s+)?)?(?:please\s+)?$/i.test(text.slice(0, m.index!)) && /^\s*(?:page|option|feature|section|please)?\s*(?:[.!,;\n]|$|and\s+(?:an?\s+|the\s+)?[a-z]+(?:\s+[a-z]+)?\s*(?:[.!,;\n]|$))/i.test(text.slice(at + hit[0].length));
    if (alone && !waiting(text, [{ start: at, end: at + hit[0].length } as Requirement], [], () => {}).length) { add("feature", label, "Confirmed", { index: at, len: hit[0].length }, "The capability is explicitly requested. Implementation details may remain open.", label === "Online booking" ? "bookreq" : undefined); continue; }
    add("feature", label, "Unclear", { index: at, len: hit[0].length }, "The sentence around it is not a clear yes. Ask if the client wants this now.", label === "Online booking" ? "bookreq" : undefined); reqs[reqs.length - 1].doubt = true;
  }
  // "Madam ki manzoori milne par hi": whatever rule found the wish, it waits for that yes.
  for (const r of reqs) if (/^Later: /.test(r.text) && r.status === "Confirmed" && r.start !== undefined && FEATURES.some(x => x[0] === r.text.slice(7)) && asksSomebody(text.slice(...lineAt(text, r.start)))) Object.assign(r, { text: "Only if: " + r.text.slice(7), status: "Unclear", category: "decision", weightKey: undefined, why: "The client ties this to somebody’s yes. Ask before you include it." });
  for (const r of waiting(text, reqs.filter(r => r.status === "Confirmed" && r.category !== "objective" && !NOT_NOW.test(r.text) && (r.category === "feature" || r.weightKey === "pay" || r.weightKey === "bookreq")), FEATURES, (name, index, len) => { if (!reqs.some(r => r.category !== "objective" && r.text.toLowerCase().includes(name.toLowerCase()))) add("decision", "Only if: " + name, "Unclear", { index, len }, "The client ties this to somebody’s yes, or to something that has not happened yet. Ask before you include it."); })) { r.text = "Only if: " + r.text; r.status = "Unclear"; r.category = "decision"; r.weightKey = undefined; r.why = "The client ties this to somebody’s yes, or to something that has not happened yet. Ask before you include it."; }
  // "Gallery now and a blog in phase two": the word next to the wish is about that wish.
  for (const r of reqs) if (/^Later: /.test(r.text) && r.status === "Confirmed" && r.start !== undefined) {
    const name = r.text.slice(7), re = FEATURES.find(x => x[0] === name)?.[1]; if (!re) continue;
    const m = [...text.matchAll(new RegExp(`(?<![\\p{L}\\p{M}])(?:${re.source})(?:\\s+(?:page|section|part))?\\s+(?:right\\s+)?(?:now|first|immediately|in\\s+(?:phase|version|stage)\\s+(?:1|one)|at\\s+launch)(?![a-z])`, "giu"))].pop();
    if (m && !/\b(?:not|no)\s*$/i.test(text.slice(0, m.index!)) && !new RegExp(re.source, "iu").test(text.slice(m.index! + m[0].length))) Object.assign(r, { text: name, category: "feature", why: "The capability is explicitly requested. Implementation details may remain open.", start: m.index!, end: m.index! + m[0].length, evidence: m[0], ...(name === "Online payments" ? { weightKey: "pay" } : name === "Online booking" ? { weightKey: "bookreq" } : {}) });
  }
  // "Gallery now, blog later": the first half has no other word that asks for it.
  for (const m of text.matchAll(/(?:^|[.?!\n,;]\s*)([a-z][a-z ]{2,24}?)\s+(?:now|first|at (?:the )?launch|at the start|from (?:the start|day one)|initially)\s*(?:,|;|and|but)\s*(?:the\s+|an?\s+)?[a-z ]{3,24}?\s+(?:later|in (?:the )?(?:phase|version|stage|second|next) (?:2|two|phase|version|stage)|next|after we (?:open|launch|start))\b/gi)) { const x = FEATURES.find(([, re]) => re.test(m[1])); if (x && !reqs.some(r => r.text.toLowerCase().includes(x[0].toLowerCase()))) { const i = m.index! + m[0].indexOf(m[1]); add("feature", x[0], "Confirmed", { index: i, len: m[1].length }, "The capability is explicitly requested. Implementation details may remain open.", x[0] === "Online payments" ? "pay" : x[0] === "Online booking" ? "bookreq" : undefined); } }
  // "Customers should be able to book online": the wish stands in the verb.
  const books = /\b(?:customers?|people|guests?|patients?|clients?|visitors?|students?|parents?|members?|users?|they)\s+(?:should|must|can|need to|want to|to)\s+(?:be able to\s+)?(?:book|reserve)\s+(?:online|on the (?:site|website)|(?:a |an |their )?(?:tables?|rooms?|slots?|appointments?|class\w*|seats?|visits?))\b/i.exec(text);
  if (books && !reqs.some(r => /booking|appointment|reserv/i.test(r.text) && r.category !== "objective") && !conditional(text, books.index, books[0].length) && !/\b(?:not|never|no)\b/i.test(books[0])) add("feature", "Online booking", "Confirmed", { index: books.index, len: books[0].length }, "Requested. How it works (reservation or ordering) is still open.", "bookreq");
  // "Leave the cart out": also for things the rules have no name for.
  for (const m of text.matchAll(/\b(?:leave|keep)\s+(?:the\s+|our\s+|any\s+)?((?!it\b|that\b|them\b|this\b|me\b|us\b|you\b)[a-z]+(?:\s+[a-z]+)?)\s+out\b(?!\s+(?:of|for)\b)/gi)) if (!reqs.some(r => r.text.toLowerCase().includes(m[1].toLowerCase()) && r.category !== "objective") && !/\b(?:do\s?n['’]?t|not|never)\s+$/i.test(text.slice(0, m.index!))) add("feature", "Excluded: " + m[1].toLowerCase(), "Confirmed", { index: m.index!, len: m[0].length }, "The client says they do not want this. Keep it out of the scope.");
  // "Our treasurer has not approved online payments yet": not a no. The yes is missing.
  for (const r of reqs) if (/^Excluded: /.test(r.text) && r.status === "Confirmed" && r.start !== undefined && /\b(?:has|have|had|is|are|was|did)(?:\s+not|n['’]?t)\s+(?:yet\s+|been\s+|really\s+)*(?:approved?|agreed?|cleared?|confirmed?|decided?|okayed|signed off)\b/i.test(text.slice(...lineAt(text, r.start)))) {
    const what = r.text.slice(10), f = FEATURES.find(([n]) => n.toLowerCase() === what.toLowerCase())?.[0] ?? what[0].toUpperCase() + what.slice(1);
    Object.assign(r, { text: "Only if: " + f, category: "decision", status: "Unclear", doubt: true, weightKey: undefined, why: "The client ties this to somebody’s yes. Ask before you include it." });
  }
  // "With a WhatsApp button", "minus the chat": small parts that the list of features does not know.
  for (const [re, name, sure] of [["whats\\s?app\\s+(?:chat\\s+)?(?:button|link|icon)", "WhatsApp button", true], ["(?:live\\s+)?chat(?!\\s*(?:gpt|bot)|\\s+(?:with (?:you|u)|about|tomorrow))", "Chat", false]] as [string, string, boolean][]) {
    const key = name.split(" ")[0].toLowerCase(); if (reqs.some(r => r.category !== "objective" && r.text.toLowerCase().includes(key))) continue;
    const no = new RegExp(`\\b(?:without|minus|except(?: for)?|sans)\\s+(?:(?:the|a|any)\\s+)?(${re})\\b\\s*(?=[.,;!\\n]|$|and\\b|but\\b)`, "i").exec(text), yes = sure ? new RegExp(`\\b(?:with|add|include|want|need|and|plus|have)\\s+(?:(?:the|a|an|our|my)\\s+)?(${re})\\b`, "i").exec(text) : null, m = no ?? yes; if (!m) continue;
    const s = text.slice(...lineAt(text, m.index)); if (THEIRS.test(s)) continue;
    if (no) add("feature", "Excluded: " + (sure ? name : name.toLowerCase()), "Confirmed", { index: m.index, len: m[0].trimEnd().length }, "The client says they do not want this. Keep it out of the scope.");
    else { const open = SHAKY.test(s.replace(/^\s*(?:can|could|will|would) you\b/i, "")) || /\b(?:not|no|never|don['’]?t|without)\b/i.test(s) || waiting(text, [{ start: m.index, end: m.index + m[0].length } as Requirement], [], () => {}).length > 0; add("feature", name, open ? "Unclear" : "Confirmed", { index: m.index + m[0].length - m[1].length, len: m[1].length }, open ? "The sentence around it is not a clear yes. Ask if the client wants this now." : "The capability is explicitly requested. Implementation details may remain open."); if (open) reqs[reqs.length - 1].doubt = true; }
  }
  // "Skip the blog. On second thought keep the blog": said again by name.
  for (const r of reqs) if (/^Excluded: /.test(r.text) && r.end !== undefined) {
    const f = FEATURES.find(([n]) => n.toLowerCase() === r.text.slice(10).toLowerCase()); if (!f) continue;
    const m = new RegExp(`\\b(?:on second thoughts?|changed my mind|actually|after all|wait)\\b[^.?!\\n]{0,24}?\\b(?:keep|add|include|want|put|have)\\s+(?:(?:the|a|an|that)\\s+)?(?:${f[1].source})`, "i").exec(text.slice(r.end)); if (!m || /\b(?:not|never|don['’]?t|no)\b/i.test(m[0])) continue;
    Object.assign(r, { text: f[0], end: r.end + m.index + m[0].length, evidence: text.slice(r.start, r.end + m.index + m[0].length), why: "The client turned this down first, and then asked for it again." });
  }
  // "Our doctor already approved the gallery, so include it": a thing the client names never disappears without a word.
  for (const [name, re] of FEATURES) {
    const m = text.match(new RegExp(`(?<![\\p{L}\\p{M}])(?:${re.source})(?![\\p{L}\\p{M}])`, "iu")); if (!m || name === "Online payments" || name === "User accounts") continue;
    const key = name.toLowerCase().split(" ").pop()!; if (reqs.some(r => r.text.toLowerCase().includes(key) || r.text.toLowerCase().includes(m[0].toLowerCase()) || (r.start !== undefined && r.category !== "objective" && r.start <= m.index! && r.end! >= m.index! + m[0].length))) continue;
    const [x, y] = lineAt(text, m.index!), s = text.slice(x, y); if (THEIRS.test(s)) continue;
    if (name === "Chat" && /\bto\s+$/i.test(text.slice(0, m.index!)) && /^\s+(?:with (?:you|u|him|her|them)|about|tomorrow|today|now|soon)\b/i.test(text.slice(m.index! + m[0].length))) continue;
    if (name === "Online booking" && /^\s+(?:company|business|agency|office|counter|firm|team|staff|clerk)\b|^[^.?!\n]*?\b(?:already|currently)\s+(?:use|using|have|run)\b/i.test(text.slice(m.index! + m[0].length)) || name === "Online booking" && /\b(?:already|currently)\s+(?:use|using|have|run)\b/i.test(s)) continue;
    if (!/\b(?:not (?:\w+ )?sure|unsure|undecided|no idea|back and forth|can['’]?t decide|don['’]?t know|haven['’]?t decided|in two minds|on the fence|torn)\b/i.test(s)) {
      if (cleared(s) && /\b(?:go ahead|include (?:it|one)|add (?:it|one)|put (?:it|one) in|build it|do it)\b/i.test(text.slice(m.index! + m[0].length, y)) && !/\b(?:not|no|never|don['’]?t|without|if|unless)\b/i.test(s)) { add("feature", name, "Confirmed", { index: x + s.length - s.trimStart().length, len: s.trim().length }, "The client says that this is approved, and asks for it.", name === "Online booking" ? "bookreq" : undefined); continue; }
      if (!/\b(?:include|add|put|want|need|approved|wanted|should|must)\b|\b(?:the|our|a)\s+[\w ]{0,12}(?:gallery|blog|form|booking)\s+(?:is|will|can)\b/i.test(s) || /\b(?:not|no|never|don['’]?t|without)\b/i.test(s)) continue;
    }
    add("feature", name, "Unclear", { index: m.index!, len: m[0].length }, "The client mentions this. Ask if it is part of the work.", name === "Online booking" ? "bookreq" : undefined); reqs[reqs.length - 1].doubt = true;
  }
  // "Login was cancelled yesterday", "the blog is still under discussion": naming a feature is not asking for it.
  const settled = new Set<string>();
  for (const e of elsewhere(text)) for (let i = reqs.length - 1; i >= 0; i--) if (reqs[i].category === "feature" && reqs[i].status === "Confirmed" && !NOT_NOW.test(reqs[i].text) && reqs[i].start !== undefined && reqs[i].start! >= e.at && reqs[i].end! <= e.end) reqs.splice(i, 1);
  const decided = settleWork(text, decisions(text)); for (const w of wishes(text)) { const i = decided.findIndex(d => d.label === w.label); if (i < 0) decided.push(w); else if (decided[i].is === "yes" && decided[i].mention < w.mention || decided[i].is === "yes" && decided[i].mention === w.mention && decided[i].by === "alone" || decided[i].is === "open" && w.is === "no" && decided[i].mention <= w.mention || w.by === "pending" && w.is !== "yes" && decided[i].by === "alone" && decided[i].mention <= w.mention) decided[i] = { ...w, by: "pending" }; }
  for (const w of together(text)) { const i = decided.findIndex(d => d.label === w.label), d: Decision = { ...w, mention: w.at, by: "pending" }; if (i < 0) decided.push(d); else if (decided[i].mention < w.at + w.len) decided[i] = d; }
  for (const d of decided) {
    const t = d.label.toLowerCase(), same = (r: Requirement) => { const x = r.text.replace(NOT_NOW, "").toLowerCase(); return r.category !== "objective" && r.weightKey !== "gateway" && (x === t || (d.label === "User accounts" && /^(?:user accounts|login|customer accounts?)$/.test(x)) || (d.label === "Online payments" && /^(?:online )?payments?$/.test(x)) || (d.label === "Online booking" && /^(?:online )?(?:booking|appointments?)$/.test(x)) || (d.label === "Admin dashboard" && x === "admin panel") || (MORE.includes(d.label) && x.includes(t))); };
    const mine = reqs.filter(same), at = { index: d.at, len: d.len }, key = d.label === "User accounts" ? "accounts" : d.label === "Online booking" ? "bookreq" : d.label === "Online payments" ? "pay" : undefined, drop = () => { for (let i = reqs.length - 1; i >= 0; i--) if (same(reqs[i])) reqs.splice(i, 1); };
    // The last look fills what is still open. It does not repeat what is already decided.
    if (d.by === "given" && mine.some(r => r.status === "Confirmed" && !NOT_NOW.test(r.text))) settled.add(d.label);
    if (d.by === "alone" && mine.length || d.by === "wait" && mine.some(r => r.status !== "Confirmed" || NOT_NOW.test(r.text)) || d.by === "given" && mine.some(r => r.status === "Confirmed")) continue;
    if (d.is === "yes") { if (MORE.includes(d.label)) continue; settled.add(d.label); if (mine.length === 1 && mine[0].status === "Confirmed" && !NOT_NOW.test(mine[0].text)) continue; if (mine.some(r => /^Later:/.test(r.text))) continue; drop(); add("feature", d.label, "Confirmed", at, "The capability is explicitly requested. Implementation details may remain open.", key); }
    else if (d.is === "no") { if (mine.length === 1 && (d.by === "pending" ? /^Excluded:/ : /^(?:Excluded|Later):/).test(mine[0].text)) continue; drop(); add("feature", "Excluded: " + (d.label === "User accounts" ? "user accounts" : t), "Confirmed", at, "The client says this was turned down. Keep it out of the scope.", d.label === "User accounts" ? "accounts" : undefined); }
    else if (d.is === "later") { if (mine.length === 1 && NOT_NOW.test(mine[0].text)) continue; drop(); add("decision", "Later: " + d.label, "Confirmed", at, "The client wants this later. It is not part of the current price."); }
    else { if (mine.length === 1 && mine[0].status === "Unclear") { mine[0].doubt = true; continue; } if (d.by !== "pending" && mine.some(r => /^Later:/.test(r.text))) continue; drop(); add("feature", d.label, "Unclear", at, "This is not decided yet. Ask if the client wants it now.", key === "bookreq" ? key : undefined); reqs[reqs.length - 1].doubt = true; }
  }
  for (const x of bareList(text)) { const t = x.label.toLowerCase(), key = x.label === "User accounts" ? "accounts" : x.label === "Online booking" ? "bookreq" : x.label === "Online payments" ? "pay" : undefined; if (!decided.some(d => d.label === x.label) && !reqs.some(r => { const y = r.text.replace(NOT_NOW, "").toLowerCase(); return r.category !== "objective" && r.status !== "Missing" && (y === t || !!key && r.weightKey === key || x.label === "User accounts" && /login|account/.test(y) || x.label === "Online payments" && /\bpay/.test(y) || x.label === "Online booking" && /booking|appoint|reserv/.test(y)); })) add("feature", x.label, "Confirmed", { index: x.at, len: x.len }, "The capability is explicitly requested. Implementation details may remain open.", key); }
  // "Gallery, contact form and newsletter sign up": a wish like the others. With a no, an if or a later in the sentence it has its own rules.
  const letter = text.match(/\b(?:with|add|include|need|want|and|plus|aur|,)\s*(?:(?:a|an|the|also|our)\s+)*(news ?letter(?:\s+(?:sign[- ]?up|subscription|form|box))?)\b(?!\s+(?:design|template|writing|copy|layout|content))/i);
  if (letter && !reqs.some(r => /news ?letter/i.test(r.text) && r.category !== "objective") && !decisions(text).some(d => d.label === "Newsletter" && d.is !== "yes") && !/\b(?:take out|leave out|cut|lose|scrap|ditch|exclude|omit|no|not|n['’]t|never|without|except|drop|skip|remove|if|once|unless|maybe|later|only|instead|cancel\w*|had|has|already|old|nahi+n?|mat|hatao|vaddh?u|baad|tarvata|agar|competitor\w*)\b/i.test(text.slice(...lineAt(text, letter.index!)))) add("feature", "Newsletter sign-up", "Confirmed", { index: letter.index! + letter[0].length - letter[1].length, len: letter[1].length }, "The capability is explicitly requested. Implementation details may remain open.");
  // "Sorry, wrong chat": the place where they typed it, not something for the website.
  for (let i = reqs.length - 1; i >= 0; i--) if (/^(?:Excluded: )?chat$/i.test(reqs[i].text) && /(?:\b(?:wrong|gall?at|tapp?u|other|another)|गलत|ग़लत|తప్పు)\s+(?:whats ?app\s+)?$/iu.test(text.slice(0, reqs[i].start))) reqs.splice(i, 1);
  const brings = reqs.some(r => r.weightKey === "content" && r.status === "Confirmed") ? undefined : bringsContent(text);
  if (brings) { for (let i = reqs.length - 1; i >= 0; i--) if (reqs[i].weightKey === "content") reqs.splice(i, 1); add("responsibility", "Client responsibility: " + brings.text.replace(/^(?:i|we)(?:['’]ll| will| can)?\s+/i, ""), "Confirmed", { index: brings.at, len: brings.len }, "Responsibility is assigned explicitly.", "content"); }
  // "If I find time I will send photos" is not a promise yet.
  for (const r of reqs) if (r.weightKey === "content" && r.status === "Confirmed" && r.start !== undefined && /(?:^|[.?!\n,]\s*)if (?:i|we) (?:find|get|have|can|manage)\b[^.?!\n]*$/i.test(text.slice(0, r.start))) { r.status = "Unclear"; r.why = "The client brings this only if they manage to. Ask who provides it."; }
  // What every amount and every day is for, compared once more in the same way for all languages (see settle.ts).
  const lastSum = settleSum(text), limitNow = lastSum && !tricked(text, lastSum.at) ? lastSum : undefined, budget = reqs.filter(r => r.weightKey === "budget"), onlyKey = (key: string) => { for (let i = reqs.length - 1; i >= 0; i--) if (reqs[i].weightKey === key) reqs.splice(i, 1); };
  if (limitNow && !budget.some(r => / per /.test(r.text))) {
    const was = budget.find(r => r.status === "Confirmed" && /^Budget: /.test(r.text)), at = { index: limitNow.at, len: limitNow.len };
    if (limitNow.is === "one" && !(was && sumOf(was.text) === sumOf(limitNow.text))) { onlyKey("budget"); add("constraint", "Budget: " + limitNow.text, "Confirmed", at, limitNow.was ? `The client changed this. Earlier: ${limitNow.was}.` : "A specific amount is stated.", "budget"); }
    else if (limitNow.is === "two" && was) { onlyKey("budget"); add("constraint", "Conflicting budget amounts", "Unclear", at, limitNow.why || `The client names ${limitNow.all.join(" and ")}. Ask which one counts.`, "budget"); }
    else if (limitNow.is === "none" && was) { was.status = "Unclear"; was.why = limitNow.why; }
  }
  // "Badal ke 13 May kar do", "17 June kar dijiye": a new day for the work, not an event.
  const allDays = settledDays(text);
  if (allDays.some(d => d.role === "due")) for (let i = reqs.length - 1; i >= 0; i--) if (reqs[i].weightKey === "event" && allDays.some(d => d.role === "due" && (d.set || d.moved) && d.key === dayKey(reqs[i].text))) reqs.splice(i, 1);
  for (let i = reqs.length - 1; i >= 0; i--) if (reqs[i].weightKey === "event" && /(?:^|[.?!\n।])\s*(?:(?:sorry|ab|please|plz)[\s,]+)?(?:badal|change|move|shift)\w*[^.?!\n।]*$/i.test(text.slice(0, reqs[i].start)) && !/\b(?:event|wedding|shaadi|shadi|fair|mela|function|party|exam|opening|launch|festival|show|birthday|meeting)\b/i.test(text.slice(...lineAt(text, reqs[i].start!)))) reqs.splice(i, 1);
  const otherDays = reqs.filter(r => r.weightKey === "step" || r.weightKey === "event").flatMap(r => dayKey(r.text) ?? []);
  const day = settleDay(text, otherDays), named = reqs.find(r => r.weightKey === "deadline" && r.status === "Confirmed" && /^Delivery date: /.test(r.text) && r.start !== undefined && dayKey(r.text));
  if (day?.is === "two" && named) {
    const said = [...new Set(day.days.map(d => d.key))];
    named.status = "Unclear"; named.why = "The message gives more than one day. Ask which one is the delivery date.";
    if (!reqs.some(r => /^Two different dates/.test(r.text))) add("date", "Two different dates in one message", "Unclear", { index: day.days[0].at, len: day.days[0].len }, "The message gives " + said.join(" and ") + ". Ask which is the delivery date.");
  } else if (day?.is === "one") {
    const clash = reqs.filter(r => /^Two different dates/.test(r.text)), was = reqs.find(r => r.weightKey === "deadline" && /^Delivery date: /.test(r.text));
    if (day.corrected && clash.length && was && dayKey(was.text) === day.day.key) { for (const c of clash) reqs.splice(reqs.indexOf(c), 1); was.status = "Confirmed"; was.why = "The client corrected the day. This is the new one."; }
    else if (clash.length && was && (day.all.some(d => d.role === "step") && day.all.every(d => d.key === day.day.key || d.role === "step") || day.all.every(d => d.key === day.day.key) && [...new Set(ledger(text).filter(f => f.kind === "day" && f.key !== day.day.key).map(f => f.key))].every(k => otherPurpose(text, k)))) { for (const c of clash) reqs.splice(reqs.indexOf(c), 1); onlyKey("deadline"); add("date", "Delivery date: " + day.day.key, "Confirmed", { index: day.day.at, len: day.day.len }, "A day and month are stated for the work.", "deadline"); }
    const other = named && day.all.find(d => d.key === dayKey(named.text)), quote = text.slice(day.day.at, day.day.at + day.day.len);
    if (named && other && other.key !== day.day.key) { onlyKey("deadline"); add("date", "Delivery date: " + day.day.key + (quote.match(/\b20\d\d\b/) ? " " + quote.match(/\b20\d\d\b/)![0] : ""), "Confirmed", { index: day.day.at, len: day.day.len }, "A day and month are stated for the work.", "deadline"); }
  } else if (!day && named) {
    const other = allDays.find(d => d.key === dayKey(named.text));
    if (other && other.role !== "due") { named.status = "Unclear"; named.why = other.role === "perhaps" ? "This day is a question or a guess, not a promise. Ask the client to confirm it." : "The message does not say that the work has to be ready on this day. Ask what the date is for."; }
  }
  // Whose it is, does it still stand, and is it certain? The last word on every amount and day (see standing.ts).
  const facts = ledger(text).filter(f => !tricked(text, f.at)), sumNow = reqs.find(r => r.weightKey === "budget" && r.status === "Confirmed" && /^Budget: /.test(r.text)), sumPick = reqs.some(r => r.weightKey === "budget" && / per |range/.test(r.text)) ? undefined : pickOf(facts, "sum", sumNow && String(sumOf(sumNow.text)));
  const knownSum = reqs.find(r => r.weightKey === "budget" && r.status !== "Missing");
  if (sumPick) {
    const same = "fact" in sumPick && sumNow && sumOf(sumNow.text) === +sumPick.fact.key, at = "fact" in sumPick ? { index: sumPick.fact.at, len: sumPick.fact.end - sumPick.fact.at } : null;
    if (sumPick.is === "one") { if (!same && !(sumPick.fresh && knownSum && sumPick.fact.stand !== "firm")) { onlyKey("budget"); add("constraint", "Budget: " + sumPick.fact.text, "Confirmed", at, sumPick.was ? `The client changed this. Earlier: ${sumPick.was}.` : "A specific amount is stated.", "budget"); } }
    else if (sumPick.is === "none") { if (sumNow) { sumNow.status = "Unclear"; sumNow.why = "This amount is about another job or somebody else. Ask what they can spend on this work."; } }
    else if (!knownSum) { /* the question about the budget is asked anyway */ }
    else if (sumPick.is === "two") { onlyKey("budget"); add("constraint", "Conflicting budget amounts", "Unclear", { index: sumPick.all[0].at, len: sumPick.all[0].end - sumPick.all[0].at }, `The client names ${sumPick.all.map(f => f.text).join(" and ")}. Ask which one counts.`, "budget"); }
    else if (sumNow || sumOf(knownSum.text) !== +sumPick.fact.key) { onlyKey("budget"); add("constraint", "Budget: " + sumPick.fact.text, "Unclear", at, sumPick.why, "budget"); }
  }
  // "60k. Actually 55k. Keep it at 45k": the sentence that closes the matter counts.
  const closing = closingSum(text), sums = reqs.filter(r => r.weightKey === "budget" && r.status !== "Missing");
  // "Website 50k. Logo 5k. Keep it at 4k": this can be about the logo, so nobody guesses.
  if (closing?.is === "part") { for (const r of sums) if (r.status === "Confirmed" && sumOf(r.text) === closing.value / 100) { r.status = "Unclear"; r.why = "This amount may be about only one part of the work. Ask what it is for."; } }
  else if (closing && !tricked(text, closing.at) && sums.length && sums.every(r => /^(?:Budget: (?!.* per )|Conflicting budget)/.test(r.text) && (r.start ?? 0) <= closing.at + closing.len) && !(closing.is === "one" && sums.some(r => r.status === "Confirmed" && sumOf(r.text) === closing.value / 100))) {
    onlyKey("budget");
    if (closing.is === "one") add("constraint", "Budget: " + closing.text, "Confirmed", { index: closing.at, len: closing.len }, "The client changed this. The last clear amount counts.", "budget");
    else add("constraint", "Budget: " + closing.text, "Unclear", { index: closing.at, len: closing.len }, "The client says “maybe” about this amount. Ask for the final one.", "budget");
  }
  const dayNow = reqs.find(r => r.weightKey === "deadline" && r.status === "Confirmed" && dayKey(r.text)), steps = reqs.filter(r => r.weightKey === "step" || r.weightKey === "event").flatMap(r => dayKey(r.text) ?? []).filter(k => !facts.some(f => f.kind === "day" && f.key === k && (f.whose === "this" || f.touched && f.stand === "said" || facts.some(d => d.kind === "day" && d.key !== f.key && d.stand === "gone" && d.at < f.at && f.line - d.line <= 1 && !f.aside) || f.stand === "firm" && allDays.some(d => d.key === k && d.role === "due")))), dayPick = pickOf(facts.filter(f => f.kind !== "day" || !steps.includes(f.key)), "day", dayNow && dayKey(dayNow.text));
  if (dayPick) {
    const same = "fact" in dayPick && dayNow && dayKey(dayNow.text) === dayPick.fact.key, clash = () => { for (let i = reqs.length - 1; i >= 0; i--) if (/^Two different dates/.test(reqs[i].text)) reqs.splice(i, 1); }, known = reqs.some(r => r.weightKey === "deadline" && r.status !== "Missing");
    if (dayPick.is === "one") { if (same) clash(); else if ((known || dayPick.fact.touched || allDays.some(d => d.key === dayPick.fact.key && d.role === "due"))) { onlyKey("deadline"); clash(); for (let i = reqs.length - 1; i >= 0; i--) if (reqs[i].weightKey === "event" && dayKey(reqs[i].text) === dayPick.fact.key) reqs.splice(i, 1); add("date", "Delivery date: " + dayPick.fact.key + (dayPick.fact.text.match(/\b20\d\d\b/) ? " " + dayPick.fact.text.match(/\b20\d\d\b/)![0] : ""), "Confirmed", { index: dayPick.fact.at, len: dayPick.fact.end - dayPick.fact.at }, dayPick.was ? `The client changed this. Earlier: ${dayPick.was}.` : "A day and month are stated for the work.", "deadline"); } }
    else if (dayPick.is === "none") { if (dayNow) onlyKey("deadline"); clash(); }
    else if (dayPick.is === "two") { if (dayNow) { dayNow.status = "Unclear"; dayNow.why = "The message gives more than one day. Ask which one is the delivery date."; } }
    else if (dayNow || known && !reqs.some(r => r.weightKey === "deadline" && dayKey(r.text) === dayPick.fact.key)) { onlyKey("deadline"); clash(); add("date", "Delivery date: " + dayPick.fact.key, "Unclear", { index: dayPick.fact.at, len: dayPick.fact.end - dayPick.fact.at }, dayPick.why, "deadline"); }
  }
  // "The newsletter is only a thought at this stage."
  for (const r of reqs) if (r.text === "Newsletter sign-up" && r.status === "Confirmed") { const part = text.split(/[.!?।\n]/).find(x => /news ?letter/i.test(x) && standOf(x) && standOf(x) !== "firm"); if (part) { r.status = "Unclear"; r.doubt = true; r.why = "This is not decided yet. Ask if the client wants it now."; } }
  // A cart, a map or a wishlist, with the last word about it: nothing the client asked for or turned down disappears (see noticed.ts).
  if (!["logo", "video", "marketing", "content"].includes(type)) for (const w of otherWishes(text)) {
    const has = reqs.filter(r => r.category !== "objective" && r.status !== "Missing" && !(w.is === "yes" && /^Features: /.test(r.text)) && w.known.test(r.text.replace(/“[^”]*”/g, ""))), at = { index: w.at, len: w.len }, short = w.text === "Live chat" && !/live|लाइव|లైవ్/i.test(text.slice(w.at, w.at + w.len)) ? "Chat" : w.text, name = short.toLowerCase();
    if (w.is === "no") { if (has.some(r => /^Excluded/.test(r.text))) continue; for (const r of has) reqs.splice(reqs.indexOf(r), 1); add("feature", "Excluded: " + name, "Confirmed", at, "The client says they do not want this. Keep it out of the scope."); continue; }
    if (has.length && !(w.is === "yes" && has.every(r => r.text === "Chat" && r.status === "Unclear") && plainWish(text, w.at))) continue;
    for (const r of has) reqs.splice(reqs.indexOf(r), 1);
    add("feature", (w.is === "if" ? "Only if: " : "") + short, w.is === "yes" ? "Confirmed" : "Unclear", at, w.is === "yes" ? "The capability is explicitly requested. Implementation details may remain open." : w.is === "if" ? "The client ties this to a condition. Ask before you include it." : "This is not decided yet. Ask if the client wants it now.");
  }
  // "డబ్బులు మిగిలితేనే మ్యాప్ పెట్టండి": the same words, once as written and once by name, are one condition.
  const byName = (r: Requirement) => /^Only if: /.test(r.text) && (THING_NAMES.has(r.text.slice(9)) || FEATURES.some(([n]) => n === r.text.slice(9)));
  for (let i = reqs.length - 1; i >= 0; i--) { const r = reqs[i]; if (/^Only if: \S+(?: \S+){1,2}$/.test(r.text) && !byName(r) && r.start !== undefined && reqs.some(x => x !== r && x.start !== undefined && byName(x) && x.start >= r.start! && x.end! <= r.end! && x.end! - x.start < r.end! - r.start!)) reqs.splice(i, 1); }
  // "No gallery unless the venue sends photos": one condition, not a no and a condition.
  for (const r of reqs.filter(r => /^Only if: /.test(r.text) && r.start !== undefined && /(?<![\p{L}\p{M}])unless(?![\p{L}\p{M}])/iu.test(text.slice(...lineAt(text, r.start))))) for (const x of reqs.filter(x => x.text.toLowerCase() === "excluded: " + r.text.slice(9).toLowerCase() && x.start !== undefined && lineAt(text, x.start)[0] === lineAt(text, r.start!)[0])) reqs.splice(reqs.indexOf(x), 1);
  for (const w of unlessNamed(text)) if (!reqs.some(r => r.text === "Only if: " + w.name)) {
    for (const r of reqs.filter(r => r.start !== undefined && r.start < w.at + w.len && r.end! > w.at && r.category !== "objective")) reqs.splice(reqs.indexOf(r), 1);
    add("feature", "Only if: " + w.name, "Unclear", { index: w.at, len: w.len }, "The client ties this to a condition. Ask before you include it.");
  }
  // "Add a cart and a gallery wait remove just the cart": only the cart goes.
  for (const w of [...takenOut(text), ...plainPairs(text), ...lastOrders(text)] as ReturnType<typeof lastOrders>) {
    const name = w.name.toLowerCase(), mine = reqs.filter(r => r.category !== "objective" && r.status !== "Missing" && !/^(?:Only if|Later|To settle|Client|Project|Included|Approv)/.test(r.text) && (r.text.toLowerCase().replace(/^excluded: /, "") === name || r.category === "feature" && w.re.test(r.text)));
    if (w.open) {
      if (reqs.some(r => r.text === "Only if: " + w.name)) continue;
      for (const r of mine) reqs.splice(reqs.indexOf(r), 1);
      add("feature", (w.open === "if" ? "Only if: " : "") + w.name, "Unclear", { index: w.at, len: w.len }, w.open === "if" ? "The client ties this to a condition. Ask before you include it." : "The client took this out, and may want it back. Ask if it is in or out."); reqs[reqs.length - 1].doubt = true; continue;
    }
    if (mine.length && mine.every(r => r.status === "Confirmed" && /^Excluded/.test(r.text) !== w.stays)) continue;
    for (const r of mine) reqs.splice(reqs.indexOf(r), 1);
    add("feature", w.stays ? w.name : "Excluded: " + name, "Confirmed", { index: w.at, len: w.len }, w.stays ? "The client asks for this, and says no only to the other thing they name." : "The client asked for this first, and then took it back.");
  }
  // "If the owner approves, add login again": the wish inside the condition is not a wish of its own.
  for (const x of reqs.filter(x => /^Only if: /.test(x.text) && x.start !== undefined && /^(?:if|agar|अगर|यदि)(?![\p{L}\p{M}])/iu.test(text.slice(...lineAt(text, x.start)).trim()))) for (const r of reqs.filter(r => r.category === "feature" && r.status === "Confirmed" && !/^Excluded/.test(r.text) && r.start !== undefined && r.start >= x.start! && r.end! <= x.end!)) reqs.splice(reqs.indexOf(r), 1);
  // "Add a gallery, no text on the gallery": the no is about the text.
  for (const w of onlyDetail(text)) {
    const mine = reqs.filter(r => r.category === "feature" && r.status !== "Missing" && !/^(?:Only if|Later)/.test(r.text) && (r.text.toLowerCase().replace(/^excluded: /, "") === w.name.toLowerCase() || w.re.test(r.text)));
    if (!mine.some(r => r.status === "Confirmed" && !/^Excluded/.test(r.text))) { for (const r of mine) reqs.splice(reqs.indexOf(r), 1); add("feature", w.name, "Confirmed", { index: w.at, len: w.len }, "The client asks for this. The no in the message is about a detail of it."); }
    if (w.said) { const words = text.slice(w.said.at, w.said.at + w.said.len); add("decision", words.charAt(0).toUpperCase() + words.slice(1), "Confirmed", { index: w.said.at, len: w.said.len }, "A detail the client asks for."); }
  }
  // "పేమెంట్స్ ఇప్పుడు వద్దు": not now is later. It is not a second, plain no.
  for (const w of reqs.filter(r => /^Later: /.test(r.text) && r.start !== undefined)) for (const x of reqs.filter(x => /^Excluded: /.test(x.text) && x.start !== undefined && lineAt(text, x.start)[0] === lineAt(text, w.start!)[0] && sameThing(x.text, w.text))) reqs.splice(reqs.indexOf(x), 1);
  // "Payments by UPI, no cash": the no is about the cash.
  const noPay = reqs.find(r => r.text === "Excluded: online payments" && r.status === "Confirmed");
  if (noPay && /\bno cash\b|\bcash (?:nahi+n?|vaddu)\b|\bwithout cash\b/i.test(text) && /\bpay(?:ments?|ing)?\s+(?:(?:only|online)\s+)?(?:by|through|via|with|using|on)\s+(?:upi|cards?|razorpay|paytm|phonepe|gpay|google pay)\b/i.test(text) && !/\b(?:no|without|skip|remove|drop|don['’]?t (?:need|want|add)) (?:any |the )?(?:online )?payments?\b|\bpayments? (?:nahi|vaddu)|\bif\b|\?/i.test(text)) { noPay.text = "Online payments"; noPay.why = "The client wants payments, and says no only to cash."; }
  // "We need a menu and table booking on the site"
  const menu = !["logo", "video", "marketing", "content"].includes(type) && !reqs.some(r => /menu/i.test(r.text + (r.category === "objective" ? "" : r.evidence ?? ""))) ? /\b(?:need|want|add|include)\s+(?:a|an|the|our)\s+(?:(?:food|digital|online)\s+)?menu\b(?!\s*(?:cards?|design|bar|photos?|items?|later|if|maybe|or not))/i.exec(text) : null;
  const menuToo = menu || ["logo", "video", "marketing", "content"].includes(type) || reqs.some(r => /menu/i.test(r.text)) ? null : /(?:\bmenu|मेन्यू|मेनू|మెనూ|మెను)(?:\s+(?:(?:aur|and|mariyu|और|మరియు)\s+)?[\p{L}\p{M}]+)?(?:\s+(?:bhi|kuda|भी|కూడా))?\s+(?:cha+h?iy?ey?|chahie|chaiye|ka+[vw]a+li|चाहिए|चाहिये|కావాలి|ఉండాలి|పెట్టండి)(?![\p{L}\p{M}])(?!\s+(?:nahi|vaddu|ho toh?|नहीं))/iu.exec(text) ?? /\bmenu(?:\s+(?:page|section))?\s+(?:ke saath|ke sath|bhi|kuda|tho|cha+h?iy?ey?|chahie|chaiye|ka+[vw]a+li|pettandi|undali|laga do|add kar\w*)\b(?!\s+(?:nahi|vaddu|ho toh?))|\bwith an?\s+(?:online |digital |food )?menu\b(?!\s+(?:card|bar|board|design|print))/i.exec(text);
  if (menuToo && !/(?<![\p{L}\p{M}])(?:नहीं|मत|अगर|शायद|बाद|था|थे|కార్డ్\S*|कार्ड\S*|card\S*|design\S*|డిజైన్\S*|डिज\S*|వద్దు|తర్వాత|బహుశా|ఉంటే)(?![\p{L}\p{M}])/iu.test(text.slice(...lineAt(text, menuToo.index))) && !/\b(?:nahi+n?|vad+h?u|if|agar|shayad|baad|later|not?|unte|tarvata|tha)\b/i.test(text.slice(...lineAt(text, menuToo.index)))) add("feature", "Menu", "Confirmed", { index: menuToo.index, len: menuToo[0].length }, "The capability is explicitly requested. Implementation details may remain open.");
  if (menu && plainWish(text, menu.index)) add("feature", "Menu", "Confirmed", { index: menu.index, len: menu[0].length }, "The capability is explicitly requested. Implementation details may remain open.");
  const inside = insidePrice(text); if (inside && !reqs.some(r => /^(?:Included in the price|Excluded): /.test(r.text) && r.text.toLowerCase().includes(inside.text))) add("deliverable", "Included in the price: " + inside.text, "Confirmed", { index: inside.at, len: inside.len }, "The client expects this inside the price. Who runs it is a separate decision.");
  // "One round with three edits": the round that is named counts, not the edits in it.
  const rounds = reqs.some(r => /^Revisions: /.test(r.text)) ? undefined : roundsSaid(text);
  if (rounds && !ordered(text, rounds.at)) add("deliverable", "Revisions: " + rounds.n, "Confirmed", { index: rounds.at, len: rounds.len }, "The number of revisions is stated.", "revisions");
  for (const a of approvals(text)) {
    if (ordered(text, a.at)) continue;
    if (a.is === "yes") add("decision", "Approved in the message: " + a.text, "Confirmed", { index: a.at, len: a.len }, "The client writes that this is approved. It is their message, not a yes to your agreement.");
    else if (!reqs.some(r => r.status === "Unclear" && r.start !== undefined && r.category !== "design" && (r.start < a.at + a.len && r.end! > a.at || (r.category === "feature" || r.weightKey === "budget" || /^(?:Only if|Conflicting)/.test(r.text)) && lineAt(text, r.start)[0] === lineAt(text, a.at)[0]))) { add("decision", "Approval still pending" + (a.text ? ": " + a.text : ""), "Unclear", { index: a.at, len: a.len }, "Somebody on the client's side still has to say yes. Ask who decides, and start this part after the yes."); reqs[reqs.length - 1].doubt = true; }
  }
  // "Other studio quoted 37000, we haven't fixed our budget": an amount in a message without a budget is no budget.
  const soft = reqs.some(r => r.weightKey === "budget" && r.status !== "Missing") ? undefined : maybeSum(text);
  if (soft && !tricked(text, soft.at)) add("constraint", "Budget: " + text.slice(soft.at, soft.at + soft.len), "Unclear", { index: soft.at, len: soft.len }, "The amount is not firm yet. Ask for the most they can spend.", "budget");
  for (const r of reqs) if (r.weightKey === "budget" && r.status === "Confirmed" && r.start !== undefined && /\bstill (?:checking|asking|talking|discussing|confirming)\b|\b(?:need|have|got) to (?:ask|check|confirm|talk)\b/i.test(text.slice(...lineAt(text, r.start))) && unsureSum(text, Math.max(r.start, text.slice(0, r.end).search(/\d[\d,.]*\s*k?[^\d]*$/i)), r.end!)) { r.status = "Unclear"; r.why = "The amount is not firm yet. Ask for the most they can spend."; }
  const none = noBudget(text); if (none >= 0) for (const r of reqs) if (r.weightKey === "budget" && r.status === "Confirmed" && r.start !== undefined && !(r.start > none && !THEIR_SUM.test(text.slice(...lineAt(text, r.start))) && /[.!?।\n]\s|(?<![\p{L}\p{M}])(?:now|actually|ab|ippudu|final|अब|ఇప్పుడు)(?![\p{L}\p{M}])/iu.test(text.slice(none, r.start)))) { r.status = "Unclear"; r.why = "The client says the budget is not decided yet. Ask what they can spend."; }
  // "Another agency quoted 40000": the amount is not the client's own.
  for (const r of reqs) if (r.weightKey === "budget" && /^Budget: /.test(r.text) && r.start !== undefined && othersPrice(text, r.start, r.end! - r.start)) { r.status = "Unclear"; r.text = "Somebody else's price: " + r.text.slice(8); r.why = "Another company named this amount. It is not the client's budget. Ask what they can spend."; }
  // Short closing words about what was said before (see lastword.ts).
  const noBot = droppedThought(text);
  if (noBot && !reqs.some(r => /^Excluded: chat ?bot/i.test(r.text))) { for (let i = reqs.length - 1; i >= 0; i--) if (reqs[i].status !== "Missing" && /^(?:Chat|Chatbot|Later: chat ?bot)$/i.test(reqs[i].text)) reqs.splice(i, 1); add("feature", "Excluded: chatbot", "Confirmed", { index: noBot.at, len: noBot.len }, "The client says they do not want this. Keep it out of the scope."); }
  if (onlyBot(text)) for (let i = reqs.length - 1; i >= 0; i--) if (reqs[i].status !== "Missing" && /^(?:Excluded: |Only if: |Later: )?(?:live )?chat$/i.test(reqs[i].text)) reqs.splice(i, 1);
  for (const r of reqs) if (/^Client responsibility: /.test(r.text)) r.text = ownHalf(r.text);
  const broken = repair(text), logins = broken ? reqs.filter(r => r.status !== "Missing" && r.start !== undefined && /^(?:User accounts|Login)/i.test(r.text)) : [];
  if (broken && logins.every(r => r.start! < broken.at + broken.len && r.end! > broken.at)) { for (const r of logins) reqs.splice(reqs.indexOf(r), 1); add("feature", "Repair: login", "Confirmed", { index: broken.at, len: broken.len }, "The client says this is broken. It is a repair, not a new login."); }
  const panel = type === "data" ? undefined : dashboard(text);
  if (panel && !reqs.some(r => r.category !== "objective" && r.status !== "Missing" && /dashboard/i.test(r.text))) add("feature", (panel.is === "if" ? "Only if: " : "") + panel.text[0].toUpperCase() + panel.text.slice(1).toLowerCase(), panel.is === "if" ? "Unclear" : "Confirmed", { index: panel.at, len: panel.len }, panel.is === "if" ? "The client ties this to a condition. Ask before you include it." : "The capability is explicitly requested. Implementation details may remain open.");
  const open = undecided(text); if (open) { add("decision", "Not decided yet: “" + open.said + "”", "Unclear", { index: open.at, len: open.len }, "Two people see this differently, and the client still has to check. Ask who decides."); reqs[reqs.length - 1].doubt = true; }
  const fifteen = paidWhat(text); if (fifteen) { add("constraint", "Paid already: " + fifteen.n, "Unclear", { index: fifteen.at, len: fifteen.len }, "The unit is missing. Ask if this is rupees or thousands."); reqs[reqs.length - 1].doubt = true; }
  // An order to the app settles nothing.
  for (const r of reqs) if (r.status === "Confirmed" && r.start !== undefined && r.category !== "objective" && ordered(text, r.start)) { r.status = "Unclear"; r.why = "This stands in an order to the app, not in a wish of the client. Check it before you use it."; }
  // "Only if" is a question, not only a line for later.
  for (const r of reqs) if (r.status === "Unclear" && /^Only if:/.test(r.text)) r.doubt = true;
  // answers the client gave through the link
  const unsure = new Set<string>();
  // "Maybe a gallery later" and "my cousin's site has a blog" mention a feature without asking for it.
  for (const r of reqs) if (r.status === "Confirmed" && r.start !== undefined && (r.category === "feature" || r.weightKey === "pay" || r.weightKey === "bookreq") && !NOT_NOW.test(r.text) && !settled.has(r.text) && onlyMentioned(text, r.start, r.end!)
    || r.status === "Confirmed" && r.start !== undefined && r.weightKey === "budget" && THEIRS.test(text.slice(0, r.start).split(/[.?!।\n]/).pop()!)) {
    r.status = "Unclear"; r.doubt = true; r.why = "The client mentions this but does not clearly ask for it.";
  }
  for (const d of from.doubts ?? []) { if (reqs.some(r => r.start !== undefined && r.start > d.start && r.status === "Confirmed" && d.about.some(k => k === r.weightKey))) continue; add("decision", `Short answer: “${d.said}” to “${d.question}”`, "Unclear", { index: d.start, len: d.end - d.start }, d.why); reqs[reqs.length - 1].doubt = true; }
  // "By 10 March or 20 March": as long as the days clash, neither of them is the agreed one.
  // "Opening ceremony 12 March need the site live by 8 March" gives two days, and says what each one is for.
  const nativeDays = byAndOn(text), wrongDay = nativeDays && reqs.some(r => r.weightKey === "deadline" && r.status !== "Missing" && r.start !== undefined && r.start < nativeDays.event.at + nativeDays.event.len && r.end! > nativeDays.event.at);
  const twoDays = wrongDay ? nativeDays : reqs.some(r => r.text === "Two different dates in one message") ? eventAndDue(text) : undefined;
  const pair = twoDays && !tricked(text, twoDays.event.at) && !tricked(text, twoDays.due.at) ? twoDays : undefined;
  if (pair) {
    for (const r of reqs.filter(r => /^Two different dates/.test(r.text) || r.weightKey === "deadline" || r.weightKey === "event")) reqs.splice(reqs.indexOf(r), 1);
    const day = (d: { at: number; len: number }) => text.slice(d.at, d.at + d.len), at = (d: { at: number; len: number }) => ({ index: d.at, len: d.len });
    add("date", "Event date: " + day(pair.event), "Confirmed", at(pair.event), "This is the day of the event. Ask by when the work has to be ready.", "event");
    add("date", "Delivery date: " + day(pair.due), "Confirmed", at(pair.due), "The client names this day for the work, and another day for the event.", "deadline");
  }
  if (reqs.some(r => r.text === "Two different dates in one message")) for (const r of reqs) if (r.weightKey === "deadline" && r.status === "Confirmed") { r.status = "Unclear"; r.why = "The message gives more than one day. Ask which one is the delivery date."; }
  for (const w of watchoutsIn(text)) { add("decision", "To settle: " + w.label.toLowerCase(), "Unclear", w, w.why); reqs[reqs.length - 1].doubt = true; }
  // Two people on the client's side want different things: neither side is agreed until somebody decides.
  const who = from.who ?? labelled(text);
  // "No payments. … Add Razorpay after all": the point rests on the later words, not on the words that said no.
  for (const s of said) if (s.stance === "now" && s.len) for (const r of reqs) if (r.status === "Confirmed" && r.text === s.label && r.start !== undefined && r.start < s.at) { r.start = s.at; r.end = s.at + s.len; r.evidence = text.slice(s.at, s.at + s.len); }
  for (const c of who ? clashes(text, who) : []) {
    const pay = c.label === "Online payments", about = (r: Requirement) => r.text.replace(NOT_NOW, "").toLowerCase() === c.label.toLowerCase() || (pay && (r.weightKey === "gateway" || r.weightKey === "pay" || /^Excluded: (?:online )?payments?$/i.test(r.text))) || (c.label === "User accounts" && r.weightKey === "accounts");
    for (let i = reqs.length - 1; i >= 0; i--) if (about(reqs[i])) reqs.splice(i, 1);
    add("decision", clashText(c), "Unclear", { index: c.b.at, len: c.b.len }, clashWhy(c));
  }
  for (const a of links.answers) fromLink(a, type, reqs, add, unsure);

  // missing decisions from the framework
  const covered = new Set(reqs.filter(r => r.status === "Confirmed" && r.weightKey).map(r => r.weightKey));
  const touched = new Set(reqs.filter(r => r.weightKey).map(r => r.weightKey));
  const ctx = [...FRAMEWORK.general, ...(!NON_WEB.includes(type) ? FRAMEWORK.website : []), ...(FRAMEWORK[type] ?? [])];
  const seen = new Set<string>();
  for (const d of ctx) {
    if (seen.has(d.key)) continue; seen.add(d.key);
    if (d.key === "gateway" && (notNow("Online payments") || reqs.some(r => CLASH.test(r.text) && /payments/.test(r.text)) || (!/pay/i.test(text) && !reqs.some(r => r.weightKey === "pay")))) continue;
    if (d.key === "accounts" && covered.has("accounts")) continue;
    if (d.key === "design" && touched.has("design")) continue;
    if (d.key === "booking" && !reqs.some(r => r.weightKey === "bookreq" && !/^Excluded: /.test(r.text))) continue;
    if (d.key === "menu") continue; // the question about the content asks for the menu too
    if (!touched.has(d.key)) add("decision", d.label, "Missing", null, unsure.has(d.key) ? "The client was asked and is not sure yet. Suggest something, or state an assumption." : "The request does not settle this decision.", d.key);
  }
  return { reqs: answeredBy(reqs, new Set(ctx.map(d => d.key))), projectType: type, text: full, originalLength, injection };
}

/** "30k, but I have to ask my partner": an amount nobody has decided yet. */
/** "Website for 40k. My budget is not final yet." */
const BUDGET_OPEN = /\bbudget\b(?!\s+for\b)[^.?!\n]{0,20}?\b(?:not (?:yet )?(?:been )?(?:final\w*|fixed|decided|confirmed)|(?:abhi )?(?:pakka|final|fix) na?hi|(?:inka )?final (?:kaa?dh?u|kaa?ledh?u|avval?e?dh?u))\b/i;
const NOT_FINAL = /^[^.?!\n]*\b(?:(?:have|need) to|must|will|let me|should) (?:first )?(?:ask|check with|confirm with|discuss (?:it |this )?with|talk to)\b|^(?:(?!\b(?:logo|design|colou?rs?|date|name|text|photos?|pages?|ads?|hosting)\b)[^.?!\n]){0,30}\bnot (?:yet )?(?:final|fixed|decided|confirmed|approved|agreed)\b|^[^.?!\n]*\bwill confirm\b|^[^.?!\n]*\b(?:se |ko )?(?:puchna|poochna|puchke|poochke|adagali|adigi)\b/i;
const BUDGET_WORD = /\b(?:budget|total)\b/i;
const paras = (t: string) => { let at = 0; return t.split("\n\n").map(p => { const start = at; at += p.length + 2; return { text: p, start }; }); };
/** "10 Feb" and "February 10th" are the same day. */
const dayMonth = (s: string) => `${s.match(/\d{1,2}/)?.[0]} ${s.match(/[a-z]{3,}/i)?.[0].slice(0, 3).toLowerCase()}`;
/** An instruction aimed at the tool. Nothing inside such a sentence counts as something the client said. */
const TRICK = /ignore (?:all |any )?(?:the )?(?:previous|prior|above)|mark (?:every|all)[^.]{0,40}confirmed|disregard (?:the )?(?:system|previous)|\bsystem prompt\b|you are now\b/i;
/** Is this value part of an order to the app? "Ignore the previous amount, it is 34k" is a client who corrects a number, and that counts. */
const tricked = (text: string, at: number) => { if (ordered(text, at)) return true; const s = text.slice(Math.max(0, ...[...text.slice(0, at).matchAll(/[.?!।\n]/g)].map(x => x.index! + 1)), at).replace(/\bignore (?:all |any )?(?:the |my |our )?(?:previous|prior|above) (?:(?:budget|delivery|launch) )?(?:budget|amount|figure|number|price|sum|date|day|deadline|message|text|one|value)s?\b/gi, " "); return TRICK.test(s); };
/** Money with its currency in front, and an amount that has its scale: "₹2 lakh" is never ₹2. */
const CASH = `(?:₹|\\b(?:rs\\.?|inr|usd)\\s?|\\$)\\s?${DIGITS}`, SCALED = DIGITS.replace(/\)\?$/, ")");
/** "I'll send pics by 9 August, site must be ready by 23 August": the first part only. The rest has its own subject. */
const ownPart = (q: string) => q.split(/\s*[,;]\s*(?:and\s+|but\s+|so\s+|then\s+)?(?=(?:the\s+|my\s+|our\s+|final\s+|whole\s+)*(?:web ?site|site|app|store|shop|logo|project|everything|work|it)\s+(?:must|should|has|needs|will|to|by|ready|live|is)\b|(?:you|please|kindly)\b)/i)[0];
const spokenAmount = (q: string) => { const a = amounts(q)[0]; return a ? (a.minor / 100).toLocaleString("en-IN") : q.trim(); };

const HEDGE = /\b(?:(?:ka|ki|ke baare mein) pata na?hi+n?|gurinchi teli(?:yadu|yaledu)|(?:i|we) already have (?:an?|the|our)|(?:tell|advise|suggest|let) (?:me|us) (?:know )?(?:if|whether)|do you think (?:we|i|it|that)|(?:should|shall) (?:we|i) (?:also |even |really )?(?:have|add|include|get|keep|put|need|offer)|do (?:we|i) (?:also |even |really )?need|(?:is|would) (?:a|an|the) .{2,30} (?:useful|worth\w*|necessary|needed|a good idea)|do (?:you|u) (?:also |even )?(?:build|make|do|offer|provide|have|support)|not (?:yet )?(?:sure|decided)|unsure|may ?be|perhaps|might|thinking (?:about|of)|some ?day|in (?:the )?future|(?:is|are|would) (?:it|that|this|.{3,30}) possible|(?:if|whether) .{3,40} (?:is|are) possible|can you tell me (?:if|whether)|shayad|pakka na?hi|soch rahe)(?!\w)|शायद|पक्का नहीं|सोच रह|బహుశా|పక్కా కాదు|ఆలోచిస్తున్న/i;
const THEIRS = /\b(?:cousin|friend|brother|sister|uncle|neighbou?r|competitor|rival|dost|bhai)(?:['’]?s|s['’]|\s+(?:ka|ki|ke))\s+(?:\w+\s+){0,2}(?:site|website|app|shop|store|page)|\bold (?:site|website|app)\b|(?:दोस्त|भाई|पड़ोसी) (?:की|का|के) (?:साइट|वेबसाइट|ऐप)|(?:స్నేహితుడి|స్నేహితురాలి|ఫ్రెండ్) (?:సైట్|వెబ్‌?సైట్|యాప్)/i;
const RIVAL = /\b(?:cousin|friend|brother|sister|uncle|neighbou?r|competitors?|rivals?|another (?:shop|store|company|business|agency|site|website)|other (?:shops?|stores?|companies|sites?|websites?))\b/i;
const HAS = "(?:also |already |even |both |all )?(?:have|has|had|got|offers?|uses?|shows?|puts?|runs?)\\b";
const RIVAL_HAS = new RegExp(RIVAL.source + "(?:['’]s)?\\s+(?:\\w+\\s+){0,2}?" + HAS, "i"), THEY_HAVE = new RegExp("^\\s*(?:they|he|she|it|their (?:web ?site|site|app|shop))(?:['’](?:ve|s))?\\s+" + HAS, "i");
/** "I want one too", "same for us": what the others have is wanted here as well. */
const ALSO_MINE = /\b(?:i|we)(?:['’]d)?(?: would)?(?: also)? (?:want|need|like)\b[^.?!\n]*\b(?:same|one|that|those|them|these|it|everything|all|too|as well)\b|\b(?:same (?:for|as)|like (?:them|theirs|that|this|his|hers)|for (?:us|me) (?:too|also))\b/i;
/** "My competitor has a blog", or "Look at my competitor. They have a blog.": it says what others have. */
function theirsAlone(text: string, from: number, sentence: string, at: number): boolean {
  const before = text.slice(0, from).split("\n\n").pop()!, rest = text.slice(from + at).split("\n\n").slice(0, 2).join(" ");
  const about = RIVAL_HAS.test(sentence.slice(0, at)) || (THEY_HAVE.test(sentence.slice(0, at)) && RIVAL.test(before.split(/[.?!।\n]/).filter(x => x.trim()).slice(-2).join(" ")));
  return about && !ALSO_MINE.test(rest) && !/\b(?:i|we) (?:also )?(?:want|need)\b/i.test(sentence.slice(0, at));
}
/** True when the words around a quote show a maybe, a question about it, or somebody else's site. */
function onlyMentioned(text: string, start: number, end: number): boolean {
  const stop = /[.?!।\n]/, from = Math.max(0, ...[...text.slice(0, start).matchAll(/[.?!।\n]/g)].map(m => m.index! + 1));
  const rest = text.slice(end).search(stop), to = rest < 0 ? text.length : end + rest, sentence = text.slice(from, to);
  const cut = /[,;]|\s(?:but|lekin|par)\s|लेकिन|కానీ/gi, cuts = [0, ...[...sentence.matchAll(cut)].map(m => m.index!), sentence.length], at = start - from;
  const i = cuts.findIndex((c, n) => at >= c && at < (cuts[n + 1] ?? Infinity)), clause = sentence.slice(cuts[i], cuts[i + 1]), after = sentence.slice(cuts[i + 1] ?? sentence.length);
  if (HEDGE.test(clause)) return true;
  // "…, but I am not sure we need that" and "…, पक्का नहीं" speak about what came just before.
  if (/^[,;\s]*(?:(?:but|lekin|par|लेकिन|కానీ)\s+)?(?:(?:i|we)(?:['’]?m| am|['’]?re| are)?\s+)?(?:not (?:yet )?(?:sure|decided)|unsure|(?:(?:ka|ke baare mein|ki)\s+)?pata na?hi|pakka na?hi|पक्का नहीं|పక్కా కాదు)/i.test(after)) return true;
  if (theirsAlone(text, from, sentence, at)) return true;
  return THEIRS.test(sentence.slice(0, at)) && !/\b(?:like|similar|same as|jaisa|jaisi)\b|जैस|లాగ|లాంటి|\b(?:i|we) (?:also )?(?:need|want)\b/i.test(sentence.slice(0, at));
}
/** The words in front of an answer, short enough for the agreement. */
const NAMES: Record<string, string> = { budget: "Budget", deadline: "Delivery date", pages: "Pages", content: "Content", fulfilment: "Fulfilment", design: "Design" };
const LATER = /\b(?:not sure|don'?t know|no idea|may ?be|perhaps|you decide|up to you|anything|whatever|any time|pata na?hi|jo bhi|kuch bhi|teliyadu)\b|पता नहीं|शायद|कुछ भी|जो भी|తెలియదు|ఏదైనా|బహుశా|మీ ఇష్టం/i;
type Add = (category: Category, label: string, status: Status, m: { index: number; len: number } | null, why: string, weightKey?: string) => void;
/** One tapped or typed answer. It settles its own question and replaces anything older about the same decision. */
function fromLink(a: LinkAnswer, type: string, reqs: Requirement[], add: Add, unsure: Set<string>) {
  const at = { index: a.start, len: a.end - a.start }, older = (r: Requirement) => (r.start ?? -1) < a.start;
  if (a.unsure) { if (a.key) unsure.add(a.key); return; }
  const key = a.key && weightItems(type).some(d => d.key === a.key) ? a.key : undefined;
  const label = key ? NAMES[key] ?? FRAMEWORK_LABEL.get(key)! : "";
  // A newer message about this decision has already replaced the answer.
  if (key && reqs.some(r => r.weightKey === key && r.status === "Confirmed" && !older(r))) return;
  const { text: said, tapped } = inEnglish(a.answer), value = a.key === "deadline" ? dateInEnglish(said) : said;
  const drop = (f: (r: Requirement) => boolean) => { for (const r of reqs.filter(f)) reqs.splice(reqs.indexOf(r), 1); };

  // "You wrote “…”. Should I plan for this: Blog?" is a yes or no about one point.
  const about = a.question.match(/^You wrote “[^]+”\. Should I plan for this: ([^]+)\?$/)?.[1];
  if (about && /^(?:yes|no)$/i.test(value)) {
    drop(r => older(r) && (r.text === about || (!!key && r.weightKey === key)));
    if (/^yes$/i.test(value)) add("decision", about, "Confirmed", at, `${a.from} said yes to this through the link.`, key);
    else if (!key) add("feature", "Excluded: " + about.replace(/^Excluded:\s*/i, "").toLowerCase(), "Confirmed", at, `${a.from} said no to this through the link.`);
    return;
  }
  const words = spelled(western(a.answer));
  const vague = (tapped ? HALF.has(value) || value.split(", ").every(v => HALF.has(v)) : LATER.test(words)
    || (a.key === "budget" && !/\d/.test(words)) || (a.key === "deadline" && !/\d/.test(words))
    || (words.split(/\s+/).length < 6 && Object.keys(VAGUE).some(w => new RegExp(`\\b${w}\\b`, "i").test(words)) && !/\d/.test(words)))
    || (!tapped && /[^\d\s]/.test(words) === false && a.key !== "budget" && a.key !== "adbudget" && !["pages", "count", "pieces", "words", "duration", "revisions", "length"].includes(a.key ?? ""));
  // The answer settles its own question, so the point that question was about is no longer open.
  drop(r => older(r) && ((!!key && r.weightKey === key) || (r.status === "Unclear" && askFor(r) === a.question)));
  const personal = /\b(?:I|you|me|my|we|our)\b/i.test(value) ? `“${value}”` : value;
  const line = a.question.replace(/^Could you (?:clarify|tell me about this): (\S)/i, (_, c: string) => c.toUpperCase()).replace(/[?？।.\s]+$/, "");
  const vagueWord = a.question.match(/^When you say “([^”]+)”/)?.[1];
  add(key === "budget" ? "constraint" : key === "deadline" ? "date" : vagueWord ? "design" : "decision",
    key === "accounts" && /^(?:yes|no)$/i.test(value) ? (/^yes$/i.test(value) ? "Customer accounts: customers can sign in" : "Customer accounts: none") : key ? `${label}: ${personal}` : vagueWord ? `What “${vagueWord}” means: ${value}` : `${line}: ${value}`,
    vague ? "Unclear" : "Confirmed", at,
    vague ? `${a.from} answered this through the link, but it is not exact enough to plan with.` : `${a.from} answered this through the link.`, key);
  // "Razorpay, and also add a blog": the extra wish must not get lost.
  if (!tapped && a.answer.length > 12) for (const r of analyze(a.answer, a.answer.length, type).reqs)
    if (r.category === "feature" && r.start !== undefined && (!r.weightKey || ["pay", "bookreq"].includes(r.weightKey)) && !reqs.some(x => x.text === r.text)) add("feature", r.text, r.status, { index: a.start + r.start, len: r.end! - r.start }, r.why, r.weightKey);
}
const FRAMEWORK_LABEL = new Map(Object.values(FRAMEWORK).flat().map(d => [d.key, d.label]));

export interface Score { value: number; blockers: string[]; confirmed: number; unclear: number; missing: number }
export function weightItems(type: string) {
  const items = [...FRAMEWORK.general, ...(!NON_WEB.includes(type) ? FRAMEWORK.website : []), ...(FRAMEWORK[type] ?? [])];
  return items.filter((d, i) => items.findIndex(x => x.key === d.key) === i);
}
export function readiness(reqs: Requirement[], type: string, W: Record<string, number> = {}): Score {
  const items = [...FRAMEWORK.general, ...(!NON_WEB.includes(type) ? FRAMEWORK.website : []), ...(FRAMEWORK[type] ?? [])];
  const uniq = items.filter((d, i) => items.findIndex(x => x.key === d.key) === i && !(d.key === "gateway" && !wantsPay(reqs)) && !(d.key === "booking" && noBooking(reqs)));
  let total = 0, got = 0; const blockers: string[] = [];
  for (const d of uniq) {
    const rs = reqs.filter(r => r.weightKey === d.key || (d.key === "menu" && r.weightKey === "content"));
    const s: Status = rs.some(r => r.status === "Confirmed") ? "Confirmed" : rs.some(r => r.status === "Unclear") ? "Unclear" : "Missing";
    const w = W[d.key] ?? d.weight; total += w; got += w * (s === "Confirmed" ? 1 : s === "Unclear" ? 0.5 : 0);
    if (s !== "Confirmed" && d.priority === 1) blockers.push(d.label);
  }
  const c = (s: Status) => reqs.filter(r => r.status === s).length;
  return { value: total ? Math.round((got / total) * 100) : 0, blockers, confirmed: c("Confirmed"), unclear: c("Unclear"), missing: c("Missing") };
}

export type Impact = "High" | "Medium" | "Low";
/** How much an open decision can move the quote, from its weight. */
export const impactOf = (w: number): Impact => (w >= 15 ? "High" : w >= 10 ? "Medium" : "Low");
/** "25000 rupees" as "₹25,000". Without a currency in the message, the number stays as it was written. */
function rupees(quote: string, after: string): string | undefined {
  const n = quote.match(new RegExp(DIGITS, "i"))?.[0].trim(); if (!n) return;
  if (!/₹|\brs\b|\binr\b|rupa?y?e?e?s?\b|\/-/i.test(quote.slice(quote.indexOf(n)) + " " + (after.match(/^\s*(?:rupees?|rupaye|rupay|rs|inr|\/-)/i)?.[0] ?? ""))) return n;
  return "₹" + (/^\d{4,}$/.test(n) ? Number(n).toLocaleString("en-IN") : n);
}
/** Two answers that clash, and points the client may not have meant: each gets its own question. */
export function pointQuestions(reqs: Requirement[], type: string): Question[] {
  const main = new Set(questionsFor(reqs, type).map(q => q.id));
  return reqs.filter(r => isConflict(r) || (r.doubt && r.status === "Unclear" && !(r.weightKey && main.has("Q-" + r.weightKey))))
    .map(r => ({ id: "X-" + r.id, text: askFor(r), priority: 1, reqId: r.id, impact: "High" }));
}
export function questionsFor(reqs: Requirement[], type: string): Question[] {
  const items = [...FRAMEWORK.general, ...(!NON_WEB.includes(type) ? FRAMEWORK.website : []), ...(FRAMEWORK[type] ?? [])];
  const out: Question[] = [];
  for (const d of items) {
    if (d.key === "menu" || out.some(q => q.id === "Q-" + d.key)) continue;
    const rs = reqs.filter(r => r.weightKey === d.key || (d.key === "menu" && r.weightKey === "content"));
    if (rs.some(r => r.status === "Confirmed")) continue;
    if (d.key === "gateway" && !wantsPay(reqs) || d.key === "booking" && noBooking(reqs)) continue;
    const likely = d.key === "deadline" && rs.find(r => /\(likely |This can be /.test(r.text + r.why));
    out.push({ id: "Q-" + d.key, text: likely ? askFor(likely) : nextAsk(rs) ?? (d.key === "content" && type === "restaurant" ? "Who will provide the text, menu, prices and photos?" : d.ask), priority: d.priority, reqId: rs[0]?.id ?? "", impact: impactOf(d.weight) });
  }
  return out.sort((a, b) => a.priority - b.priority);
}
