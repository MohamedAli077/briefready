import type { Decision } from "./decided";
import { namesThing } from "./noticed";
import { DATE, LABELS, PERSON, USES, clauses, dayKey, sentences, settledDays, sumsSaid } from "./settle";

/**
 * A number or a day can be quoted word for word and still be wrong for this agreement. For every amount, day and
 * feature this file answers three questions, in the same way for English, Hindi, Telugu and mixed typing:
 *   whose is it?   (this work, or another shop, an old quote, somebody else)
 *   does it stand? (said, taken back, said again)
 *   is it certain? (firm, or a guess, or waiting for somebody)
 * It reads ideas and how close they stand ("not" next to "final"), not whole sentences.
 */
type Stand = "gone" | "open" | "firm";
/** Same letters for the same word: no joiners, no dot under Hindi letters, small Latin letters. The length may change, so this is only for reading. */
/** The three steps below read the same parts. Each part is worked out once. */
function kept<T>(read: (s: string) => T): (s: string) => T { const had = new Map<string, T>(); return s => { if (had.has(s)) return had.get(s)!; if (had.size > 1500) had.clear(); const v = read(s); had.set(s, v); return v; }; }
const plain = kept((s: string) => s.normalize("NFD").replace(/[\u200b-\u200d\u093c]/g, "").normalize("NFC").toLowerCase().replace(/[’`]/g, "'"));
const tokens = (s: string): string[] => s.match(/[\p{L}\p{M}\p{N}'₹]+/gu) ?? [];
const word = (...xs: string[]) => new RegExp(`^(?:${xs.join("|")})$`, "u");
const phrase = (...xs: string[]) => new RegExp(`(?<![\\p{L}\\p{M}])(?:${xs.join("|")})(?![\\p{L}\\p{M}])`, "u");

/* ------------------------------------------------------------------ ideas */

const NOT = word("not", "no", "never", "nothing", "none", "nobody", "cannot", "\\w+n't", "(?:do|does|did|is|was|are|has|have|had|ca|wo|would|could|should)nt", "without",
  "na+hi+n?", "nhi", "nai", "mat", "na", "नहीं", "नही", "मत", "ना",
  "ka+dh?u", "\\w*le+dh?u", "va+dh?dh?u", "voddh?u", "\\w{3,}[ao]kandi", "\\w{3,}le(?:mu?|nu?)", "\\S*కాదు", "\\S*లేదు", "\\S*లేదని", "వద్దు", "\\S+కండి", "\\S+లే[ంను]", "\\S+కూడదు");
const FIRM = word("final\\w*", "firm\\w*", "fix(?:ed)?", "confirm\\w*", "certain", "sure", "definite\\w*", "decided?", "settled", "agree[ds]?", "approv\\w*", "sign(?:ed)?", "lock(?:ed)?", "guarantee\\w*", "promise\\w*", "official\\w*", "sorted", "convinced", "commit(?:ted)?", "yes", "ha+n", "हाँ", "हां", "हा", "avun\\w*", "అవును", "సరే", "sanction\\w*", "stone",
  "pakk\\w+", "tay", "tai", "pass", "man[zj]oo?r\\w*", "ra+[zj]i", "haa?mi", "nishchit", "पक्क\\S*", "फाइनल", "फाइनाल", "फिक्स", "तय", "कन्फर्म", "कंफर्म", "पास", "मंजूर\\S*", "राजी", "हामी", "निश्चित", "अंतिम", "लकीर", "lakeer",
  "kha+ya\\w*", "nirnay\\w*", "oppuk\\w*", "khara+r\\w*", "ఖాయ\\S*", "పక్కా", "ఫైనల్", "ఫిక్స్", "కన్ఫర్మ్", "నిర్ణయ\\S*", "మంజూర\\S*", "ఒప్పుక\\S*", "ఖరార\\S*", "నిశ్చయ\\S*", "తేల\\S*", "అప్రూవ్");
/** One word that carries both ideas: "తేలలేదు", "oppukoledu". */
const NOT_FIRM = word("(?:oppuk|telal|telchal|nirnayinchal|decidech)\\w*le+dh?u", "(?:ఒప్పుక|తేల|నిర్ణయించ|ఖరార)\\S*లేదు", "unsure", "uncertain", "undecided", "unconfirmed", "unapproved", "unsettled");
const BELIEVE = word("assum\\w*", "consider\\w*", "count", "rely", "treat", "take", "quote", "hold", "bank", "write", "note", "plan", "use", "samajh\\w*", "ma+n(?:na|o|iye|lena|ke)", "likh\\w*", "समझ\\S*", "मान\\S*", "लिख\\S*", "भरोसा", "bharosa", "anuko\\w*", "ra+(?:ya|su|si)\\w*", "nammuk\\w*", "అనుకో\\S*", "రాసుకో\\S*", "రాయ\\S*", "నమ్ముకో\\S*");
/** "రాయకండి", "nammukokandi": the no is inside the word. */
const DONT_COUNT = word("(?:ra+(?:ya|su)|nammuk|anuko|lekk)\\w*(?:kandi|kudadu|vaddu|ledu)", "(?:రాయ|రాసు|నమ్ముకో|అనుకో|లెక్క)\\S*(?:కండి|కూడదు|వద్దు|లేదు)");
const GUESS = word("guess\\w*", "estimate[ds]?", "estimation", "ballpark", "tentative\\w*", "pencill?ed", "hopeful\\w*", "provisional\\w*", "hypothetical\\w*", "maybe", "perhaps", "probably", "possibly", "anda+[zj]\\w*", "sha+yad", "sayad", "अंदाज\\S*", "अनुमान\\S*", "शायद", "anchana", "ancana", "bahusha", "అంచనా", "బహుశా");
const WAITS = phrase("(?:put|keep|park|set|leave|place)(?: \\S+){0,3} (?:on ice|on hold|on pause|on the shelf|aside|to one side|for now)", "on (?:ice|pause)", "(?:parked|paused|frozen)", "(?:side|kina+re) (?:me |mein |pe |par )?(?:rakh|kar)\\w*", "(?:साइड|किनारे|एक तरफ) (?:में |पर )?(?:रख|कर)\\S*", "pakkana (?:pett|unch)\\w*", "పక్కన (?:పెట్ట|ఉంచ|పెట్)\\S*", "contingent", "conditional", "awaiting", "(?:talk|speak|discuss|decide|think|see|revisit|come back to) (?:\\S+ ){0,4}later", "ba+d (?:me |mein )?(?:baat|dekh|soch|decide|tay)\\w*(?: \\w+)?", "बाद में (?:बात|देख|सोच|तय)\\S*", "(?:ta+rva+ta|tarwata|tarvatha) (?:ma+tla+d|chu+d|chudd|a+lochi)\\w*", "(?:తర్వాత|తరువాత) (?:మాట్లాడ|చూద్|చూడ|ఆలోచి|నిర్ణయి)\\S*", "hold off", "(?:only|just) (?:a|an) (?:thought|idea|suggestion|wish)", "at this stage", "hoping (?:for|to)", "hold (?:that|this|the) thought", "flexible", "(?:has|have|had|having) (?:\\w+ )?(?:doubts?|second thoughts|reservations)", "doubtful", "hesitant", "sceptical", "skeptical", "in doubt", "rough (?:figure|number|amount|guess|idea|estimate)", "postpon\\w*", "delayed", "on hold", "टल (?:गई|गया|गयी)", "वायदा", "వాయిదా \\S+", "va+yida \\w+", "shak hai", "शक है", "అనుమాన\\S*", "anuma+na\\w*", "(?:still )?(?:wait|await)(?:s|ing)?(?! (?:for |on )?you)(?: for| on)?", "pending", "(?:still|being|under) (?:discuss\\w*|talk\\w*|negotiat\\w*|review)", "reconsider\\w*", "negotiab\\w*", "depend(?:s|ing|ent)?", "subject to", "tb[dc]", "to be (?:decided|confirmed|agreed|discussed)", "up in the air", "yet to \\w+", "(?:decide|discuss|think) (?:again|about it)", "nothing is \\w+", "(?:leave|keep)(?: \\S+){0,3} open",
  "inte?[zj]a+r", "ka wait", "wait (?:hai|kar\\w*)", "charcha", "baat chal\\w*", "nirbhar", "इंतजार", "चर्चा", "बात चल\\S*", "निर्भर", "matla+dutu\\w*", "kosam chu+stu\\w*", "చర్చ\\S*", "మాట్లాడుతు\\S*", "కోసం (?:చూస్తు|ఎదురు)\\S*", "ఆధారప\\S*");
const MUST_ASK = phrase("(?:wants?|needs?|has|have) to (?:first )?(?:look at|see|review|approve|check)(?: \\S+)*", "(?:partner|wife|husband|boss|manager|father|papa|पार्टनर|पत्नी|पति|बॉस|पापा|పార్ట్నర్\\S*|నాన్న\\S*|బాస్\\S*)(?: \\S+)*? (?:dikha\\w*|दिखा\\S*|chupinch\\w*|చూపించ\\S*)(?: \\S+)*", "(?:i|we|he|she|they|need|needs|have|has|must|should|let me|got|going|want)(?: \\w+)? (?:to )?(?:check|confirm|ask|verify|double-check|speak (?:to|with)|talk (?:to|with)|run (?:it|this|that) (?:by|past))(?: \\w+)*", "need(?:s)? (?:\\w+ )?(?:approval|permission|sign-?off|to (?:approve|agree|ok|okay))", "(?:has|have|needs?) to (?:approve|agree|say yes)", "until i (?:speak|talk|check|ask|hear)",
  "p[ou]+ch(?:h)?(?:na|ni|kar|ke)", "pooch(?:h)?(?:na|ni|kar|ke)", "पूछ(?:ना|नी|कर|के)", "adag\\w*li", "adigi\\w*", "అడగాలి", "అడిగి\\S*", "కనుక్కు\\S*", "కనుక్కో\\S*");
const MAY_MOVE = phrase("(?:might|may|could|will probably|is likely to|likely to) (?:still |also |yet )?(?:change|slip|move|shift|vary|differ|go (?:up|down)(?! to)|be (?:less|more|able|possible|different))", "might", "(?:khisak|badal|aage \\w+|upar neeche ho) sak\\w*", "(?:खिसक|बदल|आगे \\S+|ऊपर नीचे हो) सक\\S*", "\\w{3,}(?:o|a|av)cch?u", "\\S+(?:ొచ్చు|వచ్చు)");
const TELLS = phrase("(?:will|\\w+'ll|shall|let me|going to|gonna|can) (?:\\w+ )?(?:tell|confirm|inform|update|get back|let you know|share|say|decide|choose|pick|finali[sz]e|know)", "(?:comes?|coming|follows?) (?:on|by|next|later|tomorrow|soon)", "to follow",
  "bata\\w*(?:nge|unga|ungi|nga|ngi|ega|egi)", "bata\\w* du+ng\\w*", "बता(?:एंग|ऊंग|ऊँग|येंग|एग|दूंग)\\S*", "(?:decide|choose|final) kar(?:enge|unga|ungi)", "(?:तय|फाइनल) कर(?:ेंग|ूंग)\\S*", "ch[ea]p(?:th|t)\\w*", "చెప్త\\S*", "చెప్పత\\S*", "చెబుత\\S*", "నిర్ణయిస్త\\S*");
const IF = phrase("as long as", "assuming", "tabhi", "tab hi", "तभी", "तब ही", "(?:mil|aa|ho|pass|de)n[ea] (?:par|pe|ke baad)", "(?:मिल|आ|हो|दे)ने (?:पर|के बाद)", "\\S+(?:కుంటే|ితే|స్తే)నే", "\\w+(?:i?ste|i?sthe|k[ou]nte|aithe|ayite)ne", "sirf (?:tab|jab)", "(?:ga(?:ya|yi|ye)|gay[iae]|hu[aei]|गया|गई|गए|गयी|हुआ|हुई) (?:toh?|तो)", "(?!anta?ite)\\w{3,}(?:d|p|y|l)aith?e", "(?!\\S*కైతే)\\S+ైతే", "if", "toh? hi", "तो ही", "\\S{2,}(?:కుంటే|ితే|స్తే)నే?", "unless", "only when", "provided", "agar", "yadi", "अगर", "यदि", "(?:diy?e|di|दिए|दिये|दी) (?:toh?|तो)", "ఒకవేళ", "(?:mil|aa|bach|ho|pass|de)\\w* toh?", "(?:मिल|आ|बच|हो|दे)\\S* तो", "\\w{2,}(?:i?ste|i?sthe|vaste|vasthe|k[ou]nte|ayi?te|aithe)", "(?!\\S*కైతే)\\S+(?:ితే|స్తే)"), POLITE_IF = phrase("if (?:possible|you|needed|necessary|that|this|it)", "ho sake", "हो सके", "agar (?:aap|possible)", "अगर आप");
/** Money that comes from somewhere else: "once the loan clears", "after the grant". */
const SOURCE = "(?:funds?|funding|loans?|grants?|sponsors?(?:hip)?|investors?|investment|bank|bonus|salary|subsidy|donations?|donors?|फंड\\S*|फंडिंग|लोन|कर्ज|ग्रांट|बैंक|ఫండ్\\S*|లోన్\\S*|గ్రాంట్\\S*|బ్యాంక్\\S*|నిధులు)";
const FUNDED = phrase(`(?:once|when|after|until|till|only with|depends? on|on) (?:\\S+ ){0,2}${SOURCE}`, `${SOURCE} (?:\\S+ ){0,2}(?:permitting|pending|ke baad|के बाद|milne|मिलने|aane|आने|vacha+ka|వచ్చాక|వచ్చిన)`);
/** A remark that points at the amount or the day by name: "that figure", "ye amount", "ఆ మొత్తం". */
const VALUE = "(?:amount|figure|number|budget|sum|price|date|deadline|day|money|raka?m|paisa|paise|dabb?u|पैस[ाे]|డబ్బు|tare?e?kh|रकम|राशि|बजट|तारीख|డేట్|మొత్తం|బడ్జెట్|తేదీ)\\S*";
const POINTS = phrase(`(?:that|this) (?:last |same )?${VALUE}`, `(?:wo|woh|vo|ye|yeh|us|is|वो|वह|ये|यह|उस|इस|aa|ee|ఆ|ఈ) ${VALUE}`);
/** What can be said about an amount or a day without putting it in doubt. */
const HARMLESS = phrase("holds?", "stands?", "still", "stays?", "remains?", "chang\\w*", "mov(?:e|es|ed|ing)", "same", "correct", "right", "ok(?:ay)?", "real", "true", "clear", "low", "high", "small", "big", "tight", "short", "early", "late", "soon", "theek", "sahi", "ठीक", "सही", "includ\\w*", "cover\\w*", "contain\\w*", "max(?:imum)?", "total", "limit", "most", "all", "everything", "enough", "share", "shared?", "private", "secret", "show", "tell", "mention\\w*", "split", "half", "parts?", "pay\\w*", "gst", "tax(?:es)?", "works?", "suits?", "perfect", "great", "good", "fine", "means?", "because", "for", "event", "wedding", "opening", "festival", "important", "matters?", "strict\\w*", "respect", "meet", "stick", "keep", "miss", "exceed", "cross", "go over", "within", "under", "before", "after", "enters?", "comes? from", "has", "have", "in (?:my|our|the) \\S+", "shamil", "sab", "kisi", "zyada", "se", "me[in]*", "शामिल", "सब", "किसी", "ज्यादा", "से", "में", "तक", "के लिए", "lo", "లో", "కలిపి", "అన్ని", "ఎవరికీ", "చెప్ప\\S*", "ఎక్కువ", "దాట\\S*", "కోసం");

/** Only said to have a number: "say 47k for the sake of argument". */
const EXAMPLE = phrase("for (?:the sake of argument|example|instance)", "e\\.?g", "let'?s say", "say \\S*\\d\\S*", "suppos\\w*", "imagin\\w*", "udaharan", "misaal", "maan (?:lo|ke|lijiye|kar)", "उदाहरण", "मान (?:लो|के|लीजिए|लीजिये|कर)", "anukondi", "అనుకోండి", "ఉదాహరణ\\S*");
/** "The blog may be dropped" is open. "I didn't ask you to remove it" and "don't take it out" keep it. */
const MAY_DROP = phrase("(?:may|might|could) (?:have to |need to )?(?:be )?(?:drop\\w*|cancel\\w*|remov\\w*|scrap\\w*|cut|skip\\w*|go)"), NOT_ASKED = phrase("(?:n't|\\w+n't|not|never) (?:ask|asked|want|say|said|mean|tell|told|need)(?: \\S+){0,3} (?:to )?(?:drop|cancel|remove|delete|scrap|lose|take)(?: \\S+){0,3}", "(?:don't|do not|never|not) (?:take|leave) (?:\\S+ ){0,3}(?:out|off|back)");
/** "The date is not negotiable" is firm. */
const FIXED = phrase("(?:not|non|isn't|aren't)[- ]?(?:\\w+ )?(?:negotiable|flexible|moving|changing|going to change|open to change)", "(?:won't|will not|cannot|can't|must not) (?:change|move|slip|shift)", "nahi+n? badl\\w*", "नहीं बदल\\S*", "ma+radu", "మారదు");
/** Taken back. A "don't" in front turns it around: "don't forget the 18th". */
const DROP = word("forget", "scrap(?:ped|ping)?", "scratch", "ignore", "disregard", "cancel(?:led|ed)?", "drop(?:ped|ping)?", "discard(?:ed)?", "withdr[ae]w\\w*", "void", "delete", "remove", "strike", "shelved?", "retract\\w*", "revoked?", "abandon(?:ed)?", "hata(?:o|iye|ye|na)", "हटा(?:ओ|इए|इये|ना|एं)", "te+se(?!si|yaka|yodd)\\w*", "తీసే(?!సి|యక|యొద్దు)\\S*", "తొలగి\\S*", "undo", "dead", "gone", "obsolete", "outdated", "expired", "invalid", "lapsed", "dropping",
  "bh[ou]+l", "chh?o[dr]\\w*", "भूल\\S*", "छोड\\S*", "radd", "रद्द", "कैंस\\S*", "marchipo(?!ka|ku|va)\\w*", "vadil\\w*", "ma+ne[sy]\\w*", "kudara?dh?u", "raddu", "మర్చిపో(?!క|వద్దు)\\S*", "మరిచిపో(?!క|వద్దు)\\S*", "వదిలే\\S*", "మానే\\S*", "కుదరదు", "కుదరట్లేదు", "రద్ద\\S*", "క్యాన్సిల్\\S*", "కాన్సిల్\\S*");
const GONE = phrase("(?:not|n't|\\w+n't) (?:needed|required|wanted|necessary)", "skip(?:ped)?(?! to)", "(?:leave|take|cut) out", "(?:won't|doesn't|didn't|does not|will not|did not) work", "can go(?! (?:up|to|live|ahead|with|for|till|until|as|over|above))", "lose (?:the|that|it)", "not (?:our|my) (?:thing|style)", "not for (?:us|me)", "(?:ab|अब) (?:nahi+n?|नहीं) (?:chah\\w*|चाह\\S*)", "hata (?:do|de|dijiye|dena)", "हटा (?:दो|दें|दीजिए|दीजिये|देना)", "never mind (?:the|that|it|this|my|our)(?: \\S+)?", "(?:is|was|are|were) (?:wrong|incorrect|a mistake|an error)", "by mistake", "mistakenly", "galti se", "गलती से", "porapa+t\\w*", "పొరపాటు\\S*", "(?:is|are|was|that's|it's) (?:now |all )?off(?! (?:white|season))", "out of the question", "ruled out", "khat[a]?m(?! (?:ho|kar))", "(?:खत्म|खतम)(?! (?:हो|कर))", "no longer", "(?:any ?more)", "off the table", "take[sn]? (?:\\S+ ){0,4}?back", "took (?:\\S+ ){0,4}?back", "take (?:\\S+ ){1,3}(?:out|off)", "fell through", "falls? through", "old news", "spoke too (?:early|soon)", "(?:sent|typed) (?:the |it |that )?(?:wrong|by mistake)", "changed? (?:my|our|his|her|their) minds?", "not (?:valid|happening|possible|going to (?:work|happen))", "can(?:no|')t (?:do|make|manage|meet|afford) (?:it|that|this)", "ruled out",
  "nahi+n? rah[aei]", "नहीं रह[ाीे]", "wapas l(?!ag)\\w*", "वापस ल(?!गा)\\S*", "re?h[ae]?ne (?:do|dijiye|de)", "रहने (?:दो|दें|दीजिए|दीजिये)", "nahi+n? (?:ho (?:pa\\w*|sak\\w*|ga)|chalega|chalegi)", "नहीं (?:हो (?:पा\\S*|सक\\S*|गा)|होगा|होगी|चलेग\\S*)", "ab nahi+n?", "अब नहीं", "venakki t\\w*", "వెనక్కి తీ\\S*", "వెనక్కు తీ\\S*", "ika le+du\\w*", "(?:ఇక|ఇప్పుడు) లేదు?\\S*", "ippudu le+du");
/** "No date yet", "don't write any date". */
const BLANK = phrase("(?:leave|keep) (?:\\S+ ){0,3}(?:out|blank|empty|aside|off)", "blank", "kha+li", "खाली", "ఖాళీ\\S*", "kha+l[iy]+(?:ga)?");
const NO_VALUE = phrase("(?:date|tare?e?kh|te+di|तारीख|डेट|తేదీ|డేట్) (?:(?:bhi|भी|abhi|अभी|inka|ఇంకా|em[iu]|ఏమీ) )?(?:nahi+n?|नहीं|le+du|లేదు)$", "no (?:fixed |firm |final |real |set )?(?:date|day|deadline)", "no idea when"), ANY_VALUE = phrase("any (?:fixed |firm |other )?(?:date|day|deadline)", "koi (?:date|tare?e?kh|din)", "कोई (?:तारीख|डेट|दिन)", "e+ date", "e+ te+di", "ఏ (?:తేదీ|డేట్)\\S*"), NO_SUM = phrase("no (?:fixed |firm |final |real |set )?(?:budget|amount|figure|number)", "koi (?:budget|amount)", "कोई (?:बजट|रकम)", "ఏ బడ్జెట్\\S*");
const STANDS = phrase("(?:is|are|was|stays?|still|remains?|now) (?:\\w+ )?(?:fine|ok|okay|good|same|unchanged|on|valid|correct|right)", "works?(?: after all| again| for (?:us|me))?", "stands", "after all", "go(?:ing)? with", "the same", "wahi", "वही", "hi (?:theek|sahi|rakh\\w*)", "ही (?:ठीक|सही|रख\\S*)", "utne hi", "उतने ही", "utna hi", "उतना ही", "ante", "అంతే", "theek hai", "ठीक है", "ok", "okay", "ओके", "ఓకే", "sare", "సరే", "anthe", "అంతే", "ala+ge", "అలాగే", "అదే");

/** "Don't delete it", "cancel mat karna": it stays. A plain "no" before it does not turn it around. */
const KEEPS = word("not", "never", "\\w+n't", "dont", "mat", "मत", "na", "ना", "\\w{3,}[ao]kandi", "\\S+కండి", "వద్దు", "va+dh?dh?u");
const near = (ts: string[], a: RegExp, b: RegExp, far = 3) => ts.some((t, i) => a.test(t) && ts.some((u, j) => i !== j && Math.abs(i - j) <= far && b.test(u)));
/** What one part of a sentence says about the thing in it. */
const YES_WORD = "(?:approvals?|permissions?|sign-?off|consent|clearance|go-?ahead|green light|authori[sz]ation|man[zj]oori|anumati|ija+zat|मंजूरी|अनुमति|इजाजत|परमिशन|सहमति|అనుమతి|పర్మిషన్|అప్రూవల్|ఆమోదం)\\S*";
/** "Needs the trust's approval", "ट्रस्ट की अनुमति चाहिए", "అనుమతి కావాలి": the yes is still to come. */
const NEEDS_YES = phrase(`(?:needs?|requires?|requiring|await\\w*|await|pending|without|until|once|after|get|getting|subject to|wants?) (?:\\S+ ){0,4}${YES_WORD}`, `${YES_WORD} (?:\\S+ ){0,3}(?:needed|required|pending|awaited|cha+h?iy?ey?|chaiye|ba+ki|leni|lena|milni|mile|kavali|ka+va+li|chahiye|raavali|चाहिए|चाहिये|बाकी|लेनी|मिलनी|मिले|పर|पर|కావాలి|రావాలి|తీసుకోవాలి|పెండింగ్)`, "(?:has|have|needs?) to (?:be )?(?:approved?|cleared|okayed|agreed?)", "must (?:be )?(?:approved?|cleared)");
const HAS_YES = phrase(`${YES_WORD} (?:\\S+ ){0,2}(?:received|granted|given|came|done|obtained|mil (?:ga\\w+|chuk\\w+)|aa ga\\w+|de d\\w+|vach\\w*nd\\w*|मिल (?:गई|गयी|चुकी|गया)|आ (?:गई|गयी)|दे दी|వచ్చింది|వచ్చేసింది|ఇచ్చా\\S*|దొరికింది)`, `(?:got|have|has|received|gave|given|obtained) (?:\\S+ ){0,3}${YES_WORD}`, "(?:has|have|had|are|is|were|was|been|both|all|board|trust|boss|committee|team|management|partner|they|he|she|we|i) (?:\\S+ ){0,2}(?:approved|cleared|okayed|sanctioned|agreed)", "man[zj]oo?r (?:hai|hain|ho|kar)\\w*", "मंजूर (?:है|हैं|हो|कर)\\S*", "ఒప్పుకున్నా\\S*", "ఒప్పుకుంది", "ఆమోదించా\\S*");
const needsYes = (s: string) => NEEDS_YES.test(s) && !HAS_YES.test(s);
export const standOf = kept(readStand);
function readStand(part: string): Stand | undefined {
  if (MAY_DROP.test(plain(part))) return "open";
  if (NOT_ASKED.test(plain(part))) return "firm";
  const s = plain(part), ts = tokens(s);
  const kept = (near(ts, KEEPS, DROP, 2) || ts.some((t, i) => DROP.test(t) && /^(?:na+hi+n?|nhi|नहीं|नही)$/u.test(ts[i - 1] ?? "") && /(?:na|ना)$/u.test(t)) || ts.some((t, i) => DROP.test(t) && /^(?:na+hi+n?|nhi|नहीं|नही)$/u.test(ts[i + 1] ?? "") && /^(?:kar|कर)/u.test(ts[i + 2] ?? ""))) && !GONE.test(s);
  if (!kept && (GONE.test(s) || ts.some(t => DROP.test(t))) && !/\bno longer (?:tentative|uncertain|in doubt|a guess)\b/.test(s)) return "gone";
  if (FIXED.test(s)) return "firm";
  if (ts.some(t => NOT_FIRM.test(t)) || near(ts, NOT, FIRM) || near(ts, NOT, BELIEVE, 2) || ts.some(t => DONT_COUNT.test(t)) || ts.some(t => GUESS.test(t)) || WAITS.test(s) || MUST_ASK.test(s) || MAY_MOVE.test(s) || needsYes(s)) return "open";
  if (ts.some(t => FIRM.test(t)) || STANDS.test(s) || kept) return "firm";
}

/* ------------------------------------------------------------- whose it is */

const THING = "(?:projects?|stores?|shops?|clients?|sites?|websites?|apps?|branch(?:es)?|business|compan(?:y|ies)|jobs?|brands?|agenc(?:y|ies)|studios?|firms?|devs?|coders?|programmers?|consultants?|contractors?|suppliers?|parties|party|people|developers?|freelancers?|designers?|vendors?|quotes?|quotations?|estimates?|plans?|phases?|versions?|guys?|person|chats?|orders?|ones?|invoices?|customers?|schools?|budgets?|teams?|work|discussion|years?|times?|months?|outlets?|locations?|places?)";
const RELATIVE = `(?:${PERSON.slice(3, -1)}|cousin|neighbou?r|colleague|employer|jija|jijaji|sa+la|padosi|bava|marid[iy]|rival|competitor|जीजाजी|जीजा|साला|पड़ोसी|पडोसी|బావ|మరిది|ఫ్రెండ్|పక్కింటి|friend)`;
const OTHERS = phrase("market (?:rate|price|value)", "(?:is|are|seems) (?:normal|usual|typical|standard|average)", "(?:bazaa?r|market) (?:me|mein|lo)", "बाजार में", "मार्केट में", "మార్కెట్\\S*", "బజారు\\S*", `(?:an)?other(?: \\S+)? ${THING}`, `(?:a )?(?:different|separate|previous|earlier|past|old|older|former|last|reference) (?:\\S+ )?${THING}(?:'s)?`, "last year(?:'s)?", "some(?:one|body) else(?:'s)?", "(?:his|her|their|theirs)", "competitors?(?:'s)?", "rivals?(?:'s)?", `(?:my |our )?(?:ex-?)?${RELATIVE}(?:'s|s')`,
  "d(?:u|oo)sr[aei](?: \\S+)?", "pichh?l[aei]", "puran[aei]", "kisi aur", "sa+mne wal\\w*", "दूसर[ाेी](?: \\S+)?", "पिछल[ाेी]", "पुरान[ाेी]", "किसी और", "सामने वाल\\S*", `${RELATIVE}\\S*(?: \\S+)? (?:ka|ke|ki|का|के|की) (?!(?:pa+s|taraf|hisab|sa+th|पास|तरफ|हिसाब|साथ))\\S+`,
  "vere", "verey", "pa+th?a", "poyina\\w*", "eduru", "వేరే", "పాత", "పోయిన\\S*", "గత", "ఎదురు\\S*", `${RELATIVE}\\S*(?: \\S+)? \\S*(?:site|shop|boutique|project|di|website|సైట్|షాపు|ప్రాజెక్ట్|బొటిక్|వెబ్సైట్)\\S*`);
/** "A friend told me these cost 45k": hearsay, not what this client can pay. */
const HEARD = new RegExp(`(?<![\\p{L}\\p{M}])(?:friends?|cousin|uncle|aunt|neighbou?rs?|colleague|people|everyone|dost|chacha|padosi|log|दोस्त|चाचा|पडोसी|लोग|friendu?|bava|ఫ్రెండ్|బావ|మామయ్య|అందరూ)(?![\\p{L}\\p{M}]).*(?<![\\p{L}\\p{M}])(?:told|sa(?:y|ys|id)|thinks?|reckons?|heard|bol\\w*|kah\\w*|बोल\\S*|कह\\S*|anna+(?:du|ru)|cheppa+(?:du|ru)|అన్నా\\S*|చెప్పా\\S*)(?![\\p{L}\\p{M}])`, "u");
/** Money somebody has spent or asked for before. It says what it cost, not what this client can pay. */
const SPENT = phrase("(?:paid|charged|charges|charge|spent|spends?|billed|quoted|took|cost|costs|costed|asked for)", "lag(?:te|ta|aye|aya)", "liye th?e", "liya th?a", "kharch (?:ki\\w*|hu\\w*)", "लग(?:ते|ता|ाए|ाया)", "लिए थे", "लिया था", "खर्च (?:कि\\S*|हु\\S*)", "te+suk[ou]n\\w*", "pet+[ae]a?(?:du|ru|dh?u)", "తీసుకున్న\\S*", "పెట్టాడు", "పెట్టారు");
const WE = phrase("i", "we", "us", "our", "my", "me", "i'm", "we're", "i've", "we've", "i'll", "we'll", "main", "mai", "mujhe", "hum", "ham", "hama+r[aei]", "mer[aei]", "मैं", "मुझे", "हम", "हमार[ाेी]", "मेर[ाेी]", "nenu", "memu", "ma+", "na+ku", "manaki", "నేను", "మేము", "మా", "నాకు", "మాకు", "మనకి");
/** "My mother's boutique needs a website": the client asks for this work. */
const ASKS = phrase("needs?", "wants?", "looking for", "website for", "site for", "app for", "logo for", "cha+h?iy?ey?", "banwa\\w*", "banani", "चाहिए", "चाहिये", "बनवा\\S*", "बनानी", "ka+[vw]a+li", "che+ya+li", "కావాలి", "చేయాలి");
/** This work, and no other. */
const THIS = phrase(`this (?:\\S+ )?${THING}`, "mine", "yours", "yaha+n?", "यहां", "यहाँ", "here", "ikkada", "ఇక్కడ", "you(?: a|')re (?:doing|making|building)", "currently", "(?:our|the) current \\S+", "is ba+r", "iske? (?:liye|ka)", "isk[aeio]", "aapk[aeio]", "इस बार", "इसक[ाेी]\\S*", "आपक[ाेी]\\S*", "ee \\S+", "i+ sa+ri", "na+di", "na+dhi", "meeku", "meeru che\\w*", "ఈ \\S+", "నాది", "మీకు", "మీరు చే\\S*", "mera \\S+ (?:wala|wali)", "मेरा \\S+ (?:वाला|वाली)");
const WORK = phrase("web ?sites?", "sites?", "app", "logo", "project", "store", "portfolio", "you", "this", "it", "everything", "all", "वेबसाइट\\S*", "साइट\\S*", "ऐप\\S*", "लोगो\\S*", "वेब साइट", "వెబ్ ?సైట్\\S*", "సైట్\\S*", "యాప్\\S*", "లోగో\\S*"), LIMIT = phrase("budget", "total", "in all", "all in", "max(?:imum)?", "limit", "spend", "afford", "up to", "बजट", "कुल", "తక", "बजट\\S*", "బడ్జెట్\\S*", "మొత్తం");
/** "The 60k was for the painting", "15k photographer ko jayenge", "ఆ 60 వేలు రంగులకి". */
const FOR = phrase("(?:for|to|towards|is|was|are|were) (?:the|my|our|a|an|his|her|their) \\S+"), FOR_END = /(?:(?<![\p{L}\p{M}])(?:ka|ki|ke|का|की|के)\s+(?:th?[aei]|hai|hain|था|थी|थे|है|हैं)|(?<![\p{L}\p{M}])(?:ko|को)\s+(?:ja|de|जा|दे)\S*|(?:\Sకి|[^ంఁ\s]ది|[^ంఁ\s]దే)|కోసం|\s(?:ki|kosam|di))\s*$/u;

/** "Leave the rest": not about what was named. */
const REST = phrase("rest", "everything else", "ba+k[iy](?: sab)?", "बाकी", "migata\\w*", "మిగతా\\S*", "మిగిలిన\\S*");
/** A guess or a "might" on its own needs a word that points back. A "not final yet" does not. */
const loose = (s: string) => tokens(s).some(t => GUESS.test(t)) || MAY_MOVE.test(s) || MAY_DROP.test(s);
const looseOpen = (s: string, noBelief = false) => { const ts = tokens(s); return !(ts.some(t => NOT_FIRM.test(t)) || near(ts, NOT, FIRM) || !noBelief && (near(ts, NOT, BELIEVE, 2) || ts.some(t => DONT_COUNT.test(t))) || WAITS.test(s) || MUST_ASK.test(s)); };
/** "वो इंटीरियर के लिए थे", "aa dabbu interior kosam": the thing it was for comes first. */
/** Somebody who pays has said yes. "6,000 ok" after a quote is an agreed price, and that has its own place. */
const APPROVED = phrase("approv\\w*", "sanction\\w*", "passed", "pass", "signed off", "said yes", "man[zj]oo?r\\w*", "पास", "मंजूर\\S*", "మంజూర\\S*", "అప్రూవ్");
const CAN = phrase("(?:we|i) (?:can|could|will) (?:do|give|spend|pay|manage|go (?:up )?to|stretch to|offer)", "(?:we|i) (?:have|'ve got)", "(?:de|kar) (?:sakt\\w*|payenge|paunga)", "(?:दे|कर) (?:सकत\\S*|पाएंगे|पाऊंगा)", "\\w*(?:galam|galanu)", "\\S*(?:గలం|గలను)", "ivva+lanu\\w*");
const FOR_WORK = phrase("for (?:the |this |our |my )?(?:web ?site|site|app|logo|work|project)", "(?:web ?site|site|app) (?:ke liye|kosam)", "(?:वेबसाइट|साइट|ऐप) के लिए", "(?:వెబ్ ?సైట్|సైట్|యాప్) కోసం"), PLACE = phrase("branch", "shop", "store", "outlet", "wal[aei]", "शाखा", "दुकान", "ब्रांच", "వాల\\S*", "బ్రాంచ్\\S*", "షాపు\\S*", "dukaa?n");
const FOR_LATER = /(?:(?<![\p{L}\p{M}])(?:ka|ki|का|की)\s+(?:hisa+b|kharcha|pais[ae]|rakam|हिसाब|खर्चा|पैस[ाे]|रकम)\s+(?:th?[aei]|hai|था|थी|थे|है|हैं)|\S\s+(?:lekka|లెక్క)|(?<![\p{L}\p{M}])(?:ke liye|के लिए|kosam|కోసం)(?:\s+(?:th?[aei]|hai|hain|था|थी|थे|है|हैं|undi|ఉంది))?|\S(?:కి|కే))\s*$/u;
const NOW_IS = /^\s*(?:now|but now|so now|ab|ippudu|अब|ఇప్పుడు)(?![\p{L}\p{M}])/u, WAS = phrase("was", "were", "th?[aei]", "था", "थी", "थे", "undedi", "ఉండేది", "used to be");
const IF_END = /(?:(?<![\p{L}\p{M}])(?:toh?|तो)|\p{L}\p{M}*(?:i?ste|i?sthe|స్తే|ితే)|^if(?: \S+){1,4})$/u;
/** Words for a day and for money. "The payment date" is neither. */
const DAY_WORD = phrase("(?:date|day|deadline|timeline|launch)s?", "tare?e?kh", "te+di", "te+dhi", "तारीख", "डेट", "डेडलाइन", "తేదీ\\S*", "డేట్\\S*", "డెడ్లైన్\\S*"), SUM_WORD = phrase("budget", "amount", "figure", "(?<!(?:phone|mobile|whatsapp|contact) )number", "price", "money", "sum", "cost", "paisa", "paise", "raka?m", "बजट", "रकम", "पैसा", "पैसे", "राशि", "dabbu\\w*", "బడ్జెట్\\S*", "డబ్బు\\S*", "రేటు", "మొత్తం");
const TOPIC = phrase("(?:phone|mobile|whatsapp) (?:number|call)", "whatsapp", "meeting", "(?:the|a|video|our) call", "मीटिंग", "మీటింగ్\\S*", "payment", "photos?", "pictures?", "images?", "videos?", "colou?rs?", "design\\w*", "logo", "pages?", "text", "content", "domain", "hosting", "names?", "naam", "menu", "address", "language", "fonts?", "theme", "layout", "features?", "products?", "revisions?", "maintenance", "event", "party", "venue", "invoice", "advance\\w*", "deposit", "token", "एडवांस\\S*", "टोकन", "पेमेंट\\S*", "అడ్వాన్స్\\S*", "పేమెంట్\\S*", "డిపాజిట్\\S*", "फोटो", "रंग", "डिजाइन", "नाम", "डोमेन", "होस्टिंग", "पेज", "ఫోటో\\S*", "రంగు\\S*", "డిజైన్", "పేరు", "డొమైన్", "హోస్టింగ్", "పేజీ\\S*", "photo", "rang");
const IT = phrase("that much", "itn[aei]", "इतन\\S*", "antha", "అంత", "that", "this", "it", "it's", "that's", "those", "which", "the thing", "wo", "woh", "vo", "ye", "yeh", "isk[aeo]", "isko", "use", "वो", "वह", "ये", "यह", "इसे", "इसको", "उसे", "aa", "a+ ma+ta", "adi", "idi", "da+n\\w*", "ఆ", "అది", "అదే", "ఇది", "ఈ", "దాన్ని", "దీన్ని"), IDEA = phrase("idea", "plan", "thing", "part", "feature", "one", "wala", "wali", "vala", "baat", "maata", "mata", "आइडिया", "वाला", "वाली", "बात", "ఆలోచన", "మాట\\S*");
/** A word that turns to another feature the client names. */
const names = kept((s: string) => LABELS.filter(([, re]) => re.test(s)).map(([n]) => n));
const ORDINAL = /(?<!\d)(\d{1,2})\s?(?:st|nd|rd|th|ta+re?e?kh|tare?e?kh|तारीख|తేదీ|వ తేదీ)(?![a-z])/iu;

/* --------------------------------------------------------------- the ledger */

export interface Fact { kind: "sum" | "day"; key: string; text: string; at: number; end: number; line: number; /** Not the budget or not the delivery day at all: an advance, a draft. */ aside: boolean; whose: "this" | "other" | "plain" | "for"; stand: Stand | "said"; touched: boolean; /** "We can do 38k", "the 70k is approved", "for the website it is 27k": enough to be the budget without that word. */ able?: boolean; /** "Our Nashik branch": the client's own place, when another place is named too. */ own?: boolean; place?: boolean; /** "38k for the website" */ work?: boolean }
/** Every amount and every day, with whose it is and where it stands after the last word about it. */
export function ledger(text: string): Fact[] {
  if (!/\d/.test(text)) return [];
  const lines = sentences(text), sums = sumsSaid(text), days = settledDays(text), facts: Fact[] = [];
  const allDays = lines.flatMap(l => [...l.s.matchAll(DATE)].map(m => ({ at: l.at + m.index!, end: l.at + m.index! + m[0].length, text: m[0], key: dayKey(m[0])! })));
  let before: { s: string; stand?: Stand; mine: boolean; had: Fact[] } | undefined;
  lines.forEach((l, line) => {
    const asked = text[l.at + l.s.length] === "?", parts = clauses(l);
    parts.forEach((c, nth) => {
      // Nothing was named yet and nothing is named here: there is nothing to say something about.
      if (!facts.length && !/\d/.test(l.s)) { before = undefined; return; }
      const s = plain(c.s), ts = tokens(s), inside = (x: { at: number }) => x.at >= c.at && x.at < c.at + c.s.length, stand = asked ? undefined : standOf(c.s),
        // "Our budget is 38k. Remove chat.": the no is about the chat, not about the amount before it.
        feature = names(c.s).length > 0 || namesThing(c.s);
      const here: Fact[] = [];
      for (const x of sums.filter(inside)) here.push({ kind: "sum", key: String(x.n), text: x.text, at: x.at, end: x.end, line, aside: x.role === "aside" && !NOW_IS.test(s), whose: "plain", stand: "said", touched: false });
      for (const x of allDays.filter(inside)) { const d = days.find(y => y.at === x.at); here.push({ kind: "day", key: x.key, text: x.text, at: x.at, end: x.end, line, aside: d?.role === "step", whose: "plain", stand: "said", touched: false }); }
      // "Budget was 20k, now 24k": the first one is over.
      if (NOW_IS.test(s) && nth > 0 && before && WAS.test(before.s)) for (const k of new Set(here.map(f => f.kind))) for (const f of before.had) if (f.kind === k && !here.some(h => h.key === f.key)) { f.stand = "gone"; f.touched = true; }
      // Whose it is. What stands in the same part decides, then the part right before it ("mine is the cafe, its budget is 33k").
      const whole = s;
      const several = here.length > 1;
      for (const [i, f] of here.entries()) {
        // Two amounts in one part: each has its own words, up to the verb that ends them.
        const s = several ? plain(ownWords(c, here, i)) : whole, other = !ASKS.test(s) && (OTHERS.test(s) || f.kind === "sum" && HEARD.test(s) || SPENT.test(s) && !WE.test(s)), ours = THIS.test(s) && !OTHERS.test(s), purpose = !WORK.test(s) && !LIMIT.test(s) && (FOR.test(s) || FOR_END.test(s));
        if (!asked && other && !(f.kind === "day" && SPENT.test(s) && !OTHERS.test(s))) { f.whose = "other"; f.touched = true; } else if (ours || nth > 0 && before?.mine && !before.had.length) f.whose = "this"; else if (f.kind === "sum" && purpose) f.whose = "for";
        if (f.kind === "sum" && !asked && f.whose !== "other") { f.able = !/(?<![\p{L}\p{M}])(?:paid|sent|transferr?ed|received|deposit\w*|jama|bhej\w*|account|advance|जमा|भेज\S*|खाते|జమ|పంపా\S*)(?![\p{L}\p{M}])/u.test(s) && (CAN.test(s) || stand === "firm" && (APPROVED.test(s) || FIXED.test(s)) || f.whose === "this" || FOR_WORK.test(s)); f.own = /(?<![\p{L}\p{M}])(?:our|my|hama+r[aei]|mer[aei]|हमार[ाेी]|मेर[ाेी]|maa|naa|మా|నా)(?![\p{L}\p{M}])/u.test(s); f.place = PLACE.test(s); f.work = FOR_WORK.test(s); }
      }
      // What is said about something named earlier.
      const find = (kind: Fact["kind"]) => { const xs = facts.filter(f => f.kind === kind && !f.aside && f.whose !== "other"); return xs.length ? [xs[xs.length - 1]] : []; };
      const after = values0(here), values = after, tail = after.length ? plain(c.s.slice(after[after.length - 1].end - c.at)) : "", aboutDay = DAY_WORD.test(s), aboutSum = SUM_WORD.test(s), topic = TOPIC.test(s) || feature || SUM_FOR.test(s) && !WORK.test(s);
      const byMonth = (f: Fact) => f.kind === "day" && plain(f.text).split(/[\s.,]+/).some(w => /^\p{L}[\p{L}\p{M}]{2,}/u.test(w) && ts.includes(w) && !(w === "may" && !/\b(?:the|that|this|in|by) may\b/.test(s)));
      let say = stand, spoke: Fact[] = [];
      // "The 15th is firm but the 42k isn't": the last word is in the part before.
      if (!say && /(?:^|\s)(?:not|isn't|wasn't|aren't|nahi+n?|नहीं|kaadu|kadu|ledu|కాదు|లేదు)\s*$/u.test(s) && before?.stand === "firm") say = "open";
      const none = asked ? [] : [(NO_VALUE.test(s) || BLANK.test(s) && aboutDay || ANY_VALUE.test(s) && ts.some(t => NOT.test(t))) && "day", (NO_SUM.test(s) || BLANK.test(s) && aboutSum) && "sum"].filter(Boolean) as Fact["kind"][];
      if (values.length && !asked && !(nth > 0 && before?.stand === "firm") && (EXAMPLE.test(s) || nth > 0 && before && !before.had.length && EXAMPLE.test(before.s)) && !feature) say = "open";
      if (none.length && !values.length) { for (const k of none) for (const f of find(k)) { f.stand = "gone"; f.touched = true; } }
      else if (say && values.length) {
        // An amount and a day in one part: the word belongs to what it stands next to only when nothing else is there.
        const one = values.length === 1 || values.every(v => v.kind === values[0].kind) ? values : aboutDay && !aboutSum ? values.filter(v => v.kind === "day") : aboutSum && !aboutDay ? values.filter(v => v.kind === "sum") : say === "firm" ? [] : values;
        // "75k and the logo needs approval": that is said about the logo.
        if (!feature && !NEXT_TOPIC.test(tail)) for (const f of one) { f.stand = say; f.touched = say !== "firm"; }
      } else if (say && !topic && !(say === "gone" && nth === 0 && !aboutDay && !aboutSum && !IT.test(s) && ts.length > 3 && !c.s.match(ORDINAL) && !facts.some(byMonth)) && !REST.test(s) && !(say === "open" && nth === 0 && !aboutDay && !aboutSum && !IT.test(s) && looseOpen(s)) && !(TELLS_ONLY(s) && !aboutDay && !aboutSum && !IT.test(s))) {
        const nd = c.s.match(ORDINAL), month: Fact[] = facts.filter(byMonth);
        const byDay = nd ? facts.filter(f => f.kind === "day" && f.key.startsWith(+nd[1] + " ")).slice(-1) : month.slice(-1);
        const last = facts[facts.length - 1], same = byDay.length ? byDay : aboutDay && !aboutSum ? find("day") : aboutSum && !aboutDay ? find("sum") : aboutDay && aboutSum ? [...find("day"), ...find("sum")]
          : last && (line - last.line <= 1 || line - last.line === 2 && text.slice(last.end, c.at).length < 60) && !before!.had.some(f => f.aside) && (before!.had.length || nth > 0 || IT.test(s) || say !== "firm") && !namedSince(text.slice(line > last.line && IT.test(s) ? lines[last.line].at + lines[last.line].s.length : last.end, c.at)) ? nth > 0 && before!.had.length ? before!.had : facts.filter(f => f.line === last.line && !f.aside && f.whose !== "other").filter((f, i, all) => all.findIndex(o => o.kind === f.kind && o.key === f.key) === i) : [];
        // "Forget it" after an amount and a day: nobody can say which of the two.
        spoke = same; const kinds = new Set(same.map(f => f.kind)); for (const f of same) { if (say === "firm") { f.stand = "said"; f.touched = true; } else { f.stand = kinds.size > 1 && say === "gone" ? "open" : say; f.touched = true; } }
      }
      // "50k ballpark, the real number comes on Friday": the amount is still to come.
      if (!asked && !values.length && !topic && TELLS.test(s) && (aboutDay || aboutSum || IT.test(s))) for (const f of aboutDay && !aboutSum ? find("day") : aboutSum ? find("sum") : find(facts[facts.length - 1]?.kind ?? "sum")) if (f.stand !== "gone") { f.stand = "open"; f.touched = true; }
      // "45k if the visa money comes back": it hangs on something.
      if (!asked && (IF.test(s) && !POLITE_IF.test(s) || FUNDED.test(s)) && !topic) for (const f of values.length ? values : /itn|इतन|antha|అంత|that much/u.test(s) ? find("sum") : facts.filter(f => f.line === line && !f.aside)) if (f.stand !== "gone") { f.stand = "open"; f.touched = true; }
      // "If the sponsor agrees, we can spend 30k."
      if (!asked && values.length && nth > 0 && before && !before.had.length && (IF.test(before.s) && !POLITE_IF.test(before.s) || FUNDED.test(before.s)) && !TOPIC.test(before.s)) for (const f of values) if (f.stand !== "gone") { f.stand = "open"; f.touched = true; }
      // "... 47k. If the bank pays.": a condition by itself belongs to what was said just before.
      if (!asked && !values.length && !topic && nth === 0 && parts.length === 1 && IF_END.test(s.trim()) && before) for (const f of before.had) if (f.stand !== "gone" && !f.aside) { f.stand = "open"; f.touched = true; }
      // "Put that figure on ice", "... I'll get back to you": a remark about the value itself that no list explains is a question, never a yes.
      if (!asked && !values.length && !say && !topic && !none.length && POINTS.test(s) && !HARMLESS.test(s) && !ts.some(t => NOT.test(t)) && !OTHERS.test(s) && !THIS.test(s) && !FOR_WORK.test(s)) for (const f of aboutDay && !aboutSum ? find("day") : find("sum")) if (f.stand !== "gone") { f.stand = "open"; f.touched = true; }
      // "55k is for the packaging. Nothing is fixed for the site": then the first one is not the budget.
      if (!asked && !values.length && stand === "open" && WORK.test(s) && !IT.test(s)) for (const f of before?.had ?? []) if (f.whose === "for") { f.whose = "other"; f.touched = true; }
      // "That was for the other store."
      if (!values.length && !asked && !feature && (IT.test(s) || aboutSum || aboutDay) && (OTHERS.test(s) || /^\s*(?:(?:oh|sorry|wait|but)\s+)*(?:that|it|this|those)(?:'s| is| was| were)?\s+(?:meant |only |just )?for\s/.test(s) && !WORK.test(s.replace(/^\s*\S+/, "")) || FOR_LATER.test(s) && !WORK.test(s) && !THIS.test(s))) { const xs = aboutDay && !aboutSum ? find("day") : aboutSum && !aboutDay ? find("sum") : before?.had.slice(-1) ?? []; for (const f of xs) { f.whose = "other"; f.touched = true; } }
      facts.push(...here);
      before = { s, stand, mine: THIS.test(s) && !OTHERS.test(s), had: here.length ? here : spoke.length ? spoke : nth > 0 || ts.length < 3 && nth < parts.length - 1 ? before?.had ?? [] : [] };
    });
  });
  return facts;
}
const VERB_END = /(?<![\p{L}\p{M}])(?:th?[aei]|hai|hain|था|थी|थे|है|हैं|undi|undedi|ఉంది|ఉండేది|and|aur|और)(?![\p{L}\p{M}])/giu;
/** The words that belong to one of several values in the same part. */
const ownWords = (c: { at: number; s: string }, here: { at: number; end: number }[], i: number) => {
  const cut = (a: { end: number }, b: { at: number }) => { const between = c.s.slice(a.end - c.at, b.at - c.at), v = [...between.matchAll(VERB_END)].pop(); return a.end - c.at + (v ? v.index! + v[0].length : between.length); };
  const xs = [...here].sort((a, b) => a.at - b.at), k = xs.indexOf(here[i]); return c.s.slice(k ? cut(xs[k - 1], xs[k]) : 0, k + 1 < xs.length ? cut(xs[k], xs[k + 1]) : c.s.length);
};
const values0 = (here: Fact[]) => here.filter(f => !(f.aside && f.kind === "sum"));
/** "The budget for ads", and "... and the logo ...": another subject. */
const SUM_FOR = phrase("(?:budget|amount|price|cost) (?:for|of) \\S+"), NEXT_TOPIC = new RegExp(`^.*(?<![\\p{L}\\p{M}])(?:and|but|aur|और|mariyu|మరియు)(?![\\p{L}\\p{M}]).*${TOPIC.source}`, "u");
const TELLS_ONLY = (s: string) => TELLS.test(s) && !GONE.test(s) && !WAITS.test(s);
/** Did the client speak about something else in between? */
const namedSince = (between: string) => names(between).length > 0 || TOPIC.test(plain(between));

export type Pick = { is: "one"; fact: Fact; was?: string; /** Nothing was wrong before: only a sum that the rules had not seen. */ fresh?: boolean } | { is: "open"; fact: Fact; why: string } | { is: "gone"; fact: Fact; why: string } | { is: "two"; all: Fact[] } | { is: "none" } | undefined;
/** The last word about each value counts. */
function lastWords(facts: Fact[]): Map<string, Fact> { const last = new Map<string, Fact>(); for (const f of facts) { const old = last.get(f.key); last.set(f.key, old && old.whose === "other" && f.whose === "plain" && f.stand !== "firm" ? old : old && (old.stand === "gone" || old.stand === "open") && f.stand === "said" && f.line === old.line ? old : f); } return last; }

/** What the client took back, or what belongs to somebody else, may not come back because the AI quotes the older words. What is not certain stays a question. */
export function standing(text: string) {
  const last = lastWords(ledger(text).filter(f => !f.aside || f.whose === "other").map(f => ({ ...f, key: f.kind + f.key })));
  return (kind: Fact["kind"], key: string): "out" | "open" | undefined => { const f = last.get(kind + key); return !f ? undefined : f.whose === "other" || f.stand === "gone" ? "out" : f.stand === "open" ? "open" : undefined; };
}

/** Which amount or day counts for this work. Nothing comes back when no word put any of them in doubt: then the rules before this decide. */
export function pickOf(facts: Fact[], kind: Fact["kind"], chosen?: string): Pick {
  const mine = facts.filter(f => f.kind === kind && !f.aside);
  // The rules before took an amount that belongs to somebody else.
  const theirs = !!chosen && facts.some(f => f.kind === kind && f.key === chosen && f.whose === "other") && !mine.some(f => f.key === chosen);
  if (theirs && !mine.length) return { is: "none" };
  if (!mine.length) return;
  const last = lastWords(mine);
  const all = [...last.values()];
  // "Out of 90k, 52k is for interiors and 38k for the website".
  const forWork = all.filter(f => f.work); if (kind === "sum" && all.length > 2 && forWork.length === 1 && forWork[0].stand !== "gone" && forWork[0].stand !== "open") return { is: "one", fact: forWork[0] };
  // "55k total, 15k now and 40k at the end": the parts add up to the whole.
  const whole = kind === "sum" && all.length > 2 && all.every(f => f.whose === "plain") ? all.find(f => 2 * +f.key === all.reduce((n, x) => n + +x.key, 0)) : undefined; if (whole && whole.whose !== "other" && whole.stand !== "gone") return whole.stand === "open" ? undefined : { is: "one", fact: whole };
  // Two of the client's places with an amount each: the one they call "ours" counts.
  const ours = all.filter(f => f.own && f.whose !== "other"); if (kind === "sum" && all.length > 1 && ours.length === 1 && ours[0].stand !== "gone" && ours[0].stand !== "open" && ours[0].place && all.every(f => f === ours[0] || f.place)) return { is: "one", fact: ours[0] };
  // "Even so, keep the 7th": a day that is said again, and for sure.
  if (kind === "day" && !chosen && all.length === 1 && all[0].stand === "firm" && mine.length > 1) return { is: "one", fact: all[0] };
  if (!chosen && all.length === 1 && all[0].whose !== "other" && all[0].stand !== "gone" && all[0].stand !== "open" && (all[0].able || mine.some(f => f !== all[0] && (f.stand === "gone" || f.stand === "open")))) return { is: "one", fact: all[0], fresh: !mine.some(f => f !== all[0]) };
  // "8 October. No, 19 October. No, 8 October is right": said again, and sure this time.
  const again = all.filter(f => f.stand === "firm" && mine.some(o => o.key === f.key && o.at < f.at)); if (kind === "day" && again.length === 1 && all.every(f => f.at <= again[0].at) && all.length > 1) return { is: "one", fact: again[0] };
  const plainOnes = all.filter(f => f.whose !== "for"), drop = all.filter(f => f.whose === "other" || f.stand === "gone" || f.whose === "for" && plainOnes.some(p => p.whose !== "other" && p.stand !== "gone"));
  if (!theirs && !drop.length && !all.some(f => f.stand === "open")) { const own = all.filter(f => f.whose === "this"); return own.length === 1 && all.length > 1 && chosen !== own[0].key && kind === "sum" ? { is: "one", fact: own[0] } : undefined; }
  let live = all.filter(f => !drop.includes(f)); const own = live.filter(f => f.whose === "this"), firm = live.filter(f => f.stand !== "open");
  if (own.length && own.length < live.length) live = own; else if (firm.length && firm.length < live.length) {
    // "By 17 July. By 21 July. We will say which tomorrow": the doubt is about both. A firm one after the doubtful one settles it.
    const doubt = live.filter(f => f.stand === "open"); if (kind === "day" && !firm.some(f => f.touched || f.at > doubt[doubt.length - 1].at)) return { is: "two", all: live }; live = firm;
  }
  // "Around 20k, maybe 25k": two guesses in one breath, not one clear amount.
  if (kind === "sum" && !chosen && live.length === 1 && !live[0].touched && all.some(f => f.stand === "open" && f.line === live[0].line && f.key !== live[0].key)) return;
  if (live.length === 1) return live[0].stand === "open" ? { is: "open", fact: live[0], why: kind === "sum" ? "The amount is not firm yet. Ask for the most they can spend." : "The client is not sure about this day yet. Ask them to confirm it." } : { is: "one", fact: live[0], was: drop.find(f => f.stand === "gone")?.text };
  if (live.length > 1) { const after = live.filter(f => drop.some(d => d.stand === "gone" && d.line <= f.line && d.at < f.at)); return after.length === 1 ? { is: "one", fact: after[0], was: drop.find(f => f.stand === "gone")?.text } : live.some(f => f.key === chosen) ? undefined : { is: "two", all: live }; }
  const gone = drop.filter(f => f.stand === "gone" && f.whose !== "other").pop();
  return gone ? { is: "gone", fact: gone, why: kind === "sum" ? "The client took this amount back and did not name a new one. Ask what they can spend now." : "The client took this day back and did not name a new one. Ask when they need it." } : { is: "none" };
}

/* --------------------------------------------------------- features together */

/** Words that may stand between two features of one list, and behind the name of one. */
const JOIN = /^[\s,&/+]*(?:(?:and|or|aur|or|plus|mariyu|also|the|a|an|our|my|online|और|तथा|व|మరియు|page|pages|section|system|feature|form|part|module|ఇంకా|inka)[\s,&/+]+)*$/iu;
const NAMED = /^\s*(?:page|section|system|feature|module|part)s?(?![\p{L}\p{M}])/iu;
/** Hindi and Telugu close a wish with its verb, often without a full stop. */
const CLOSED = /(?<![\p{L}\p{M}])(?:rakh(?:o|iye|na)|(?:daa?l|lag|laga|jod|kar|bana) ?(?:o|do|dijiye|dena)|cha+h?iy?ey?|chaiye|hata ?(?:o|do|dena)|pett(?:u|andi)|ka+va+li|ka+vali|vad+h?u|teese\w*|रख(?:ो|िए|ना)|(?:डाल|लगा|जोड़|जोड़|कर|बना|हटा) ?(?:ो|ओ|दो|दीजिए|देना)|चाहिए|చేయండి|పెట్టు|పెట్టండి|కావాలి|వద్దు|తీసేయి|తీసేయండి)(?![\p{L}\p{M}])/giu;
const WANTED = phrase("add", "need", "needed", "required", "want", "include", "keep", "build", "enable", "do", "make", "yes", "restore", "bring", "reinstate", "activate", "like", "back", "again", "fine", "ok", "okay", "good", "(?:turn|switch) on", "put (?:it |them |that )?back", "rakh\\w*", "(?:daa?l|lag|laga|jod|bana) ?(?:o|do|dijiye|dena|na)", "cha+h?iy?ey?", "chaiye", "wapas", "phir se", "malli", "pett\\w*", "ka+va+li", "ka+vali", "रख\\S*", "(?:डाल|लगा|जोड|बना)\\S*(?: दो| दीजिए| देना)?", "चाहिए", "वापस", "फिर से", "మళ్ళీ", "మళ్లీ", "unch\\w*", "ఉంచ\\S*", "undali", "ఉండాలి", "పెట్ట\\S*", "కావాలి");
/** "Now it seems we keep the blog" is no clear yes yet. */
const SEEMS = phrase("i (?:think|guess|feel)", "seems?", "maybe", "perhaps", "might", "may", "lag(?:ta|ti) hai", "lag raha", "sha+yad", "लग(?:ता|ती) है", "लग रहा", "शायद", "anipist\\w*", "anukunt\\w*", "అనిపిస్తు\\S*", "అనుకుంటు\\S*", "బహుశా");
const ADVICE = phrase("should (?:i|we)", "do (?:i|we) (?:really |even )?(?:need|want)", "(?:is|are) (?:it|they|these|those) (?:worth|needed|necessary)", "would (?:it|you) (?:help|recommend|suggest)", "do you (?:think|recommend|suggest)", "zaroori hai", "zaroorat hai", "जरूरी है", "जरूरत है", "avasarama+", "అవసరమా");
/** "Put it back", "wapas lagao", "I'd like them after all": what was taken out is wanted again. */
const RESTORE = phrase("(?:put|bring|add|include|want|need|keep|like|have) (?:it|them|that|those|both|these)(?: \\S+)?", "back(?: on| in)?", "after all", "again", "restore", "reinstate", "undo", "wapas", "vapas", "phir se", "dobara", "malli", "mall[iy]", "tirigi", "वापस", "फिर से", "दोबारा", "మళ్ళీ", "మళ్లీ", "తిరిగి");
const BACK_TO = phrase("both", "they", "them", "those", "these", "the two", "dono\\w*", "in dono", "दोनों", "ये दोनों", "rendu\\w*", "rendinti\\w*", "రెండూ", "రెండు", "రెండిం\\S*", "అవి");
const NEGATED = (s: string) => tokens(s).some(t => NOT.test(t)) || /(?:వద్దు|vad+h?u)/u.test(s);
/**
 * One condition, one yes or one no can stand for a whole list: "gallery and booking need approval". And each feature keeps
 * its own last instruction: "skip payments and login, actually enable payments". This looks at groups, in the order they come.
 */
export function together(text: string): { label: string; is: Decision["is"]; at: number; len: number }[] {
  type One = { label: string; at: number; len: number };
  const state = new Map<string, One & { is: Decision["is"]; sure: boolean }>(); let last: One[] = [];
  const put = (g: One[], is: Decision["is"], sure: boolean) => { for (const f of g) state.set(f.label, { ...f, is, sure }); };
  for (const l of sentences(text)) {
    if (l.s.length > 320) { last = []; continue; }
    // "Should I add a blog, a gallery and login?": the client asks for advice, for all of them.
    if (text[l.at + l.s.length] === "?") { const g = found(l); if (g.length > 1 && ADVICE.test(plain(l.s))) put(g.filter(f => !state.has(f.label)), "open", true); last = []; continue; }
    // A sentence without a full stop inside, cut where a verb closes a wish and another feature follows.
    const segs: { at: number; s: string }[] = [];
    for (const c of clauses(l)) { let from = 0; for (const m of c.s.matchAll(CLOSED)) { const end = m.index! + m[0].length; if (names(c.s.slice(from, end)).length && names(c.s.slice(end)).length) { segs.push({ at: c.at + from, s: c.s.slice(from, end) }); from = end; } } segs.push({ at: c.at + from, s: c.s.slice(from) }); }
    // "Gallery, booking and blog need approval": commas inside one list do not end it.
    for (let i = 0; i + 1 < segs.length; i++) if (bareNames(segs[i].s) && names(segs[i + 1].s).length || endsNamed(segs[i].s) && bareNames(segs[i + 1].s)) { segs.splice(i, 2, { at: segs[i].at, s: text.slice(segs[i].at, segs[i + 1].at + segs[i + 1].s.length) }); i--; }
    const heard = segs.map(x => ({ ...x, own: found(x) })), split = heard.filter(x => x.own.length).length > 1;
    for (const x of heard) {
      const s = plain(x.s), other = OTHERS.test(s) || USES.test(x.s) || /\b(?:users?|customers?|visitors?|members?|staff|admins?|patients?|students?)\b/.test(s) || /\d/.test(x.s) && (sumsSaid(x.s).length > 0 || new RegExp(DATE.source, "iu").test(x.s));
      const group = x.own, undone = !group.length && last.length > 0 && RESTORE.test(s) && !NEGATED(s) && last.every(f => state.get(f.label)?.is === "no"), both = BACK_TO.test(s), g = group.length ? group : both && last.length > 1 || undone && last.length === 1 ? last : [];
      // "Take out the gallery and the blog. Put it back": which of the two is a question, and the rules before this ask it.
      if (undone && !g.length) { for (const f of last) state.delete(f.label); continue; }
      if (!g.length || other) { if (group.length) last = group; continue; }
      const joined = group.length < 2 || group.every((f, i) => !i || JOIN.test(text.slice(group[i - 1].at + group[i - 1].len, f.at).replace(NAMED, " ")));
      if (!joined) { last = group; continue; }
      const cond = IF.test(s) && !POLITE_IF.test(s), stand = standOf(x.s), later = LATER.test(s), was = g.map(f => state.get(f.label)), many = g.length > 1;
      if (undone && stand !== "gone" && !cond && !later) put(g, "yes", true);
      else if (!later) {
        if (HAS_YES.test(s) && !NEGATED(s) && !cond) { if (many || was.some(w => w && w.is !== "yes")) put(g, "yes", true); }
        else if (needsYes(s) || cond && many) { put(g, "open", true); }
        else if (stand === "gone" && !cond) put(g, "no", many || /(?:not|n't) (?:needed|required|wanted|necessary)/.test(s));
        else if (NEGATED(s) && !stand && !cond) put(g, "no", false);
        else if (stand === "open" && many && !looseOpen(s, true)) put(g, "open", true);
        else if (SEEMS.test(s)) { for (const f of g) state.delete(f.label); }
        else if (WANTED.test(s) && !NEGATED(s) && !cond && stand !== "open") { if (was.some(w => w && w.is !== "yes") || split && heard.some(o => o !== x && o.own.length > 0 && (IF.test(plain(o.s)) || needsYes(plain(o.s)) || standOf(o.s) === "gone"))) put(g, "yes", true); }
      } else for (const f of g) state.delete(f.label);
      if (group.length) last = group;
    }
  }
  return [...state.values()].filter(x => x.sure).map(({ label, is, at, len }) => ({ label, is, at, len }));
}
/** "Payments and login": in a list with other features, plain "payments" is the online kind. */
const PAYMENTS = /(?<![\p{L}\p{M}])(?:payments?|పేమెంట్స్?|पेमेंट)(?![\p{L}\p{M}])(?!\s+(?:is|was|by|on|before|after|date|terms?|plan|due|will))/iu;
const found = (x: { at: number; s: string }) => LABELS.flatMap(([label, re]) => { const m = x.s.match(re) ?? (label === "Online payments" && !/\b(?:advance|your|my|first|final|last|half|pending|send|sent|make|made)\b/i.test(x.s) ? x.s.match(PAYMENTS) : null); return m ? [{ label, at: x.at + m.index!, len: m[0].length }] : []; }).sort((a, b) => a.at - b.at);
/** "Remove gallery, blog and login": the first part ends with a name, so the list goes on. */
const endsNamed = (s: string) => { const h = found({ at: 0, s }).pop(); return !!h && !/[\p{L}\p{N}]/u.test(s.slice(h.at + h.len).replace(NAMED, "")); };
const bareNames = (s: string) => { let left = s; const xs = found({ at: 0, s }); if (!xs.length) return false; for (const h of xs) left = left.slice(0, h.at) + " ".repeat(h.len) + left.slice(h.at + h.len); return tokens(left).every(t => /^(?:the|a|an|our|my|online|and|also|please|website|site|page)$/i.test(t)); };

const LATER = phrase("later", "future", "next (?:year|month|phase|time|version)", "some ?day", "eventually", "ba+d", "a+ge", "बाद", "आगे", "अगले \\S+", "tarva+t\\w*", "tarwata", "తర్వాత", "తరువాత", "వచ్చే \\S+");
const I_DONT = /^\s*(?:(?:but|and|though)\s+)?(?:i|we)\s+(?:don't|do not|didn't)(?:\s+(?:want|need)\s+(?:it|that|one))?\s*$|^\s*(?:(?:kani|par|lekin|కానీ|पर|लेकिन)\s+)?(?:naaku|naku|maaku|maku|mujhe|hume|hamko|నాకు|మాకు|मुझे|हमें)\s+(?:vad+h?u|oddu|nahi+n?|వద్దు|नहीं)(?:\s+(?:chahiye|चाहिए))?\s*$/u;
const MUST_BE = phrase("avva+li", "అవ్వాలి", "kar sak\\w*", "कर सक\\S*", "cheyagalag\\w*", "చేయగలగ\\S*");
/** "Gallery aur contact form." and "with booking": a bare list is a wish. */
const FILL = new Set("with and please pls needed too page section aur और plus also a an the online photo simple small bhi भी mariyu మరియు kuda కూడా ke saath sath के साथ to tho".split(" "));
export function bareList(text: string): { label: string; at: number; len: number }[] {
  return sentences(text).flatMap(l => { if (text[l.at + l.s.length] === "?") return []; return clauses(l).flatMap(c => {
    const all = names(c.s), s = plain(c.s); if (!all.length || OTHERS.test(s) || standOf(c.s)) return [];
    const at = c.s.search(/\bwith\b/i), behind = /(?:ke sa+th|के साथ)(?:\s+(?:chahiye|चाहिए))?\s*$/iu.test(c.s), site = /(?:web ?site|site|app|वेबसाइट|साइट|ऐप)(?:\s+(?:chahiye|चाहिए))?/iu.exec(c.s);
    const from = at >= 0 && /\b(?:web ?site|site|app|store)\b/i.test(c.s.slice(0, at)) ? at : behind && site ? site.index + site[0].length : 0, part = c.s.slice(from);
    const hits = LABELS.flatMap(([label, re]) => { const m = part.match(re); return m ? [{ label, at: m.index!, len: m[0].length }] : []; }); let left = part; for (const h of hits) left = left.slice(0, h.at) + " ".repeat(h.len) + left.slice(h.at + h.len);
    return hits.length && tokens(plain(left).replace(/chahiye|चाहिए|\bfor \w+/g, "")).every(t => FILL.has(t)) ? hits.map(h => ({ ...h, at: c.at + from + h.at })) : [];
  }); });
}

/** "The booking idea has been shelved", "I would love reviews but my husband is not convinced": the same questions for a feature. */
export function wishes(text: string): Decision[] {
  const out: Decision[] = []; let last: { label: string; at: number; len: number; line: number }[] = [];
  sentences(text).forEach((l, line) => {
    if (text[l.at + l.s.length] === "?" || l.s.length > 320) { last = []; return; }
    clauses(l).forEach((c, nth) => {
      const s = plain(c.s), here = LABELS.flatMap(([label, re]) => { const m = c.s.match(re); return m ? [{ label, at: c.at + m.index!, len: m[0].length, line }] : []; }), stand = here.length || last.length ? standOf(c.s) : undefined;
      if (stand && stand !== "firm" && LATER.test(s)) { last = []; return; }
      // "Don't write the blog" is no doubt about it: that idea is for amounts and days.
      if (stand === "open" && looseOpen(s, true) && !loose(s)) return;
      if (last.length === 1 && !here.length && /^\s*(?:(?:sorry|no|ok|okay|actually)\s+)*(?:keep|leave|put|bring) (?:it|that)(?: (?:in|back))?\s*$/.test(s)) { const l = last[0].label; for (let i = out.length - 1; i >= 0; i--) if (out[i].label === l) out.splice(i, 1); return; }
      if (!here.length && !last.length) return;
      const value = /\d/.test(c.s) && (sumsSaid(c.s).length > 0 || new RegExp(DATE.source, "iu").test(c.s)) || DAY_WORD.test(s) || SUM_WORD.test(s);
      const other = OTHERS.test(s) || REST.test(s) || USES.test(c.s) || /\b(?:can|could|to) cancel\b|\bcancell?ed (?:booking|order|appointment)/.test(s) || here[0]?.label === "Online payments" && !/online|gateway|ऑनलाइन|ఆన్/iu.test(c.s);
      const settle = (f: { label: string; at: number; len: number }, is: Decision["is"], mention: number) => out.push({ label: f.label, is, at: f.at, len: f.len, mention, by: is !== "open" || !looseOpen(s) ? "pending" : "wait" });
      // "My partner wants a blog, I don't". "Booking, yes. Reviews, no."
      if (!here.length && last.length === 1 && nth > 0 && !value && (I_DONT.test(s) || /^\s*no\s*$/.test(s))) { settle(last[0], "no", c.at); last = []; return; }
      if (!here.length && last.length === 1 && nth > 0 && /^\s*yes\s*$/.test(s) || here.length === 1 && !value && !other && !stand && MUST_BE.test(s) && here[0].label === "User accounts") { settle(here[0] ?? last[0], "yes", c.at); return; }
      if (here.length === 1 && stand && stand !== "firm" && !value && !other) settle(here[0], stand === "gone" ? "no" : "open", here[0].at);
      else if (!here.length && last.length === 1 && last[0].line >= line - (nth ? 0 : 1) && stand && stand !== "firm" && !value && !other && !TOPIC.test(s) && !TELLS_ONLY(s) && (nth > 0 || IT.test(s) || IDEA.test(s)) && !(stand === "open" && !nth && !IT.test(s))) settle(last[0], stand === "gone" ? "no" : "open", c.at);
      if (here.length) last = here; else if (value || TOPIC.test(s)) last = [];
    });
  });
  return out;
}

/** "The other shop has a blog": features that are only mentioned as somebody else's. */
export function elsewhere(text: string): { at: number; end: number }[] {
  const parts = sentences(text).flatMap(l => (text[l.at + l.s.length] === "?" ? [] : clauses(l))), out = parts.filter(c => { const s = plain(c.s); return OTHERS.test(s.replace(/\b(?:his|hers?|theirs?)\b/g, "")) && !/\b(?:should|can|could|must|will|able|users?|customers?|visitors?)\b/.test(s) && names(c.s).length > 0 && !ASKS.test(s) && !WE.test(s) && !LIKE.test(s); });
  return out.filter(c => names(c.s).every(n => parts.every(o => out.includes(o) || !names(o.s).includes(n)))).map(c => ({ at: c.at, end: c.at + c.s.length }));
}
const LIKE = phrase("like", "same", "similar", "add", "include", "copy", "jais[aei]", "waisa", "जैस[ाेी]", "वैसा", "la+ga", "la+nti", "లాగా?", "లాంటి\\S*");

/** "The date on my poster is 21 November": this day has its own purpose, and it is not the work. */
export function otherPurpose(text: string, key: string): boolean {
  const at = [...text.matchAll(DATE)].filter(m => dayKey(m[0]) === key); if (!at.length) return false;
  return at.every(m => sentences(text).some(l => m.index! >= l.at && m.index! < l.at + l.s.length && clauses(l).some(c => {
    if (m.index! < c.at || m.index! >= c.at + c.s.length) return false;
    const x = m.index! - c.at, own = (c.s.slice(0, x) + " " + c.s.slice(x + m[0].length)).split(/(?<![\p{L}\p{M}])(?:so|therefore|hence|isliye|is liye|andu\w*|इसलिए|इस लिए|అందుకే|అందుకని)(?![\p{L}\p{M}])/iu)[0];
    return tokens(own).length >= 3 && !WORK_NAME.test(plain(own));
  })));
}
const WORK_NAME = phrase("web ?sites?", "sites?", "app", "logo", "project", "delivery", "deadline", "launch", "live", "ready", "due", "it", "this", "वेबसाइट\\S*", "साइट\\S*", "ऐप\\S*", "వెబ్ ?సైట్\\S*", "సైట్\\S*", "యాప్\\S*");
