/** What a day in a message is for. Only a day that is about the work itself can be the delivery day. */

const E = "(?![\\p{L}\\p{M}])", S = "(?<![\\p{L}\\p{M}])", Z = "[\\u200b-\\u200d]?";
/** Paper, money, talk and care around the work: the client can name a day for each, and none of them is the day the work has to be ready. */
const AROUND = `${S}(?:estimat(?:e|es|ion)|quot(?:e|es|ation|ations)|proposals?|invoices?|bills?|payments?(?!\\s+(?:page|gateway|option|method|link|system))|pay|paying|paid|advance|balance|instal?lments?|meetings?|meet|call|warranty|guarantee|support|maintenance|renew\\w*|expir\\w*|domain|hosting|licen[cs]e|contract|agreement|feedback|reviews?|interview|training|refund|paise|paisa|bhugtan|dabbulu|dabbu`
  + `|एस्टिमेट|एस्टीमेट|कोटेशन|कोटेसन|प्रस्ताव|प्रपोज़ल|प्रपोजल|भुगतान|पेमेंट|इनवॉइस|बिल|मीटिंग|बैठक|वारंटी|सपोर्ट|मेंटेनेंस|डोमेन|होस्टिंग|रिन्यू|एग्रीमेंट|फीडबैक|रिव्यू|पैसे|पैसा`
  + `|ఎస్టిమేట్\\S*|కొటేషన్\\S*|ప్రపోజల్\\S*|చెల్లింపు\\S*|పేమెంట్\\S*|ఇన్${Z}వాయిస్\\S*|బిల్లు\\S*|మీటింగ్\\S*|వారంటీ\\S*|సపోర్ట్\\S*|మెయింటెనెన్స్\\S*|డొమైన్\\S*|హోస్టింగ్\\S*|డబ్బు\\S*|అగ్రిమెంట్\\S*|ఫీడ్${Z}బ్యాక్\\S*)${E}`;
const THE_WORK = `${S}(?:web ?sites?|sites?|apps?|logo|store|project|launch\\w*|live|deliver\\w*|dead ?line|ready|finish\\w*|complet\\w*|hand ?over|design\\w*|videos?|वेबसाइट|साइट|ऐप|लोगो|लॉन्च|लांच|लाइव|डिलीवर\\S*|तैयार|వెబ్${Z}\\s?సైట్\\S*|సైట్\\S*|యాప్\\S*|లోగో\\S*|లాంచ్\\S*|లైవ్|డెలివరీ\\S*|రెడీ|సిద్ధం)${E}`;
/** "Need an estimate for the website by …": the thing that is asked for comes right after the verb. */
const ASKS_FOR = new RegExp(`${S}(?:need|want|send|give|share|get|submit|prepare|mail|email)\\s+(?:(?:me|us)\\s+)?(?:(?:a|an|the|your|some|me|rough|detailed|written|final|first|quick|proper)\\s+)*${AROUND}`, "iu");
const pair = new RegExp(`(?<a>${AROUND})|(?<w>${THE_WORK})`, "giu");
/** Is this day for something around the work? `before` and `after` are the words next to it in the same part of the sentence. The nearest name decides. */
export function aroundWork(before: string, after: string): boolean {
  if (ASKS_FOR.test(before)) return true;
  const names = (s: string) => [...s.matchAll(pair)].map(m => (m.groups!.a ? "a" : "w")), front = names(before), back = names(after);
  // "Launch the payment page", "14 June launch, then support": what is said about the work itself wins behind the day too.
  return front.length ? front[front.length - 1] === "a" && back[0] !== "w" : back[0] === "a";
}

/** "Delivery TBD", "no deadline yet", "kab tak chahiye baad me bataunga": the client says that the delivery day is open. */
const OPEN_DAY = new RegExp([
  "\\b(?:deliver\\w*|dead ?line|due date|launch|timeline|completion|hand ?over|go[- ]live)\\b(?:\\s+(?:date|day))?\\s*(?:[:–-]|is|are|was|to|will be|still|yet|also|remains?|\\s)*(?:tbd|tbc|undecided|open|unknown|not (?:yet )?(?:decided|fixed|set|final\\w*|known|sure|confirmed|settled)|be (?:decided|confirmed|discussed)|decided later)\\b",
  "\\bno (?:deadline|date|delivery date|due date|fixed date|launch date|timeline)\\b[^.?!\\n]{0,24}?\\b(?:yet|fixed|so far|decided|for (?:it|the (?:site|website|app|work)))\\b",
  "(?:\\bnot|n['’]t)\\s+(?:yet\\s+)?(?:fixed|decided|set|finali[sz]ed|settled|know|sure|chosen)\\s+(?:yet\\s+)?(?:when|by when|the (?:date|deadline|delivery)|a (?:date|deadline)|on (?:a|the) (?:date|deadline))\\b",
  "\\b(?:will|['’]ll)\\s+(?:tell|let|confirm|decide|share)\\b[^.?!\\n]{0,20}\\b(?:by when|when|the (?:delivery )?date|the deadline)\\b[^.?!\\n]{0,40}\\b(?:site|website|app|ready|needed?|done|deliver\\w*|deadline|later)\\b",
  "\\bkab (?:tak|chahiye)\\b[^.?!\\n]{0,40}\\b(?:baad|bata\\w*|pata nahi|nahi pata|decide nahi|tay nahi|sochna)\\b", "कब (?:तक|चाहिए)[^.?!।\\n]{0,40}(?:बाद|बता|पता नहीं|नहीं पता|तय नहीं)",
  "\\beppat(?:iki|ilopu|lopu)\\b[^.?!\\n]{0,40}\\b(?:tar[uv]\\w*|chept\\w*|cheppal\\w*|teliya?du|decide)\\b", "ఎప్పటి(?:కి|లోపు|లోగా)[^.?!\\n]{0,40}(?:తర్వాత|తరువాత|చెప్త|చెప్తా|తెలియదు|నిర్ణయించలేదు)",
  "\\b(?:delivery|deadline|date|tareekh|tarikh|tedi)\\s+(?:(?:abhi|inka|tak|hi)\\s+)*(?:decide|tay|fix|final|confirm)\\s+(?:nahi\\w*|ka+(?:le|la)?du|avva?le?du|cheyya?le?du)", "(?:डिलीवरी|डेडलाइन|तारीख|तारीख़)\\s+(?:\\S+\\s+)?(?:तय|फिक्स|फाइनल)\\s+नहीं", "(?:డెలివరీ|డెడ్${Z}?లైన్|తేదీ)\\s+(?:\\S+\\s+)?(?:ఫిక్స్|ఖరారు|ఫైనల్|నిర్ణయం)\\s*(?:కాలేదు|అవ్వలేదు|చేయలేదు|తీసుకోలేదు)",
].join("|").replace("${Z}?", "[\\u200b-\\u200d]?"), "iu");
export const dayOpen = (t: string) => OPEN_DAY.test(t);
/** A day that is plainly the one for the work: "launch 14 June", "site by 14 June". */
const PLAIN = /\b(?:launch\w*|go(?:es|ing)? live|be live|deliver\w*|dead ?line|ready|hand ?over|finish\w*|complet\w*)\b|\b(?:by|before)\b/i;
export const plainlyDue = (part: string) => PLAIN.test(part) && (new RegExp(THE_WORK, "iu").test(part) || /\b(?:it|need\w*|want\w*)\b/i.test(part)) && !aroundWork(part, "");
/** Words that move a day, not a new subject. */
export const MOVES = /\b(?:actually|sorry|make|mak(?:e|ing)|move\w*|shift\w*|push\w*|postpone\w*|prepone\w*|extend\w*|rather|instead|now|change\w*|new|correct\w*|earlier|latest|no|not|or|maybe|final|(?:new|the) (?:date|day))\b/i;
