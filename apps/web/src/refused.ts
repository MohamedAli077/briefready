/**
 * A price or a day that is named but not agreed: turned down, old, somebody else's, or waiting for a yes.
 * "₹30,000 is too high" and "do not launch on 11 May" say a number clearly, and still mean the opposite of an agreement.
 * The same check is used for the built-in rules and for the answers of the AI. It only looks at the words around the number.
 */
import { ordered } from "./noticed";
import { moved, rangeIn, sumOf } from "./sums";
import { doubted, NOT_NOW, tied } from "./stance";
import { tiedIn } from "./stance";
export interface Refusal { label: string; why: string; cond?: string; kind: "no" | "old" | "open" | "theirs" | "cond" | "part" }
/** A sentence ends at a mark, or at a full stop with a space after it. "₹1.5 lakh" goes on. */
const ends = (t: string, i: number) => /[!?।\n]/.test(t[i]) || (t[i] === "." && (i + 1 >= t.length || /\s/.test(t[i + 1])));
/** The words before and after a place in its sentence. "Head" and "tail" stop at a comma, "but" or "and". */
const END = /[!?।\n]|\.(?=\s|$)/g;
/** The ends of the sentences of the last text, so that a long message is not walked again for every amount. */
let known: { t: string; at: number[] } = { t: "", at: [] };
function around(t: string, at: number, len: number) {
  if (known.t !== t) known = { t, at: [...t.matchAll(END)].map(m => m.index!) };
  const a = (known.at.filter(i => i < at).pop() ?? -1) + 1, b = known.at.find(i => i >= at + len) ?? t.length;
  // Nothing further away than this speaks about the amount.
  const before = t.slice(Math.max(a, at - 600), at), after = t.slice(at + len, Math.min(b, at + len + 600)), CUT = /[;]|,(?!\d)|\s(?:but|and|lekin|kaani|kani|magar|par|aur|mariyu|so)\s|\s(?:लेकिन|मगर|और|కానీ|మరియు)\s/gi;
  const cuts = [...before.matchAll(CUT)], c = cuts[cuts.length - 1], d = after.search(new RegExp(CUT.source, "i"));
  return { before, after, next: t.slice(b), head: c ? before.slice(c.index! + c[0].length) : before, tail: d >= 0 ? after.slice(0, d) : after, asks: t[b] === "?" };
}
/** "65,000 instead of 40,000", "55,000 ki jagah 65,000": the one that is replaced. */
const SWAP_BEFORE = /\b(?:instead of|rather than|in place of|as opposed to|in lieu of|and not|replacing)\s+(?:(?:the|our|my|a|an|on|by|at|before|around|about|old|earlier|previous|original|budget|price|date|deadline|of|launching|delivering|delivery|launch|spending|paying)\s+){0,5}(?:₹|rs\.?|inr|\$)?\s*$/i;
const SWAP_AFTER = /^\s*(?:rupees|rupaye|rs\.?|velu|ko|na|ki|tak|को|रुपये|रुपए|రూపాయల|రూపాయలు|న|కు)?\s*(?:(?:k[ei]|ko)\s+(?:jagah|jagha|badle|bajaye?|bajay)|(?:ki\s+)?badulu(?:ga)?|(?:की|के)\s*(?:जगह|बदले|बजाय)|(?:కి|కు)?\s*బదులు(?:గా)?)(?![a-z])/i;
/** "Unless my boss says no", "only if legal approves": the number stands, but only with its condition. */
const IF = "(?:only\\s+(?:if|when|once|after)|unless|provided(?:\\s+that)?|as long as|subject to|on (?:the )?condition|depend(?:s|ing) on|once|if|assuming)";
const NOT_IF = "(?!\\s+(?:possible|needed|required|necessary|any\\b|that(?:['’]s| is| works)|(?:it|that|this)\\s+(?:helps?|works?|is|suits)|you\\b|the\\s+(?:site|website|work|project|app|job)\\s+(?:is|looks|has)|everything\\s+is|(?:a|the|any)?\\s*(?:customer|user|buyer|visitor|guest|student|patient)))";
const COND_AFTER = new RegExp(`^(?:(?!\\s(?:and|but|also)\\s|\\b(?:let|tell|see|check|ask|wonder\\w*|know|add|include)\\b)(?:[^,;]|,(?=\\d)))*?,?\\s*\\b(${IF}\\b${NOT_IF}[^,;]+)`, "i"), COND_FIRST = new RegExp(`^\\s*(?:and\\s+|but\\s+|so\\s+)?(${IF}\\b${NOT_IF}[^,;]+)(?:,[^,;]*)?$`, "i");
const POSSIBLE = /\b(?:possible|ho sake|kudirithe|veelaithe)\b|हो सके|కుదిరితే|వీలైతే/i;
/** "Boss oppukunte": if the boss agrees. */
const YES_TE = /[\w\u0c00-\u0c7f]+\s+(?:oppukunte(?:ne)?|(?:ok|sare|yes)\s+ante(?:ne)?|(?:ok|approve)\s+chest?h?e(?:ne)?|(?:haan|ok|approve)\s+(?:bole|kare|kar de)\s+(?:to|toh|tabhi)|ఒప్పుకుంటే(?:నే)?|సరే అంటే(?:నే)?)(?![a-z])/iu;
function condOf(t: string, at: number, len: number): string | undefined {
  const { before, after } = around(t, at, len), m = after.match(COND_AFTER) ?? before.match(COND_FIRST); if (m) return m[1].trim().replace(/\s+(?:then|so)?\s*$/, "");
  const yes = /\bagar\b|अगर/i.test(before) ? null : (before + " | " + after).match(YES_TE); if (yes) return yes[0].trim();
  const s = before + t.slice(at, at + len) + after, c = tiedIn(s);
  return c && !(before.length < c.to && c.from < before.length + len) && !POSSIBLE.test(c.text) && !/[,;]\s*\S+\s+\S+/.test(c.from > before.length ? s.slice(before.length + len, c.from) : s.slice(c.to, before.length)) ? c.text : undefined;
}
/** "I wish I had 70,000" is a dream, not a budget. */
const WISH = /\b(?:i|we) wish\b|\bif only\b|\bif (?:i|we) (?:had|could (?:spend|afford))\b|\b(?:would have|could have) (?:paid|spent)\b|\bkaash\b|काश/i;
const NO_TO = /\b(?:decided against|ruled? out|ruling out|say(?:ing)? no to|said no to|reject(?:ed|ing)?|(?:skip|drop)(?:ping)?|forget(?: about)?|avoid(?:ing)?|(?:any(?:thing| day| date)?|all)[^,;]{0,14}\b(?:except|but|other than))\s+(?:(?!\b(?:after|later|beyond|past|delay\w*)\b)[^,;]){0,30}$/i;
const WONT = /^\s*(?:is\s+)?(?:beyond|above|more than) what (?:we|i)\b|^\s*(?:rupees?\s+|rs\.?\s+)?(?:(?:is|was|will|would|does|do|just|simply|budget|price|quote|really)\s+){0,2}(?:(?:won|wouldn|doesn|isn|don|can|ca)n?['’]?t|not|cannot)\s+(?:(?:be|going to|really|be able to)\s+){0,2}(?:work|happen|fit|do\b|suit|possible|feasible|doable|in (?:my|our) budget|within (?:my|our) budget|an option|affordable)|^\s*(?:is |was |seems )?(?:out of (?:the )?question|a (?:clear |big )?no\b|a deal ?breaker|impossible)|^\s*(?:rupees\s+)?(?:to\s+)?(?:na?hi+n?\s+(?:chale?ga|ho (?:payega|paega|sakta)|hoga|de (?:sakt\w+|paunga|payenge))|possible na?hi|kudaradu|kudharadu|avv?adu|kastam|नहीं (?:चलेगा|हो पाएगा|होगा)|కుదరదు|అవ్వదు|కష్టం)/i;
const PAST = /\b(?:last|previous) (?:year|time|month|project)\b|\b(?:years?|months?) (?:ago|back)\b|\b(?:pichh?l[ei]|gaye?) (?:saal|baar|mahine)\b|\b(?:poyina|gata) (?:samvatsaram|sari|nela|yedadi)\b|पिछले (?:साल|बार|महीने)|పోయిన (?:సంవత్సరం|సారి|ఏడాది|నెల)|గత (?:సంవత్సరం|ఏడాది|నెల)/i;
const NOW = /\b(?:now|this (?:year|time)|ab|ippudu|is baar|ee sari)\b|\bअब\b|ఇప్పుడు|ఈసారి/i, TOLD = /\b(?:said|told|mentioned|wrote|as i|as we|bola tha|bataya)\b/i;
/** "But I haven't agreed yet", after the number. Being unsure about a colour or the logo says nothing about the money. */
const OPEN = /\b(?:have|has)(?:n['’]?t| not) (?:yet )?(?:agreed|approved|decided|accepted|confirmed)\b(?!\s+(?:on\s+)?(?:the|a|which|what|whether)\b)|\b(?:i|we)(?: am|['’]m| are|['’]re) not (?:sure|convinced|okay|ok)\b(?!\s+(?:about|of|on|which|what|how|if)\b)|\b(?:i|we) (?:do not|don['’]?t|did not|didn['’]?t) agree\b|\byet to (?:agree|approve|decide|confirm)\b|\b(?:maine|humne|main|hum)\s+(?:abhi\s+)?(?:haan|agree|ok|decide)\s+na?hi\b|\b(?:nenu|memu)\s+(?:inka\s+)?(?:oppukole\w*|decide\s+chey\w*le\w*)\b|सहमत नहीं|राज़ी नहीं|राजी नहीं|ఒప్పుకోలేదు/i;
const DENY = /\b(?:never|did ?n['’]?t|did not|have ?n['’]?t|have not)\s+(?:\w+\s+){0,2}?(?:say|said|agree|agreed|offer|offered|promise|promised|accept|accepted|confirm|confirmed|commit|committed|approve|approved|tell|told)\b/i;
const HIGH = "(?:too|very|so|way too|bit|little)\\s+(?:\\w+\\s+)?(?:high|much|expensive|costly|big|steep)|(?:out of|beyond|above|over|more than|outside)\\s+(?:my|our)\\s+(?:budget|reach|range|limit)|not (?:possible|affordable|okay|ok|acceptable)|(?:bahut|bahot|bohot|bohat|kaafi)\\s+(?:zy?a+da|jy?a+da|mehe?nga)|(?:chala|chaala)\\s+(?:ekk?uva|costly)|(?:बहुत|काफी|काफ़ी)\\s*(?:ज़्यादा|ज्यादा|महंगा|महँगा)|(?:చాలా)\\s*(?:ఎక్కువ|ఖరీదు)";
const TOO_HIGH = new RegExp(`^\\s*(?:\\/-\\s*)?(?:(?:rupees?|rs\\.?|rupaye|is|was|are|seems?|sounds?|looks?|feels?|would be|will be|that|a|to|hai|toh?|ante|quote|price|budget|के लिए|रुपये|रुपए|तो|రూపాయలు|అంటే)(?![a-z])\\s*){0,4}(?:${HIGH})`, "i");
/** "We can't afford 30,000". "We can't go above 30,000" is a limit, and that is a real budget. */
const CANT = /\b(?:can ?n['’]?t|can['’]?t|cannot|can not|won['’]?t|will not|unable to|not able to|not ready to|not willing to|never)\s+(?:really\s+)?(?:afford|pay|spend|give|do|manage|accept)\s+(?:you\s+|even\s+|that much\s+|a\s+)?(?:₹|rs\.?|\$)?\s*$/i;
const NOT_THIS = /\b(?:is not|isn['’]?t|was not|wasn['’]?t|not)\s+(?:₹|rs\.?|\$)?\s*$/i, NOT_THIS_AFTER = /^\s*(?:rupees?|rs\.?|rupaye)?\s*(?:na?hi+n?(?!\s+(?:se|to))|kaa?du|नहीं|నహీ|కాదు)(?![a-z])/i;
const LESS = /^\s*(?:rupees?|rs\.?)?\s*(?:se\s+(?:thoda\s+)?kam\s+(?:kar\w*|kijiye|mein|me)\b|kante\s+(?:tagg|takk?uva\s+chey|thagg)\w*)/i;

/** Somebody still has to say yes: "pending approval", "to be confirmed", "boss ka approval baaki hai". */
const NOD = "(?:approvals?|sign[- ]?off|go[- ]?ahead|green light|confirmation|permission|consent)(?!\\s+(?:pages?|features?|flow|workflow|system|button|step|forms?|emails?|screen)\\b)";
const WAITS = new RegExp([
  `\\b(?:pending|await(?:s|ing)?|wait(?:s|ing)?\\s+(?:for|on)|needs?|requires?|yet to (?:get|receive))\\s+(?:[\\w'’-]+\\s+){0,4}?${NOD}`, `\\b${NOD}\\s+(?:is\\s+|still\\s+)*(?:pending|needed|required|awaited|outstanding)\\b`,
  "\\bwaiting (?:for|on)\\s+(?:[\\w'’-]+\\s+){1,3}to\\s+(?:approve|confirm|sign|agree|say|ok|okay|clear)\\b", "\\b(?:(?:yet|still|has|have|needs?) to be|to be)\\s+(?:approved|confirmed|finali[sz]ed|signed off|decided|agreed|cleared)\\b",
  "\\b(?:not|n['’]?t)\\s+(?:yet\\s+)?(?:been\\s+)?(?:approved|confirmed|finali[sz]ed|signed off|cleared)\\b", "\\b(?:unapproved|unconfirmed|tb[cda])\\b",
  "\\b(?:approval|manzoori|manjuri|permission|confirmation)\\s+(?:abhi\\s+|inka\\s+)?(?:baa?ki|pending|len[ai]|milna|milni|na?hi+n?|raa?vaa?li|raa?le?du|kaa?vaa?li|teesukovali)\\b", "\\b(?:approve|confirm)\\s+(?:abhi\\s+|inka\\s+)?(?:na?hi+n?|hona|avvaa?le?du|avvaa?li|cheyaa?le?du|cheyyaa?le?du|kaa?le?du)\\b",
  "(?:मं(?:ज़|ज़|ज)ूरी|अनुमति|अप्रूवल|स्वीकृति)\\s*(?:अभी\\s*)?(?:बा(?:की|क़ी|क़ी)|लेनी|मिलनी|नहीं|चाहिए|पेंडिंग)", "(?:ఆమోదం|అనుమతి|అప్రూవల్)\\s*(?:ఇంకా\\s*)?(?:రావాలి|రాలేదు|కావాలి|తీసుకోవాలి|పెండింగ్)",
].join("|"), "i");
/** "The logo needs approval" says nothing about the money or the day. */
const THINGS = "logo|designs?|colou?rs?|texts?|content|photos?|images?|pages?|layout|menu|drafts?|name|domain|features?|booking|blog|theme|fonts?|videos?|copy|artwork|contract|invoice";
const NOT_SUM = new RegExp(`\\b(?:${THINGS}|launch|deliver\\w*|deadline|date)\\b`, "i"), NOT_DAY = new RegExp(`\\b(?:${THINGS}|budget|price|quote|cost)\\b`, "i");
/** "It", "that": the next sentence goes on about the same number. */
const SAME = "^[.।!\\s]*(?:(?:but|and|also|though|please note,?)\\s+)?(?:it|that|this|which|ye|yeh|woh?|adi|idi|यह|ये|वो|वह|అది|ఇది)(?=['’\\s])";
const GOES_ON = new RegExp(SAME, "i"), STARTS = /^[.।!\s]*(?:still\s+|but\s+)?(?:pending|await|waiting|needs?|to be|not yet|tb[cda])/i;
function waits(t: string, at: number, len: number, other: RegExp): boolean {
  const { before, after, next } = around(t, at, len), first = next.replace(/^[.।!\s]+/, "").split(/[.!?।\n]/)[0], on = (GOES_ON.test(next) || STARTS.test(next)) && !/\d/.test(after) ? first : "";
  const m = after.match(WAITS); if (m && !other.test(after.slice(0, m.index! + m[0].length))) return true;
  const lead = before.match(/^([^,;]*),/)?.[1]; if (lead && WAITS.test(lead) && !other.test(lead)) return true;
  return (!!on && WAITS.test(on) && !other.test(on)) || /\b(?:tentative(?:ly)?|provisional(?:ly)?)\b[^,;]*$/i.test(before);
}
/** "₹45,000. That's the deposit only.": a part of the price, not the price. */
const PART = "(?:(?:only|just|sirf|bas|kewal|kevalam|for|cover\\w*|to|toh?|the|a|an|my|our|your|initial|सिर्फ|सिर्फ़|केवल|కేవలం)\\s+){0,5}(?:(deposit|advance|token(?:\\s+amount)?|down ?payment|booking amount|upfront(?:\\s+(?:part|payment|amount))?|एडवांस|डिपॉजिट|అడ్వాన్స్|డిపాజిట్)|(?:first|1st|pehl[ai]|modati)\\s+(?:part|phase|stage|milestone|instal?lment|payment|half)|phase (?:1|one)|part payment)(?![a-z])(?!\\s*(?:is|of|:)?\\s*(?:₹|rs\\b|\\$|\\d))";
const PART_NEXT = new RegExp(`${SAME}(?:['’]s|\\s+is|\\s+was|\\s+will be|\\s+would be)?\\s+${PART}`, "i"), PART_HERE = new RegExp(`^\\s*(?:rupees|rs\\.?|hai)?[\\s,(–-]*(?:(?:but|and)\\s+)?(?:that(?:['’]s| is)|this is|it(?:['’]s| is)|which is|i\\.?e\\.?,?|only|just)\\s+${PART}`, "i");
/** "That's the deposit plus the balance", "deposit and final payment combined": all of it, so it is the whole price. */
const ALL_PARTS = /^\s*(?:amount\s+)?(?:plus|\+)\s+(?:the\s+|my\s+|our\s+)?(?:balance|final payment|rest|remaining|remainder)(?:\s+(?:payment|amount))?\s+(?:that(?:\s+is|['’]s)\s+|which is\s+)?(?:due|payable|on|in|at|by)\b|^\s*(?:amount\s+)?(?:plus|\+|and|&|aur|with|और|మరియు)\s+(?:the\s+|my\s+|our\s+)?(?:balance|final|rest|remaining|remainder|second|last|baa?ki|बाकी|మిగిలిన)(?:\s+(?:payment|amount|part|half|instal?lment))?\s*(?:$|[.,;!।]|combined|together|both|included|in total|in all|మొత్తం)|^[^.;]*(?:\b(?:plus|and|aur)\b|[+&]|और|మరియు)[^.;]*(?:\b(?:combined|together|in total|altogether|milakar|milake|kalipi)\b|मिलाकर|కలిపి)/i;
const partOf = (t: string, at: number, len: number) => {
  const { after, next } = around(t, at, len), here = after.match(PART_HERE), m = here ?? (/\d/.test(after) ? null : next.match(PART_NEXT)); if (!m) return null;
  return ALL_PARTS.test((here ? after : next).slice(m.index! + m[0].length).split(/[.!?।\n]/)[0]) ? null : m;
};

/** Why this amount is not the budget. Undefined when nothing speaks against it. */
export function moneyRefused(t: string, at: number, len: number): Refusal | undefined {
  const { before, after, head, tail } = around(t, at, len);
  if (SWAP_BEFORE.test(head) || SWAP_AFTER.test(after)) return { kind: "old", label: "Old amount", why: "The client replaces this amount with another one. Ask what the budget is now." };
  if (WISH.test(before)) return { kind: "no", label: "Not the budget", why: "The client wishes for this amount, but does not have it. Ask what the budget is." };
  if (TOO_HIGH.test(after) || WONT.test(after) || NO_TO.test(head) || CANT.test(head) || LESS.test(after)) return { kind: "no", label: "Price turned down", why: "The client says this is too much. Ask what they can spend." };
  if (DENY.test(head) || NOT_THIS.test(head) || NOT_THIS_AFTER.test(after)) return { kind: "no", label: "Not the budget", why: "The client says that this is not the budget. Ask what it is." };
  const part = partOf(t, at, len); if (part) return { kind: "part", label: part[1] ? "Deposit only" : "First part only", why: `The client says this is only ${part[1] ? "the deposit" : "for the first part"}. Ask what the whole price may be.` };
  if (OPEN.test(after) || OPEN.test(head) || waits(t, at, len, NOT_SUM)) return { kind: "open", label: "Budget", why: "The client has not agreed to this amount. Ask who decides, and what the budget is." };
  const was = PAST.test(head) || PAST.test(tail) || /\b(?:budget|price|limit)\s+(?:was|used to be|had been)\b/i.test(head) || /^\s*(?:rupees?\s+|rs\s+)?(?:tha|thi|undedi|unde|था|थी|ఉండేది)(?![a-z])/i.test(after);
  if (was && !NOW.test(head) && !NOW.test(tail) && !TOLD.test(before)) return { kind: "old", label: "Old amount", why: "This is an amount from before. Ask what the budget is now." };
  const cond = condOf(t, at, len); if (cond) return { kind: "cond", label: "Budget", cond, why: `The client ties this to a condition: “${cond}”. Settle that before you count on the amount.` };
}

const WORK = "(?:launch|deliver|finish|complet|release|publish|go live|start|make|be ready|be done|get it done|have it|do (?:it|this|that)|open|do\\b|need (?:it|this|the \\w+)|want (?:it|this|the \\w+)|meet|promise|commit|manage)";
/** "Do not launch on 11 May". "Don't be late" and "no later than" are not refusals. */
const NO_DAY = new RegExp(`(?:\\b(?:do not|dont|cannot|can not|will not|wo n['’]?t|never|should not|must not|unable to|not able to|not going to|not possible to|impossible to)|n['’]t)\\s+(?!you\\b)(?:(?!\\b(?:late|delay\\w*|forget|miss|wait|later|beyond|after|past|exceed|cross|worry|mind|hesitate|remove|without|until|till|add|include)\\b)[^,;]){0,30}?${WORK}(?:(?!\\b(?:later|after|beyond|past|until|till|without)\\b)[^,;])*$`, "i");
const NO_DAY_AFTER = /^\s*\.?\s*(?:(?:ko|ki|ke|na|no|tak|lopu|varaku|kalla|date|din|launch|deliver\w*|release|live|start|possible|ho|hoga|payega|kar\w*|de|site|website|app|complete|finish|को|तक|के|दिन|लॉन्च|लांच|डिलीवरी|शुरू|లోపు|కి|లాంచ్|లాంఛ్|డెలివరీ)(?![a-z])\s*|న\s+){0,5}(?:mat|na?hi+n?|nai|va?ddh?u|voddh?u|kudaradu|kudhar\w*|avv?adu|kaa?du|chey+a?(?:kandi|vaddh?u|voddh?u|lemu|lenu)|मत|नहीं|వద్దు|చేయకండి|చేయొద్దు|కుదరదు|కాదు|అవ్వదు)(?![a-z])/i;
const NOT_BEFORE = new RegExp(`(?:\\b(?:do not|dont|cannot|can not|should not|must not|never)|n['’]t)\\s+(?:[a-z]+\\s+){0,4}?${WORK}\\w*\\s+(?:(?:it|this|the \\w+|live)\\s+){0,2}(?:any(?:thing)?\\s+)?(?:before|earlier than|prior to)\\s*$`, "i");
const BAD_DAY = /^\s*(?:(?:is|was|will be|would be|seems|looks|sounds)\s+)?(?:(?:(?:won|wouldn|doesn|isn|wasn)['’]?t|(?:will |does |is |would )?not)\s+(?:be\s+)?(?:possible|feasible|realistic|work|suit|good|ok|okay|fine|doable)|impossible|too (?:early|soon|late|tight))\b/i;
const GIVEN_UP = /\b(?:can ?n['’]?t|can['’]?t|cannot|won['’]?t|will not|not able to|unable to)\b[^.?!\n]{0,24}\b(?:that|it|this)\b[^.?!\n]{0,14}\b(?:any ?more|now)\b|\bno longer (?:possible|works?|okay|valid)\b|\bnot possible (?:any ?more|now)\b|\b(?:cancelled|called off)\b|\bab (?:possible )?nahi (?:hoga|ho (?:payega|sakta))\b|\bippudu (?:kudaradu|avvadu)\b/i;
const OTHERS = /\b(?:last|previous|old|earlier|first|former|other|another)\s+(?:\w+\s+)?(?:designer|developer|freelancer|agency|guy|person|company|team|vendor)\b|\b(?:pehle|purane|pichl[ea])\s+(?:wal[ea]|designer|developer)\b|\b(?:mundu|patha|paatha)\s+(?:designer|developer|freelancer)\b/i;

/** "5 May is gone", "by 5 May. Scratch that date.", "woh date cancel": the day that was just named does not count any more. */
const OFF = "(?:gone|off|dead|void|out|dropped|scrapped|cancel(?:l?ed)?|withdrawn|not valid|invalid|history)\\b";
const DAY_GONE = new RegExp(`^\\s*(?:(?:deadline|date|target|plan)\\s+)?(?:is|was|has been|got)\\s+(?:now\\s+|all\\s+)?${OFF}|^\\s*[.;,!\\n–—-]+\\s*(?:(?:actually|sorry|no|wait|oops|and|but|now|ok(?:ay)?)\\s*,?\\s*)*(?:(?:scratch|forget|ignore|cancel|drop|skip|disregard|remove)\\s+(?:about\\s+)?(?:that|this|the)\\s+(?:date|day|deadline)\\b|(?:that|this)\\s+(?:date|day|deadline)\\s+(?:is|was|has been|got)\\s+(?:now\\s+)?${OFF}|(?:woh?|yeh?|aa|ee)\\s+(?:date|din|tareekh|tarikh|deadline|tedi)\\s+(?:ab\\s+|ippudu\\s+)?(?:cancel|radd|hata\\w*|chhod\\w*|chod\\w*|nahi+n?|vadd?h?u|vadiley\\w*)(?![a-z]))`, "i");

/** Why this day is not the delivery date. Undefined when nothing speaks against it. */
export function dayRefused(t: string, at: number, len: number): Refusal | undefined {
  if (t[at + len - 1] === "." && ends(t, at + len - 1)) len--;
  // The match may start with "by" or a space. What the client says about the day stands before those.
  const { before, after, head, tail, asks } = around(t, at, len), left = head + (t.slice(at, at + len).match(/^\s*(?:by|before|until|on)?\s*/i)?.[0] ?? "");
  if (SWAP_BEFORE.test(left) || SWAP_AFTER.test(after)) return { kind: "old", label: "Old date", why: "The client replaces this day with another one. Ask what the date is now." };
  if (/\bprefer\b/i.test(before) && /\b(?:over|to|than)\s*$/i.test(left)) return { kind: "old", label: "Old date", why: "The client prefers another day. Ask what the date is now." };
  if (OTHERS.test(head)) return { kind: "theirs", label: "Somebody else’s date", why: "Another person promised this day. Ask by when this work has to be ready." };
  if (DENY.test(head)) return { kind: "no", label: "Date not agreed", why: "The client says that this day was never agreed. Ask by when the work has to be ready." };
  // "Don't launch before 20 June": that day itself is fine.
  if (!asks && NOT_BEFORE.test(left)) return { kind: "open", label: "Earliest day", why: "The client does not want it before this day. Ask by when it has to be ready." };
  if (!asks && (NO_DAY.test(left) || NO_TO.test(left) || WONT.test(after) || /\bnot\s+(?:on\s+|by\s+|before\s+)?$/i.test(left) || NO_DAY_AFTER.test(after) || BAD_DAY.test(after))) return { kind: "no", label: "Date turned down", why: "The client says that it should not or cannot be this day. Ask by when the work has to be ready." };
  if (GIVEN_UP.test(after) || DAY_GONE.test(t.slice(at + len, at + len + 90))) return { kind: "old", label: "Date that no longer holds", why: "The client says that this day does not work any more. Ask for the new date." };
  if (OPEN.test(after) || (!asks && waits(t, at, len, NOT_DAY))) return { kind: "open", label: "Delivery date", why: "The client has not agreed to this day. Ask who has to say yes, and by when." };
  if (/\b(?:date|deadline|delivery|launch|plan)\s+(?:was|used to be|had been)\b/i.test(head) && !NOW.test(head) && !NOW.test(tail) && !TOLD.test(before)) return { kind: "old", label: "Old date", why: "This was the date before. Ask what the date is now." };
  const cond = asks ? undefined : condOf(t, at, len); if (cond) return { kind: "cond", label: "Delivery date", cond, why: `The client ties this to a condition: “${cond}”. Settle that before you promise the day.` };
}

const SUM = /(?:₹|\$|\brs\.?\s?)?\s?\d[\d,]*(?:\.\d+)?\s?(?:k\b|thousand|haz?aa?r|hajaa?r|velu|lakhs?|lakshalu|हज़ार|हजार|लाख|వేలు|లక్షలు?)?/i;
const DAY = /\b\d{1,2}(?:st|nd|rd|th)?\s+(?:of\s+)?(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*(?:,?\s+\d{4})?|\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s+\d{4})?|\d{1,2}\s*[\u0900-\u0c7f]+|[\u0900-\u0c7f]+\s*\d{1,2}|\b(?:sun|mon|tues|wednes|thurs|fri|satur)day\b/i;
/** Of several numbers that are not agreed, the one that is waited for says more than the one it replaces. */
export const firstRefused = <T extends { no?: Refusal }>(xs: T[]): T | undefined => { const back = [...xs].reverse(); return back.find(x => x.no && (x.no.kind === "cond" || x.no.kind === "open")) ?? back.find(x => x.no); };
/** The points this file makes. */
const TURNED = /^(?:Day that does not exist|Amount that is not clear|Price turned down|Not the budget|Old amount|Somebody else’s date|Date not agreed|Date turned down|Date that no longer holds|Old date|Earliest day|Deposit only|First part only): /;
export const isTurned = (r: { text: string; why: string }) => TURNED.test(r.text) || /^The client (?:has not agreed to this|ties this to a condition: )/.test(r.why);
type Point = { text: string; status: string; why: string; category?: string; doubt?: boolean; weightKey?: string; start?: number; end?: number; evidence?: string };
const MON = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"], LONGEST = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const isDay = (d: number, m: number, y?: number) => d >= 1 && m >= 1 && m <= 12 && d <= LONGEST[m - 1] && !(d === 29 && m === 2 && y !== undefined && new Date(Date.UTC(y, 1, 29)).getUTCMonth() !== 1);
/** "31 February 2027", "31/06/2027": a day that is not in the calendar. */
function noSuchDay(s: string): { text: string; why: string } | undefined {
  const w = s.match(new RegExp(`(?:\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(${MON.join("|")})[a-z]*|\\b(${MON.join("|")})[a-z]*\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?(?!\\d))\\b\\.?(?:,?\\s+(\\d{4}))?`, "i")), n = s.match(/(?<!\d)(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})(?!\d)/);
  const y = (x?: string) => (x === undefined ? undefined : +x < 100 ? 2000 + +x : +x);
  const bad = w ? !isDay(+(w[1] ?? w[4]), MON.indexOf((w[2] ?? w[3]).slice(0, 3).toLowerCase()) + 1, y(w[5])) : n ? !isDay(+n[1], +n[2], y(n[3])) && !isDay(+n[2], +n[1], y(n[3])) : false;
  return bad ? { text: `Day that does not exist: ${(w ?? n)![0]}`, why: "This day is not in the calendar. Ask the client which day they mean." } : undefined;
}
const num0 = (s: string) => +(s.match(/\d[\d,]*(?:\.\d+)?/)?.[0].replace(/,/g, "") ?? NaN);
/** "₹-5000" and "₹20,000-25,000": neither is one clear amount. */
function oddAmount(r: Point, t: string): { text: string; why: string } | undefined {
  const [x, y] = [Math.max(0, r.start! - 60), Math.min(t.length, r.end! + 40)], lead = t.slice(x, r.start!).split(/[.?!।\n]/).pop()!, piece = lead + t.slice(r.start!, r.end!) + t.slice(r.end!, y).split(/[.?!।\n]/)[0], wide = rangeIn(piece);
  // "18 se 22 hazaar": both ends share the unit, so the first number alone is never the budget.
  if (wide && moved(t)?.text !== t.slice(r.start!, r.end!).trim() && !/range/i.test(r.text) && [wide.low, wide.high].some(n => n === sumOf(r.text) || String(num0(r.text)) === String(n).replace(/0+$/, "") || num0(r.text) * 1000 === n)) return { text: `Budget range: ${wide.text}`, why: "The client gives a range, not one amount." };
  const from = Math.max(0, r.start! - 6), s = t.slice(from, r.start! + r.evidence!.length + 24), minus = s.match(/(?:₹|\brs\.?|\binr|\bis)\s*[-−]\s?(\d[\d,]*)|:\s[-−](\d[\d,]*)|\bminus\s+(\d[\d,]*)/i);
  if (minus && r.text.replace(/\D/g, "").startsWith((minus[1] ?? minus[2] ?? minus[3]).replace(/\D/g, ""))) return { text: `Amount that is not clear: ${minus[0].replace(/^:\s/, "").trim()}`, why: "A budget cannot be less than zero. Ask the client for the amount." };
  if (/^\D*0+(?:\.0+)?\D*$/.test(r.evidence!) && /\d/.test(r.evidence!)) return { text: `Amount that is not clear: ${r.evidence!.trim()}`, why: "A budget of zero is no budget. Ask the client for the amount." };
  // "₹15k" and nothing else: nobody has said what the amount is for.
  if (/^[^\p{L}\p{M}\p{N}]*(?:rs\.?|inr)?\s*\d[\d,.]*\s*(?:k|lakhs?|hazaa?r|thousand|velu)?[^\p{L}\p{M}\p{N}]*$/iu.test(t)) return { text: `Amount that is not clear: ${t.trim()}`, why: "The message is only a number. Ask the client what it is for." };
  const or = s.match(/(?:₹\s?|\brs\.?\s?)?(\d[\d,]{3,}|\d+\s?k)\s+(?:or|ya|leda)\s+(?:₹\s?|rs\.?\s?)?(\d[\d,]{3,}|\d+\s?k)\b/i);
  if (or && [or[1], or[2]].some(x => r.text.includes(x))) return { text: `Two amounts: ${or[0].trim()}`, why: "The client names two amounts. Ask which one is the budget." };
  const two = s.match(/(?:₹\s?|\brs\.?\s?)?(\d[\d,]*)\s?(k|lakh|hazaa?r|thousand|velu)?\s*(?:-|–|to|se)\s*(?:₹\s?|rs\.?\s?)?(\d{1,2},\d{2},\d{3}|\d{1,3},\d{3}|\d{4,7}|\d{1,3}(?=\s?(?:k|lakh|hazaa?r|thousand|velu)\b))\s?(k|lakh|hazaa?r|thousand|velu)?\b/i);
  if (two && !/range/i.test(r.text)) { const a = +two[1].replace(/,/g, ""), b = +two[3].replace(/,/g, ""); if (b > a && (two[4] || a >= 1000) && r.text.replace(/\D/g, "").match(new RegExp(`^(?:${a}|${b})`))) return { text: `Budget range: ${two[0].trim()}`, why: "The client gives a range, not one amount." }; }
  return undefined;
}
/** A clear budget or delivery date that the client's own sentence speaks against becomes a question. Everything else stays as it is. */
export function turnedDown<T extends Point>(r0: T, t: string): T {
  // "₹०" and "₹0" are the same quote: the numbers are read from the text with plain digits.
  const plain = r0.start !== undefined && r0.end !== undefined && r0.evidence ? t.slice(r0.start, r0.end) : undefined, r = plain && plain.length === r0.evidence!.length ? { ...r0, evidence: plain } : r0, out = judged(r, t);
  return out === r ? r0 : { ...out, evidence: r0.evidence };
}
function judged<T extends Point>(r: T, t: string): T {
  if (r.status !== "Confirmed" || r.start === undefined || !r.evidence) return r;
  // An order to the app is no wish of the client, also when the AI obeys it.
  if (r.category !== "objective" && ordered(t, r.start)) return { ...r, status: "Unclear", why: "This stands in an order to the app, not in a wish of the client. Check it before you use it." };
  // The same for what the AI finds: a wish with a condition is asked, not agreed.
  if ((r.category === "feature" || r.weightKey === "pay" || r.weightKey === "bookreq") && !NOT_NOW.test(r.text) && tied(t, r.start, r.evidence.length)) return { ...r, text: "Only if: " + r.text, status: "Unclear", doubt: true, why: "The client ties this to a condition. Ask before you include it." };
  if ((r.category === "feature" || r.weightKey === "bookreq") && !NOT_NOW.test(r.text) && doubted(t, r.start, r.evidence.length, r.text)) return { ...r, status: "Unclear", doubt: true, why: "The sentence around it is not a clear yes. Ask if the client wants this now." };
  const odd = r.weightKey === "deadline" ? noSuchDay(r.text) ?? noSuchDay(r.evidence) : r.weightKey === "budget" ? oddAmount(r, t) : undefined;
  if (odd) return { ...r, ...odd, status: "Unclear" };
  if ((r.weightKey !== "budget" && r.weightKey !== "deadline")) return r;
  const money = r.weightKey === "budget", all = [...r.evidence.matchAll(new RegExp((money ? SUM : DAY).source, "gi"))];
  // "Not 50,000, it is 40,000": the number the point names is the one that is looked at.
  const m = all.find(x => r.text.includes(x[0].trim().replace(/[,.\s]+$/, ""))) ?? all[all.length - 1]; if (!m) return r;
  const lead = m[0].length - m[0].trimStart().length, at = r.start + m.index! + lead, len = m[0].trim().length, no = money ? moneyRefused(t, at, len) : dayRefused(t, at, len);
  return no ? { ...r, text: `${no.label}: ${m[0].trim().replace(/[,.\s]+$/, "")}`, status: "Unclear", why: no.why } : r;
}
