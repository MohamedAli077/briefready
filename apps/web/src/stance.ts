import type { Requirement } from "./types";

/** Does the client want this now, later, only under a condition, or not at all? Read from the words around each mention. */
export type Stance = "now" | "later" | "only" | "not";
export const LATER_WORDS = /\b(?:later(?!\s+than)|later on|in (?:the )?future|future mein|eventually|some ?day|next (?:phase|version|year|stage)|(?:phase|version|stage) (?:2|two)|second (?:phase|version)|(?:after|once) (?:we|the (?:shop|store|hotel|restaurant|school|clinic|gym|cafe)) (?:open|launch|start|are open|is open)\w*|after (?:the )?(?:opening|launch|first \w+ (?:weeks?|months?)|\w+ months?|\w+ weeks?)|baad (?:mein|me|main)|aage chal\w*|tar[uv]*[vw]?ata|tarwata|taruvatha|tarvatha|not now|abhi na?hi|abhi nahin|ippudu (?:vaddh?u|kadu))\b|बाद में|भविष्य में|अभी नहीं|తర్వాత|తరువాత|ఇప్పుడు వద్దు|భవిష్యత్తులో/i;
const ONLY = /\b(?:only if|if (?:the |our |my |we |it |everything |business |site |website |this |that )?[^.?!\n]{0,40}?(?:budget (?:allows|permits)|allows?|permits?|succeeds?|works? (?:out|well)|goes? well|grows?|possible|is left|have (?:budget|money))|(?:provided|as long as)\b|(?:budget|paise|paisa|time) (?:mein|me|bacha|allow|permit)\w* (?:to|toh|ho to|hua to)|budget (?:lo|la) (?:ayithe|aithe|ayte)|agar budget|(?:if|once|when|provided|agar|jab) (?!(?:(?:the|a|an|any|our|my) )?(?:\w+ )?(?:customers?|users?|buyers?|visitors?|guests?|patients?|students?|parents?|members?|someone|anyone|people|he|she)\b)(?:the |our |my |we |they )?(?:[\w'’]+ ){0,3}?(?:agrees?|approves?|accepts?|says? (?:yes|ok(?:ay)?)|gives? (?:approval|permission)|gets? (?:approv\w*|funding|funded)|comes? through|haan bol\w*|maan (?:gaye|gaya|jaye))|subject to|depend(?:s|ing) on|only (?:after|once|when) (?:the |our |my )?(?:[\w'’]+ ){1,4}?(?:is|are|gets?|has been) (?:done|ready|approved|over|registered|received|completed?|finished))\b|अगर बजट|बजट में हो तो|బడ్జెట్‌?లో అయితే|బడ్జెట్ ఉంటే/i;
/** The same in Hindi and Telugu, in either script: "extra charge lekapothe", "agar paisa nahi lagega toh", "अगर … तो ही". */
const PRICE_WORD = "(?:extra|additional|free|charges?|cost|price|rate|budget|paisa|paise|dabbu\\w*|amount|kharch\\w*|daam)";
const COND_IN = `(?:(?:(?:rs\\.?|₹)\\s?)?\\d[\\d,]*\\s?(?:k|velu|rupees|rupayalu)?(?<!\\s)\\s+(?:lopu|lope|lopala|kante\\s+thakkuva|kante\\s+takkuva|ki)\\s+(?:ayi?the|aithe|ayte|avthe|avute)\\b|\\b(?:agar|yadi)\\b(?!\\s+(?:koi\\s+)?(?:customers?|users?|clients?|log|student\\w*|patient\\w*)\\b)[^.?!।\\n]*?\\b(?:to|toh|tabhi)\\b(?:\\s+hi\\b)?|(?:अगर|यदि)(?!\\s+(?:कोई\\s+)?(?:ग्राहक|कस्टमर|यूज़र))[^.?!।\\n]*?तो(?:\\s*ही)?(?=\\s|$)|\\b${PRICE_WORD}\\b[^.?!,।\\n]{0,30}?\\b(?:lek(?:a|u)?(?:pothe|pothene|unda|unte|untene)|(?:a|ayi|ai|ay)(?:i?the|ithe)(?:ne)?|untene?|unte|perag(?:akunda|akapothe))\\b|(?:అదనపు|ఖర్చు|ఛార్జ|చార్జ|ధర|డబ్బు|బడ్జెట్|ఉచిత|ఫ్రీ|ఎక్స్‌?ట్రా)[^.?!,।\\n]{0,40}?(?:తేనే|తే|ఉంటేనే|ఉంటే|లేకుండా)(?=\\s|$))`;
const COND_ANY = new RegExp(COND_IN, "iu"), COND_LEAD = new RegExp(`^\\s*(?:bhai|sir|anna|please)?\\s*${COND_IN}\\s*`, "iu"), COND_END = new RegExp(`(?<!\\s)\\s+${COND_IN}\\s*$`, "iu");
/** "Unless our editor quits", "if my partner likes it", "sirf tab lagana agar free ho", "nenu cheptene pettu", "तभी लगाना जब मैं कहूँ". */
const USERS = "(?:customers?|users?|buyers?|visitors?|guests?|patients?|students?|parents?|members?|people|someone|anyone|they|he|she|log|grahak|ग्राहक|यूज़र|लोग|కస్టమర్\\S*|యూజర్\\S*)";
const TIED_EN = new RegExp(`\\bunless\\b|\\bprovided\\s+(?:that\\s+)?(?:(?:my|our|the|your)\\s+)?[\\w'’]+\\s+(?:agrees?|approves?|says?|likes?|allows?|is|are|can|has)\\b|\\bif\\s+(?:(?:you|we|i|there)(?:['’]ve|['’]s)?\\s+)?(?:(?:have|get|is|are)\\s+)?(?:(?:the|some|any|enough|extra|spare)\\s+)*(?:time|money|budget)\\b|\\bif\\s+(?!(?:(?:the|a|an|any|our|my)\\s+)?${USERS}\\b)(?:(?:my|our|the|your)\\s+)?(?:[\\w'’]+\\s+){1,2}?(?:likes?|wants?|says?|thinks?|decides?|agrees?|approves?|allows?|signs?|accepts?|(?:is|are)\\s+(?:ok(?:ay)?|fine|happy|free|cheap|possible|easy|not\\s+(?:too\\s+)?(?:much|expensive|costly)))\\b|\\bonly\\s+if\\s+(?!(?:(?:the|a|an|any|our|my)\\s+)?${USERS}\\b)|\\bif\\s+(?:free|possible|cheap|easy)\\b|\\bonly\\s+(?:when|once|अगर|agar)(?![\\p{L}\\p{M}])`, "iu");
const TIED_IN = /\b(?:sirf|only|bas|keval)\s+(?:tab|tabhi|jab|jabhi)\b|\b(?:tabhi|tab\s+hi)\b[^.?!।\n]*\b(?:jab|agar)\b|\b(?:jab|agar)\b[^.?!।\n]*\b(?:tabhi|tab\s+hi)\b|(?:तभी|तब ही|(?:सिर्फ़?|केवल) तब)(?=\s)[^.?!।\n]*(?:जब|अगर)(?=\s)|(?:जब|अगर)(?=\s)[^.?!।\n]*(?:तभी|तब ही)(?=\s)|\b\w{2,}(?:th?ene|itene)\b|\b\w{2,}te\s+(?:ne|matrame|mathrame)\b|\b(?:haan|han|ha|ok(?:ay)?|yes)\s+(?:bol|keh|kah|kar)\w*\s+toh?\b|\b(?:sare|sari|avunu|okay|yes)\s+ante\b|\boppukunte\b|\S(?:తేనే|ఉంటేనే|స్తేనే)(?=[\s,.]|$)|(?:తే|ఉంటే)\s+మాత్రమే/iu;
/** "Time dorikite blog pettandi", "मालिक हाँ बोले तो ब्लॉग लगाना", "నాన్న ఒప్పుకుంటే గ్యాలరీ పెట్టండి": something has to happen first, and then the freelancer adds it. */
const IF_THEN = /\b(?!ante\b|\w*(?:site|white|write|quite|suite|invite|favou?rite|elite|definite|opposite|despite|lite|polite)\b|kite\b|bite\b)\w{3,}(?:ithe|ite|iste|isthe|unte)\s[^.?!।\n]*\b(?:pett|chey|chei|vey|add|include)\w*|(?<!అం)(?:ితే|ిస్తే|ుంటే|ొస్తే)\s[^.?!।\n]*(?:పెట్ట|చేయ|చెయ్య|వేయ|జోడిం|యాడ్)|(?:हाँ|हां|ओके|हो|मिले|बचे|माने|बोले|कहे|आए)\s+(?:[^\s.?!।]+\s+)?तो\s[^.?!।\n]*(?:लगा|जोड़|डाल|बना)|\b(?:bole|kahe|kare|maane|mane|mile|bache|ho)\s+toh?\s[^.?!।\n]*\b(?:laga|jod|daal|dal|add)\w*/iu;
/** "Guests can book unless we are closed", "show it only when a user is signed in": how the site works, not whether it is wanted. */
const RUNS = new RegExp(`(?<![\\p{L}\\p{M}])${USERS}(?![\\p{L}\\p{M}])\\s+(?:\\w+\\s+)?(?:can|could|should|must|may|will|need|have to|login|log in|sign|book|pay|see|get)\\b|\\b(?:show|display|hide|open|send|unlock|allow)\\b`, "iu");
const USER_IF = new RegExp(`\\b(?:if|when|once|unless|jab|agar)\\s+(?:(?:the|a|an|any|our|my)\\s+)?${USERS}\\b`, "iu");
/** Whether the wish at this place depends on something that has not happened yet. */
export function tied(text: string, i: number, len: number): boolean {
  const [a, b] = sentenceAt(text, i), s = text.slice(a, b), m = s.match(TIED_EN) ?? s.match(TIED_IN) ?? s.match(IF_THEN); if (!m) return false;
  if (USER_IF.test(s) || (RUNS.test(s.slice(0, m.index!)) && m.index! > 0)) return false;
  // "Gallery chahiye, login tabhi …": another wish in front of the comma stands on its own.
  const cut = s.slice(i + len - a, Math.max(m.index!, i + len - a)).search(/[,;]\s*(?!\s*(?:but |lekin |par )?(?:only|unless|if|sirf|tabhi|agar|jab)\b)\S+|\s(?:and|but|aur|lekin|और|लेकिन|మరియు|కానీ)\s/i);
  return cut < 0;
}
/**
 * Words that take something of the certainty away: "once", "optional", "can wait", "socha tha", "anukunna". The rules cannot know every
 * way to say no, later or maybe. So a wish next to such a word is asked, and only a wish without one counts as agreed.
 */
export const SHAKY = new RegExp([
  "\\b(?:once|until|when|if)\\s+(?:i|we|our|my|the|you|this|it|there)\\b", "\\b(?:can|could|will|should|may) wait\\b", "\\boptional(?:ly)?\\b", "\\b(?:maybe|might|perhaps|possibly|a maybe|undecided|not sure|unsure|whichever|whether)\\b", "\\bor (?:not|without)\\b", "\\b(?:on the fence|back and forth|torn|debating|iffy|fifty[- ]fifty|50[-/]50|wondering|toying with|still deciding|have(?:n['’]t| not) decided|yet to decide|to be decided|tbd|tentative(?:ly)?|not convinced|not sold|mixed feelings|tempted|open question|pros and cons|two minds|we shall see|leave (?:the |that |out |out the )?(?:\\w+ ){1,2}(?:for|until|till) (?:now|later)|(?:no|have(?:n['’]t| not)(?: got)?(?: the| any)?|don['’]?t have(?: the| any)?) time (?:to|for)|when(?:ever|\\s+you (?:can|get time))|(?:would|is|are) (?:an? |the |it )?(?:\\w+ ){0,3}(?:hard|difficult|costly|expensive|worth|possible)|leaning|can go|has to go|goes(?! (?:live|online|to|in|on|with|under|at|below|above))|a lot of work|a hassle|a pain|sounds? like)\\b",
  "\\b(?:thought (?:of|about)|thinking (?:of|about)|considered|considering|used to (?:want|have)|initially|originally|at first|on hold|hold off|no hurry|not urgent|low priority|not a priority|nice to have|bonus|bad idea|good idea\\?|no longer|any ?more|scrap(?:ped)?|ditch(?:ed)?|scratch|cross(?:ed)? (?:it |that )?(?:out|off)|str(?:ike|uck) (?:it |that )?(?:out|off)|changed (?:my|our) mind|second thoughts?|let['’]?s see|we(?:['’]ll| will) see|(?:drop|leave|forget|skip|remove|cancel) (?:it|that|them)|waste of|too (?:much|expensive|costly|complicated|complex)|overkill|hates?|dislikes?|nobody|no one|(?:was|were) going to|(?:i|we) doubt|nah|nope|in (?:summer|winter|spring|autumn)|what if|subject to|depend(?:s|ing) (?:on|upon)|can['’]?t afford)\\b",
  "\\b(?:tab|tabhi|jab|agar|shayad|socha|sochenge|soch rahe|dekhenge|dekhte|mood|soch\\s?(?:raha|rahi|rahe)|kya (?:fayda|faida|zarurat)|na bhi|bina|bagair|mushkil|mehenga|pehle|warna|varna|chh?od\\w*|rehne)\\b", "\\b(?:anukunn\\w*|anukunt\\w*|unte|aithe|ayithe|chudd?h?am|chuddaam|alochi\\w*|antaru|avasarama|lekunda|enduku|okavela|kudirite|mundu)\\b",
  // A plain "not" that the exact rules did not understand counts too.
  "\\b(?:\\w+n['’]t|not|never|nor|against|hesitant|unconvinced|hmm+|down the (?:line|road)|(?:next|coming) (?:year|month|quarter|season)|some other time|though|although)\\b", "\\b(?:na?hi+n?|nai|kadu|kaadu|ledu|ledhu|cheyaledu|vaddh?u|voddh?u)\\b", "(?<![\\p{L}\\p{M}])(?:नहीं|नही|मत)(?![\\p{L}\\p{M}])", "(?:లేదు|కాదు|వద్దు|లేము)",
  "(?<![\\p{L}\\p{M}])(?:सोचा|सोचेंगे|सोच रह|न भी|बिना|क्या फ़ायदा|क्या फायदा|शायद|अगर|जब|तब|पहले|देखेंगे|छोड़|रहने|वैकल्पिक|ज़रूरत नहीं|जरूरत नहीं)", "(?:లేకుండా|ఆలోచి|ఎందుకు|ఏమంటారు|మీరేమంటారు|అనుకున్నా|అనుకుంటున్నా|చూద్దాం|బహుశా|ఒకవేళ|ముందు|ఉంటే|అయితే|అవసరం లేదు)",
].join("|"), "iu");
/** "Don't forget the form", "I did not ask you to remove the blog", "keep it": a no that means yes. */
const stays = (text: string, i: number, len: number) => { const s = text.slice(...sentenceAt(text, i)); return kept(text, i, len) || KEEP_IT.test(s) || /(?:n['’]?t|\bnot|\bnever)\s+(?:forget|miss|only|just|fail|break|crash)\b/i.test(s); };
/** Such a word stands in the part of the sentence that speaks about this wish. A part that names another wish speaks about that one. */
export function shaky(text: string, i: number, len: number, alone = false): boolean {
  const [a, b] = sentenceAt(text, i), s = text.slice(a, b).replace(/\bbecause\s+(?:nobody|no one)\b/gi, x => " ".repeat(x.length)), at = i - a, parts: [number, number][] = []; if (!SHAKY.test(s)) return false;
  if (stays(text, i, len) || /(?:కస్టమర్|యూజర్|ग्राहक|यूज़र|यूजर|कस्टमर)/u.test(s) || USER_IF.test(s) || RUNS.test(s) || /\b(?:if|when|jab|agar)\s+(?:they|he|she|someone|somebody|order\w*|payment\w*|stock)\b/i.test(s)) return false;
  let from = 0; for (const m of s.matchAll(/[,;:]\s+|\s(?:and|aur|mariyu|और|మరియు)\s|(?<=(?:chahiye|kavali|vaddu|चाहिए|కావాలి|వద్దు))\s+(?!anuk|అనుక)/gi)) { parts.push([from, m.index!]); from = m.index! + m[0].length; } parts.push([from, s.length]);
  const here = parts.findIndex(([x, y]) => at >= x && at <= y), names = (k: number) => !!parts[k] && FEATURES.some(([re]) => re.test(s.slice(...parts[k])));
  let x = here, y = here; if (alone) return here >= 0 && SHAKY.test(s.slice(...parts[here]));
  while (y + 1 < parts.length && !names(y + 1)) y++; while (x > 0 && !names(x - 1)) x--;
  return here >= 0 && SHAKY.test(s.slice(parts[x][0], parts[y][1]));
}
/** What a wish sounds like, in the three languages. A sentence that names a thing without any of this only talks about it. */
const WISHES = new RegExp("\\b(?:with|need\\w*|want\\w*|add\\w*|includ\\w*|must|should|have|has|having|definitely|certainly|for sure|absolutely|(?:would|we['’]?d|i['’]?d|also) like|like to|love|please|pls|plz|required?|requires|essential|important|necessary|make|build|create|put|give|get|set ?up|keep|looking for|allow\\w*|accept\\w*|enable\\w*|integrat\\w*|support\\w*|show\\w*|let|can|could|will|would|able|also|plus|too|yes|sure|ok(?:ay)?|through|via|by|using|use|expect\\w*|features?|pages?|sections?|chah?iy?ey?|chaiye|chahta|chahte|ho(?:na|ni|ne|ga|gi)?|hai|hain|daal\\w*|dal\\w*|lag[aeo]\\w*|rakh\\w*|ban[aeo]\\w*|jod\\w*|kar\\w*|bhi|ka+[vw]a+l\\w*|und\\w*|pett\\w*|chey\\w*|chei\\w*|liye|kuda|tho|chupin\\w*)\\b|(?<![\\p{L}\\p{M}])(?:चाहि|हो|लगा|डाल|जोड़|बना|रख|कर|है|भी)|(?:కావా|కావలె|ఉండా|పెట్ట|చేయ|చెయ్య|చేసు|కూడా|తో|జోడిం|యాడ్|చూపిం)", "iu");
const bare = (s: string) => (s.replace(/\b(?:a|an|the|and|or|of|for|in|on|to|website|site|app|online|user|customer|aur|mariyu)\b/gi, " ").match(/[\p{L}\p{M}]+/gu) ?? []).length;
/** The same for a wish and for what is said about it further on: "Could you add login? Only once we have 100 members." */
export function doubted(text: string, i: number, len: number, label: string): boolean {
  if (stays(text, i, len)) return false;
  if (shaky(text, i, len, !FEATURES.some(f => f[1] === label))) return true;
  const end = sentenceAt(text, i)[1], next = text.slice(end).match(/^[.?!।\s]*([^.?!।\n]+)/), re = FEATURES.find(x => x[1] === label)?.[0];
  const own = text.slice(...sentenceAt(text, i)); if (re && !WISHES.test(own) && !/[:,•\-]/.test(own) && bare(own) > 4) return true;
  if (re && /\?\s*$/.test(text.slice(end, end + 1)) && bare(own) < 4 && next && SHAKY.test(next[1]) && !FEATURES.some(([f]) => f.test(next[1]))) return true;
  if (next && !text.slice(end, end + 3).includes("\n") && /^(?:only|but|though|although|unless|if|or not|maybe|par|lekin|magar|kani|kaani|लेकिन|पर|కానీ)\b/iu.test(next[1]) && !FEATURES.some(([f]) => f.test(next[1])) && !USER_IF.test(next[1]) && !RUNS.test(next[1]) && SHAKY.test(next[1])) return true;
  if (!re) return false;
  // The last thing that is said about it decides.
  const more = [...text.slice(end).matchAll(new RegExp(re.source, re.flags + "g"))], m = more[more.length - 1];
  return !!m && shaky(text, end + m.index!, m[0].length);
}
/** The sentence around a point is a condition written in Hindi or Telugu. */
export const conditional = (text: string, i: number, len: number) => { const [a, b] = sentenceAt(text, i + len - 1); return COND_ANY.test(text.slice(a, b)) || tied(text, i, len); };
/** Where a Hindi or Telugu condition stands in one sentence. */
export function tiedIn(s: string): { text: string; from: number; to: number } | undefined {
  const m = s.match(COND_LEAD) ?? s.match(COND_END); if (!m) return;
  return { text: m[0].trim(), from: m.index!, to: m.index! + m[0].length };
}
const NOT = /\b(?:nobody|no one|none of (?:us|them))\s+(?:needs?|wants?|will (?:use|need)|uses?|asked for)\s+(?:\w+\s+){0,2}$|\b(?:no|without|don'?t (?:need|want)|do not (?:need|want))\s+(?:(?:an?|any|online|user)\s+)?(?:[\w-]+(?:\s+(?:or|nor|and)\s+(?:an?\s+)?|,\s*))+$|\bno\s+(?:(?:online|user|customer|any|need of)\s+)?$|\b(?:(?:don['’]?t|do not|does ?n['’]?t|never)(?!\s+(?:see|find|know|understand|get|mind|forget)\b)|no longer|without|(?:everything|anything|all(?: \w+)?) (?:except|but|apart from)|no need(?: for| of)?|not(?!\s+(?:sure|decided|certain|only|just|forget|miss|leave)\b)|skip|remove|drop|cancel|cross out|scrap|scratch|ditch|leave out|take out(?= (?:the|our|that|this|any|online|blog|log|contact|admin)\b)|get rid of|exclude|(?<!(?:n['’]?t|\bnot|\bnever)\s+)forget(?: about)?)\s+(?:\w+\s+){0,3}$|(?:\bnot|\bnever|n['’]?t)\s+(?:have|need|want)\s+to\s+(?:create|make|open|register|sign|log|set up|build|have|use)\s+(?:\w+\s+){0,3}$/i;
/** "Leave the blog out": the verb stands before the thing and "out" after it. */
/** "Remove online payments and the blog": both go. */
const NOT_BOTH = /\b(?:remove|drop|skip|cancel|delete|take out|get rid of)\s+(?:(?!\b(?:add|keep|need|want|include|put)\b)[^.?!,;\n]){1,40}\s(?:and|or|&)\s+(?:the\s+|our\s+)?$/i;
/** "Nahi chahiye login": the no can also come first. */
const NO_THEN = /(?:^|[,;]\s*)\s*(?:(?:mujhe|humko|hume|naaku|maaku)\s+)?(?:(?:na?hi+n?\s+)*na?hi+n?\s+cha(?:hiye|hie|iye|hye|ie)|va?ddh?u|voddh?u|akkarl?edh?u|नहीं चाहिए|వద్దు)\s+(?:(?:hi|bhi|koi|ye)\s+)*$/i, WANTED = /^\s*(?:page\s+|bhi\s+)?(?:cha(?:hiye|hie|iye|hye|ie)|ka+[vw]a+li+|chahta|चाहिए|కావాలి)/i;
/** "A gallery instead of a blog": the blog is the one that goes. */
export const SWAPPED = /\b(?:instead of|rather than|in place of)\s+(?:(?:a|an|the|any|online|user|our)\s+){0,2}$/i;
/** "Do not add a blog or a contact form", "no blog, contact form or login": the "no" holds for all of them, until another wish begins. */
const NO_LEAD = "\\b(?:don['’]?t|do not|dont|never|no need (?:for|of|to)|without|no)\\s+(?:(?:want|need|require|you|to|us|please|really|have|any|a|an|the)\\s+){0,4}(?:(?:add|include|build|make|put|have|create|give|show|want|need)\\s+)?";
const NO_REST = "(?:(?!\\b(?:add|but|include|want|need|keep|instead|only|just|should|must|will|please|with|then|is|are|we|i|you|remove|delete|drop|wait|forget)\\b)[^.?!;:\\n]){1,90}?";
const NO_OR = new RegExp(NO_LEAD + NO_REST + "\\s(?:or|nor)\\s+(?:(?:a|an|the|any|online|user|customer)\\s+){0,2}$", "i"), NO_COMMA = new RegExp(NO_LEAD + NO_REST + ",\\s*(?:(?:a|an|the|any|online|user|customer)\\s+){0,2}$", "i"), OR_LATER = /^[^.?!;:\n]{0,60}\b(?:or|nor)\s/i;
const NO_AND = new RegExp("\\b(?:don['’]?t|do not|dont)\\s+(?:(?:want|need|you|to|please)\\s+){0,3}(?:add|include|build|make|put|create|want|need)?\\s*" + NO_REST + "\\s(?:and|&)\\s+(?:(?:a|an|the|any|online|user|customer)\\s+){0,2}$", "i");
/** "No gallery": the first thing after the no. */
const NO_FIRST = new RegExp(NO_LEAD + "(?:(?:a|an|the|any|online)\\s+){0,2}$", "i");
export const inNoList = (before: string, after: string) => { const s = before.split(/[.?!\n]/).pop()!.slice(-160); return NO_FIRST.test(s) || NO_OR.test(s) || NO_AND.test(s) || (NO_COMMA.test(s) && OR_LATER.test(after)); };
/** "Blog aur contact form nahi chahiye": in Hindi and Telugu the "no" comes after the last one. */
const JOINED = /^\s*(?:page\s+|section\s+)?(?:(?:aur|ya|mariyu|leda|and|or)\s|(?:और|या|మరియు|లేదా)\s)\s*(?:(?!(?:add|chah?iy?e|chaiye|ka+[vw]a+li+|undali|hai|do|karo|kar|चाहिए|కావాలి|ఉండాలి)(?![a-z]))\S+\s+){1,3}?(?=(?:(?:ki|ka|ko)\s+)?(?:na?hi+n?|nai|mat|va?ddh?u|voddh?u|avasaram|akkar\w*|zarurat|zaroorat|hata\w*|नहीं|मत|వద్దు|అవసరం|అక్కర్లేదు|తీసే)(?![a-z]))/iu;
/** What stands after a list that this word opens. "" when it opens none. */
export const pastList = (after: string) => { const m = after.match(JOINED); return m ? after.slice(m[0].length) : ""; };
const OUT_BEFORE = /(?<!(?:n['’]?t|\bnot|\bnever|\bdont)\s+)\b(?:leav(?:e|ing)|tak(?:e|ing)|keep(?:ing)?|cut(?:ting)?)\s+(?:\w+\s+){0,2}$/i, OUT_AFTER = /^\s*(?:(?:page|section|part|feature|thing)\s+)?out\b(?!\s+(?:there|front))/i;
const NOT_AFTER = /^\s*(?:(?:ki|ka|ke|ko|kuda|wagera|wagerah|wagairah|vagera|vagaira|etc|also|page|feature|option|system|online|abhi|ab|now|for now|right now|ippudu|asalu)\s+){0,3}(?:(?:koi\s+)?(?:zarurat|zaroorat|jarurat|jaroorat|kaam)\s+)?(?:na?hi+n?|nai|mat|hata (?:do|dijiye|dena|de)|hatao|hataiye|nikal (?:do|dijiye|dena)|remove (?:kar|chey)\w*|t(?:ee|i)seyy?(?:andi|i)|rehne do|rehne dijiye|rahne do|chhod do|chod do|vaddh?u|voddh?u|vadu|no(?=\s*(?:$|[.,;!]))|t(?:ee|i)ses(?:i|ey\w*)|(?:pett|chey|vey|ivv)\w*(?:kandi|oddu)|akkarl?edh?u|akkar(?:a|)\s?ledh?u|avasaram\s?ledh?u|not (?:needed|required|necessary)|is not (?:needed|required)|नहीं|मत|వద్దు|అక్కర్లేదు|అవసరం లేదు)(?![a-z])/iu;
/** "We talked about login, but we don't need it anymore." */
const IT_NOT = /\b(?:don'?t|do not|no longer) (?:need|want|require) (?:it|that|this|them)\b|\bnot (?:needed|required|necessary) (?:any ?more|now)\b|\b(?:cancel|drop|remove|skip|leave) (?:it|that|this|them|those|these)\b|\b(?:dropped|cancell?ed|gave up) (?:on )?(?:it|that|this|them)\b|\bforget (?:about )?(?:it|that|this|them)\b|\b(?:it|that|this)(?: is|['’]s) not (?:needed|required|necessary)\b|\bab (?:na?hi+n?) cha(?:hiye|hie|iye|hye|ie)\b|\b(?:ippudu|inka) (?:vaddh?u|akkarledu)\b/i;
/** "Pehle login bola tha, ab hata do", "ippudu teeseyandi", "अब मत लगाना": taken back without naming it again. */
const BACK_OUT = /\bab\s+(?:(?:use|usko|ise|isko|woh|wo|ye|yeh|bhi)\s+)?(?:hata\w*|nikal\w*|mat|cancel|chh?od\w*|rehne (?:do|dijiye)|zarurat na?hi+n?|na?hi+n?)(?![a-z])|\bippudu\s+(?:(?:adi|dani|danni|avi)\s+)?(?:t(?:ee|i)s\w*|avasaram\s?ledh?u|akkarl?edh?u|vaddh?u|cancel|remove)\b|(?<![\p{L}\p{M}])अब\s+(?:(?:उसे|इसे|उसको|इसको|वो|वह|ये|यह)\s+)?(?:हटा|निकाल|मत|नहीं|रहने|कैंसल)|ఇప్పుడు\s+(?:(?:అది|దాన్ని|దానిని)\s+)?(?:తీసే|తీసివే|వద్దు|అవసరం లేదు|అక్కర్లేదు|తొలగిం)|\b(?:drop|remove|skip|cancel|forget|leave)\s+(?:it|that|this)\b/iu;
/** The words that take something back, when they speak about the thing before them and not about another one. */
const takenBack = (rest: string) => { const m = rest.replace(KEEP_ANY, " ").match(BACK_OUT); if (!m) return false; const named = (s: string) => FEATURES.some(([re]) => re.test(s)) || /\bgallery\b|गैलरी|గ్యాలరీ/i.test(s); return !named(rest.slice(0, m.index!)) && !named(rest.slice(m.index! + m[0].length).split(/\s+/).slice(0, 4).join(" ")); };
const V1 = /\b(?:not|don'?t|do not|no)\b[^.?!\n]{0,50}\b(?:in|for) (?:version|phase|stage) (?:one|1)\b/i;
const TAKE = "(?:remov(?:e|ing)|drop(?:ping)?|delet(?:e|ing)|cancel(?:l?ing)?|skip(?:ping)?|leav(?:e|ing) out|tak(?:e|ing) out|get(?:ting)? rid of|exclud(?:e|ing))";
/** "Don't remove", "we never asked you to drop", "can't launch without": the thing in question stays. */
const KEEP = `(?:\\b(?:don'?t|don’t|do not|dont|never|not|no need to|didn'?t|didn’t|should ?n'?t|shouldn’t|must ?n'?t)\\s+(?:(?:want|need|have|you|to|please|ever|really|actually|just|say|ask|tell|mean|that|we|i|should|think)\\s+){0,5}${TAKE}\\b|\\b(?:can'?t|can’t|cannot|won'?t|won’t|not|don'?t|don’t)\\b[^.?!,;\\n]{0,40}\\bwithout\\b|\\b(?:mat|na)\\s+(?:hata\\w*|nikal\\w*)|मत (?:हटा|निकाल)\\S*)`;
const KEEP_BEFORE = new RegExp(KEEP + "(?:\\s+[\\w-]+){0,3}\\s*$", "i"), KEEP_ANY = new RegExp(KEEP, "gi");
const KEEP_AFTER = /^\s*(?:(?:ko|ka|ki|ni|nu|page|section|feature|option)\s+){0,2}(?:(?:mat|na?hi+n?)\s+(?:hata\w*|nikal\w*|remove|delete|cancel)|(?:hata\w*|nikal\w*|remove|delete|cancel)\s+(?:kar\w*\s+)?(?:mat|na?hi+n?)\b|(?:remove|delete|cancel)\s*(?:chey\w*\s*)?(?:vaddh?u|voddh?u|oddu)|(?:remove|delete)\s*cheyy?a?(?:kandi|vaddh?u|voddh?u|ku)|t(?:ee|i)(?:s|y)\w*(?:kandi|vaddh?u|voddh?u)|(?:को\s+)?(?:मत हटा|हटाना मत|हटाओ मत)|(?:ని\s*)?(?:తీసేయకండి|తీసివేయకండి|తీయకండి|తీయొద్దు|తొలగించవద్దు|తొలగించకండి))/iu;
/** Still wanted after all: "remove the blog… no, keep it". */
const KEEP_IT = /\bab\s+(?:cha(?:hiye|hie|iye|hye|ie))\b|\bippudu\s+ka+[vw]a+li+\b|(?<!\S)अब\s+चाहि|ఇప్పుడు\s+కావాలి|\b(?:keep|retain) (?:it|that|this|them)\b(?=\s*(?:$|[.,!?;]|please|as|there|in\b))|\b(?:we|i) (?:still|do) (?:need|want) (?:it|that|this|them)\b|\b(?:it|that|this) (?:should|must|has to) (?:stay|remain)\b/i;
/** True when the words around this mention say that it stays. */
const KEEP_OUT = /(?:n['’]?t|\bnot|\bnever|\bdont)\s+(?:leave|take|cut)\s+(?:\w+\s+){0,2}$/i;
/** "Don't remove the blog or the contact form": both stay, until another wish begins. */
const KEEP_LIST = new RegExp(KEEP + "(?:(?!\\b(?:add|but|remove|delete|drop|cancel|skip|instead|need|want)\\b)[^.?!;\\n]){0,90}(?:,|\\s(?:and|or|nor|&))\\s*(?:(?:the|our|my|a|any)\\s+)?$", "i");
export const kept = (text: string, i: number, len: number) => KEEP_LIST.test(text.slice(Math.max(0, i - 160), i).split(/[.?!\n]/).pop()!) || (KEEP_OUT.test(text.slice(Math.max(0, i - 60), i)) && OUT_AFTER.test(text.slice(i + len, i + len + 30))) || KEEP_BEFORE.test(text.slice(Math.max(0, i - 110), i).split(/[.?!\n]/).pop()!) || KEEP_AFTER.test(text.slice(i + len, i + len + 50));
export const FEATURES: [RegExp, string][] = [
  [/online (?:table )?(?:booking|reservations?)|table (?:booking|reservations?)|\bbooking\b/i, "Online booking"], [/online payments?|pay online|payment gateway|razorpay|\bpayments?\b|पेमेंट|పేమెంట్/i, "Online payments"], [/\bco(?:n[taec]{2,5}|tac?)t form/i, "Contact form"], [/(?<!\b(?:my|our|the art|art|your)\s)\bg[ae]ll?[ae]ry\b(?!\s+(?:owner|business|pages|in [A-Z]))|गैल[रे]री|గ్యాలరీ/i, "Gallery"],
  [/\blog ?in\b|\bsign[- ]?up\b|(?<!\b(?:razorpay|stripe|paytm|paypal|google|gmail|instagram|facebook|bank|developer|play store|hosting|business)\s)\b(?:user |customer )?accounts?\b|लॉगिन|లాగిన్/i, "User accounts"], [/admin (?:panel|dashboard)/i, "Admin dashboard"], [/\bblog\b(?!\s+(?:posts?|articles?))|ब्लॉग|బ్లాగ్/i, "Blog"],
];
const STOP = /[.?!।\n]/;
const REACH = 500; // Nobody writes a longer sentence. Without an end a pasted wall of words would take seconds.
const sentenceAt = (text: string, i: number) => { let a = i, b = i; while (a > 0 && i - a < REACH && !STOP.test(text[a - 1])) a--; while (b < text.length && b - i < REACH && !STOP.test(text[b])) b++; return [a, b] as const; };
/** The sentence right after this one, unless a new message starts there. */
function nextOf(text: string, end: number): [number, number] | undefined {
  const gap = text.slice(end).match(/^[.?!।]*[ \t]*\n?[ \t]*/)?.[0].length ?? 0, at = end + gap;
  if (at >= text.length || /\n\s*\n/.test(text.slice(end, at + 1)) || text[at] === "\n") return;
  const [, b] = sentenceAt(text, at); return b > at ? [at, b] : undefined;
}
/** "Guests can cancel a booking": something the site has to do, not a feature the client drops. */
const THEY_CAN = /\b(?:users?|customers?|guests?|patients?|visitors?|students?|parents?|members?|clients?|people|they|admin)\s+(?:can|could|may|should be able to|must be able to|are able to|to)\s+(?:also\s+)?(?:cancel|remove|delete|skip|drop)(?=\s+(?:a|an|the|their|his|her|online|\S+$)\s*)/gi;
interface Seen { stance: Stance; index: number; len: number; /** Refused first, and wanted again in the same breath. */ back?: boolean }
function stanceOf(text: string, i: number, len: number): Seen {
  const [a, b] = sentenceAt(text, i), before = text.slice(a, i).replace(THEY_CAN, " "), after = text.slice(i + len, b);
  // "Pages now, payments later": only the part around this word counts, unless the condition opens the sentence.
  const cutA = Math.max(before.lastIndexOf(","), before.lastIndexOf(";"), before.search(/\s(?:but|lekin|par|kaani)\s(?!.*\s(?:but|lekin|par|kaani)\s)/i)), cutB = after.search(/[,;]|\s(?:but|lekin|par|kaani)\s/i);
  const from = cutA >= 0 ? a + cutA + 1 : a, to = cutB >= 0 ? i + len + cutB : b, clause = text.slice(from, to), rest = text.slice(to, b), whole = text.slice(a, b), next = nextOf(text, b), then = next ? text.slice(...next) : "";
  const at = (s: number, e: number) => { const lead = text.slice(s, e).length - text.slice(s, e).trimStart().length; return { index: s + lead, len: text.slice(s, e).trim().length }; };
  const alone = then.split(/\s+/).length < 9 && !FEATURES.some(([re]) => re.test(then));
  if (COND_ANY.test(whole) || tied(text, i, len) || (ONLY.test(clause) && !(USER_IF.test(whole) && RUNS.test(whole))) || (/^\s*(?:if|agar)\b/i.test(whole) && ONLY.test(whole))) return { stance: "only", ...at(a, b) };
  const stays = kept(text, i, len), gone = (s: string) => IT_NOT.test(s.replace(KEEP_ANY, " ")) || takenBack(s);
  const swapped = /\breplace\s+(?:(?:the|our|my|a)\s+)?$/i.test(before) && /^\s*(?:page\s+)?(?:with|by)\s+(?!(?:a\s+|the\s+)?(?:new|better|nicer|updated)\b)/i.test(after);
  const no = !stays && (swapped || NOT.test(before.slice(-60)) || (NO_THEN.test(before) && !WANTED.test(after)) || NOT_AFTER.test(after) || NOT_BOTH.test(before) || inNoList(before, after) || (SWAPPED.test(before) && !/pay|razor|stripe/i.test(text.slice(i, i + len))) || (!!pastList(after) && !KEEP_AFTER.test(pastList(after)) && NOT_AFTER.test(pastList(after))) || (OUT_BEFORE.test(before) && OUT_AFTER.test(after)));
  if (no && (KEEP_IT.test(rest) || (alone && KEEP_IT.test(then)))) return { stance: "now", index: i, len, back: true };
  if (LATER_WORDS.test(clause) || (no && LATER_WORDS.test(rest)) || (no && alone && LATER_WORDS.test(then))) return { stance: "later", ...(no && alone && LATER_WORDS.test(then) && !LATER_WORDS.test(whole) ? at(a, next![1]) : at(a, b)) };
  if (V1.test(whole)) return { stance: "not", ...at(a, b) };
  if (no) return { stance: "not", ...at(from, to) };
  // "Blog? No thanks."
  if (text[b] === "?" && whole.trim().split(/\s+/).length < 4 && next && /^(?:no|nope|na?hi+n?|vaddh?u|not (?:needed|now))\b/i.test(then)) return { stance: "not", ...at(a, next[1]) };
  if (gone(rest) || (alone && gone(then))) return { stance: "not", ...at(a, gone(rest) ? b : next![1]) };
  if (alone && LATER_WORDS.test(then) && /\b(?:add|do|include|kar|chey|ched|dekh)\w*/i.test(then)) return { stance: "later", ...at(a, next![1]) };
  return { stance: "now", index: i, len };
}
/** Every mention of one feature, with what is said about it and the sentence it is in. */
export const stancesOf = (text: string, re: RegExp): { stance: Stance; from: number; to: number }[] =>
  [...text.matchAll(new RegExp(re.source, re.flags + "g"))].map(m => { const [from, to] = sentenceAt(text, m.index!); return { stance: stanceOf(text, m.index!, m[0].length).stance, from, to }; });
/** "Eventually we will need an Android application": a wish for later that is not one of the known features. */
const WISH = /\b(?:need|want|add|include|build|make|launch|start|have|introduce)\s+(?:an?\s+|the\s+|some\s+|our\s+)?((?:[A-Za-z][\w-]*\s?){1,5})/i;
const FILLER = /\s*\b(?:provided|only|unless|subject|as long as|later|on|in|the|future|eventually|some ?day|too|also|if|after|when|once|for|to|next|phase|version|two|but|and|maybe|it|this|that|them|everything|more)\b.*$/i;

type Point = Omit<Requirement, "id" | "source">;
/**
 * The last thing said about a feature counts. This returns only what the plain feature list would get wrong:
 * "later" and "only if" wishes, and things the client no longer wants.
 */
export function stances(text: string, skip?: (label: string, at: number, len: number) => boolean): { label: string; stance: Stance; at: number; len?: number; point?: Point }[] {
  const out: { label: string; stance: Stance; at: number; len?: number; point?: Point }[] = [];
  const make = (label: string, s: Seen): Point => ({ category: s.stance === "not" ? "feature" : "decision", text: (s.stance === "later" ? "Later: " : s.stance === "only" ? "Only if: " : "Excluded: ") + (s.stance === "not" ? label.toLowerCase() : label), status: s.stance === "only" ? "Unclear" : "Confirmed", evidence: text.slice(s.index, s.index + s.len), start: s.index, end: s.index + s.len, doubt: s.stance === "only" || undefined,
    why: s.stance === "later" ? "The client wants this later. It is not part of the current price." : s.stance === "only" ? "The client wants this only under a condition. Ask whether to include it now." : "The client says they do not want this. Keep it out of the scope." });
  const covered: [number, number][] = [];
  for (const [re, label] of FEATURES) {
    const all = [...text.matchAll(new RegExp(re.source, re.flags + "g"))].filter(m => !skip?.(label, m.index!, m[0].length)).map(m => ({ i: m.index!, s: stanceOf(text, m.index!, m[0].length) }));
    if (!all.length) continue;
    const end = all[all.length - 1]; covered.push([end.s.index, end.s.index + end.s.len]);
    if (all.some(x => x.s.stance !== "now" || x.s.back)) out.push({ label, stance: end.s.stance, at: end.i, len: end.s.len, point: end.s.stance === "now" ? undefined : make(label, end.s) });
  }
  for (const m of text.matchAll(/[^.?!।\n]+/g)) {
    const s = m[0], a = m.index! + (s.length - s.trimStart().length), len = s.trim().length;
    if (covered.some(([x, y]) => x < a + len && a < y) || !(LATER_WORDS.test(s) || ONLY.test(s)) || /\b(?:pay|send|bhej|call|talk|discuss|advance|meet|reply|deliver)\w*\b/i.test(s)) continue;
    const part = s.replace(/^[^,]*\b(?:if|when|once|after|agar)\b[^,]*,/i, ""), w = (part.match(WISH)?.[1] ?? part.match(/^\s*(?:and\s+|also\s+)?((?:[A-Za-z][\w-]*\s){1,3})(?:in|for)\s+(?:the\s+)?(?:next|second|phase|version|future)\b/i)?.[1])?.replace(FILLER, "").replace(/\s+(?:application|app)$/i, " app").trim();
    if (!w || w.length < 3 || /^(?:kar|karo|karna|karen?ge|karunga|karungi|karwa\w*|kar lenge|de|denge|lenge|jod\w*|ched\w+|chey\w*|pedd?am|pett?\w*|daam)\b/i.test(w) || /^(?:it|this|that|them|to|be|more|time|you|me|us)\b/i.test(w)) continue;
    const seen: Seen = { stance: ONLY.test(s) && !LATER_WORDS.test(s) ? "only" : "later", index: a, len };
    out.push({ label: w, stance: seen.stance, at: a, point: make(w[0].toUpperCase() + w.slice(1), seen) });
  }
  return out;
}
export const NOT_NOW = /^(?:Excluded|Later|Only if):\s*/i;
/** Whether they want it is not decided, so nothing that depends on it is asked yet. */
const UNDECIDED = /^Conflicting wishes:/;
/** Online payments that are wanted now. Payments left out or put off need no gateway. */
/** Booking was turned down or put off, and nothing else asks for it: how it works is no longer a question. */
export const noBooking = (reqs: Requirement[]) => reqs.some(r => NOT_NOW.test(r.text) && /booking|reservation/i.test(r.text)) && !reqs.some(r => !NOT_NOW.test(r.text) && r.status !== "Missing" && r.category !== "objective" && /booking|reservation|appointment/i.test(r.text));
export const wantsPay = (reqs: Requirement[]) => reqs.some(r => /pay/i.test(r.text) && !NOT_NOW.test(r.text) && !UNDECIDED.test(r.text));
