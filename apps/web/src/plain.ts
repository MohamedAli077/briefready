import type { Category, Status } from "./types";

/** Answers people give in passing: who pays for the hosting, which colours, who approves the posts. One sentence settles one point. */
export interface Plain { category: Category; text: string; status: Status; index: number; len: number; why: string; key: string }

/** A no, in English letters or in Hindi and Telugu script. */
const NO = /\b(?:no|not|never|without|avoid|except|do(?:es)?n['’]?t|don['’]?t|won['’]?t|can['’]?t|cannot|haven['’]?t|isn['’]?t|aren['’]?t|dislike|hate|na?hi+n?|nai|mat|va?ddh?u|voddh?u|ledh?u|lekunda|kaa?du)\b|नहीं|नही|(?<![\p{L}\p{M}])(?:मत|ना|बिना|बगैर)(?![\p{L}\p{M}])|వద్దు|ఒద్దు|వొద్దు|కాదు|లేదు|లేకుండా|అక్కర్లేదు/iu;
/** A question, a wish with "maybe", or somebody else's thing does not settle anything. */
const OPEN = /\?|→|\b(?:may ?be|perhaps|not sure|if|unless|whether|should|could|might|depends|discuss|decide|later|competitors?|cousin|friend'?s|instead|same as|like (?:my|their|his|her)|shayad|agar)\b|शायद|अगर|क्या|ఒకవేళ|బహుశా/i;
/** How something was or is now, not how it should become. */
const PAST = /\b(?:old|previous|earlier|former|last|existing|current(?:ly)?|used to|was|were|had|before|competitors?|purana|purani|purane|pehle|patha|paatha|mundu)\b|पुरान|पहले|పాత|ముందు|ఇంతకు/i;
/** A clear wish in this part of the sentence. */
const WANTS = /\b(?:want|needs?|prefer|please|use|keep|go with|make|cha(?:hiye|hie|iye|hye|ie)|chahie|rakho|rakhna|rakhiye|rakh do|kar do|karo|lagao|ka+[vw]a+li+|kaavali|pettandi|pettu|cheyandi|cheyyandi|unchandi)\b|चाहिए|चाहिये|रखो|रखना|रखिए|रखें|कर दो|करो|लगाओ|కావాలి|పెట్టండి|పెట్టు|చేయండి|ఉంచండి/i;
/** Something that has to go: "change the red background". What comes after "to" is wanted. */
const AWAY = /\b(?:change|replace|remove|get rid|hata\w*|badl\w*|badal\w*|marchand\w*|theese\w*)\b|बदल|हटा|మార్చ|తీసే/i, TOWARDS = /\b(?:to|with)\s+(?:an?\s+|the\s+)?(?:new\s+)?$/i;
const PRICE = /\b(?:price|cost|charges?|expensive|quote|how much|kitn[aei]|entha)\b|कितन|ఎంత|कीमत|ధర/i;

/** Where one thought ends and the next one starts. People often write several in one line, without a comma. */
const CUT = /[,;]|\s(?=(?:i|we)\s+(?:want|need|prefer|would like)\s)|\s(?=(?:now|ab|अब|ఇప్పుడు|ippudu|mujhe|मुझे|हमें|మాకు|నాకు|naaku|maaku)\s)|\s(?=not\s+(?:the\s+|an?\s+|any\s+)?(?:(?:old|dark|light)\s+)?(?:white|black|gold|silver|blue|navy|green|red|maroon|pink|purple|orange|yellow|brown|gr[ae]y)\b)|(?<=\s(?:मत|mat)\s+[\p{L}\p{M}]+)\s+|\s(?:and|but|or|so|then|because|aur|lekin|magar|kani|kaani|mariyu|और|लेकिन|मगर|కానీ|మరియు)(?=\s)|\s(?=please\s+[a-z])|(?<=(?<![\p{L}\p{M}])(?:cha(?:hiye|hie|iye|hye|ie)|chahie|ka+[vw]a+li+|kaavali|va?ddh?u|voddh?u|na?hi+n?|चाहिए|चाहिये|नहीं|కావాలి|వద్దు|కాదు))\s+(?!chahi|hai|rakh|चाहि|है|रख)/giu;
/** The thought around one place, as the words before it and the words after it. */
function thought(t: string, at: number, len: number) {
  let a = 0, b = t.length;
  for (const m of t.matchAll(CUT)) { const end = m.index! + m[0].length; if (end <= at) a = end; else if (m.index! >= at + len) { b = m.index!; break; } }
  return { before: t.slice(a, at), after: t.slice(at + len, b), all: t.slice(a, b), last: b === t.length, first: a === 0 };
}

/** The colours people name, in English, Hindi and Telugu. The brief shows them in English, and the client's words stay as the quote. */
const NAMED: [string, string][] = [["blue", "neel[aei]|nil[aei]|neelam|neeli|नील[ाेी]|ब्लू|నీలం|నీలి|నీల|బ్లూ"], ["green", "har[aei]|a?akupach+a|pach+a|हर[ाेी]|ग्रीन|ఆకుపచ్చ|పచ్చ|గ్రీన్"], ["red", "laa?l|y?erupu|erra|लाल|रेड|ఎరుపు|ఎర్ర|ఎర్రటి|రెడ్"], ["yellow", "peel[aei]|pil[aei]|pasupu|पील[ाेी]|येलो|పసుపు|ఎల్లో"],
  ["white", "safed|safaid|t(?:h)?elupu|tella|सफेद|सफ़ेद|व्हाइट|वाइट|తెలుపు|తెల్ల|తెల్లని|వైట్"], ["black", "kaa?l[aei]|nalupu|nalla|काल[ाेी]|ब्लैक|నలుపు|నల్ల|నల్లని|బ్లాక్"], ["pink", "gulabi|गुलाबी|पिंक|గులాబీ|గులాబి|పింక్"], ["gold", "sune?hr[aei]|bangaru|सुनहर[ाेी]|गोल्डन|गोल्ड|బంగారు|గోల్డెన్|గోల్డ్"], ["orange", "narangi|नारंगी|ऑरेंज|నారింజ|ఆరెంజ్"], ["purple", "baingani|jamuni|बैंगनी|जामुनी|पर्पल|ఊదా|పర్పుల్"], ["brown", "bhur[aei]|भूर[ाेी]|ब्राउन|గోధుమ|బ్రౌన్"]];
const EDGE = "(?<![\\p{L}\\p{M}])", STOP = "(?![\\p{L}\\p{M}])";
const COLOUR = `(?:white|black|gold(?:en)?|silver|blue|navy|green|mint|red|maroon|pink|purple|violet|orange|yellow|brown|beige|cream|gr[ae]y|teal|turquoise|peach|lavender|${NAMED.map(x => x[1]).join("|")})`, SHADE = "(?:(?:earthy|muted|bottle|soft|light|dark|pale|deep|bright|warm|royal|olive|sky|pastel|forest|navy|midnight|halka|gehra|हल्का|गहरा|లేత|ముదురు)\\s+)?";
const SEVERAL = `${EDGE}${SHADE}${COLOUR}(?:(?:\\s*(?:,|&|(?:and|with|aur|mariyu|और|మరియు)(?=\\s))\\s*|\\s+)${SHADE}${COLOUR}){0,3}${STOP}`;
const LOOK = "(?:(?:colou?rs?|theme|background|design|look|shades?|palette|rang(?:u|ulu)?)(?![a-z])|रंग|कलर|बैकग्राउंड|बैकग्राउन्ड|थीम|डिज़ाइन|डिजाइन|రంగు|కలర్|బ్యాక్\u200c?గ్రౌండ్|థీమ్|డిజైన్)";
const COLOURS = new RegExp(`${SEVERAL}(?=\\s+${LOOK}(?!\\S*\\s+(?:की|के|का|ki|ke|ka)\\s))|(?<=(?:\\bcolou?rs?|\\brang(?:u|ulu)?|${EDGE}(?:रंग|कलर|రంగులు|రంగు|కలర్స్|కలర్))\\s*(?:are|is|:|will be|should be|के लिए)?\\s*)${SEVERAL}(?!\\s*(?:,|and|&)\\s*(?:colou?r|[a-z]+wood)\\b)|(?<=\\buse\\s+(?:only\\s+)?)${SEVERAL}(?=\\s*(?:$|[.,;!\\n]))|${EDGE}(?:y?erupu|neelam|t(?:h)?elupu|nalupu|a?akupach+a|ఎరుపు|నీలం|తెలుపు|నలుపు|ఆకుపచ్చ)${STOP}(?=\\s+(?:ka+[vw]a+li+|kaavali|కావాలి))`, "giu");
const NAMES = NAMED.map(([en, re]): [string, RegExp] => [en, new RegExp(`${EDGE}(?:${re})${STOP}`, "giu")]);
const english = (q: string) => NAMES.reduce((s, [en, re]) => s.replace(re, en), q).replace(/\s(?:aur|mariyu|और|మరియు)\s/gi, " and ").replace(/हल्का|halka|లేత/gi, "light").replace(/गहरा|gehra|ముదురు/gi, "dark").toLowerCase().replace(/\b(white|black|green|blue|red|yellow|pink|gold|orange|purple|brown)\s+(?=(?:white|black|green|blue|red|yellow|pink|gold|orange|purple|brown)\b)/g, "$1 and ");

export function plainFinds(text: string, type: string): Plain[] {
  const out: Plain[] = [];
  for (const s of text.matchAll(/[^.?!।\n]+[?!]?/g)) {
    const t = s[0], asks = t.endsWith("?"); if (OPEN.test(asks ? t.slice(0, -1) : t)) continue;
    // "I want a blue theme, how much is it?": only the last part is the question.
    const open = (x: { last: boolean }) => asks && (x.last || /^\W*(?:can|will|would|is|are|do|does|did|shall|what|which|who|how|when|where|why|kya|क्या)\b/i.test(t));
    const no = NO.test(t);
    const put = (m: { 0: string; index?: number } | null, category: Category, label: string | ((q: string) => string), key: string, why: string, status: Status = "Confirmed") => { if (m) out.push({ category, text: typeof label === "string" ? label : label(m[0].trim()), status, index: s.index! + m.index!, len: m[0].length, why, key }); };
    /** The match, when its own part of the sentence has no "no" and is not the question. */
    const fine = (m: RegExpMatchArray | null) => { if (!m) return null; const x = thought(t, m.index!, m[0].length); return NO.test(x.all) || open(x) ? null : m; };

    // "Red background नहीं, blue background चाहिए": each part is read by itself. With a "no" in the sentence, only a part with a clear wish counts.
    if (!["content", "ml"].includes(type)) { const named: RegExpMatchArray[] = [];
    for (const m of t.matchAll(COLOURS)) {
      const x = thought(t, m.index!, m[0].length), wants = WANTS.test(x.all);
      if (open(x) || NO.test(x.before) || NO.test(x.after.replace(/\b(?:without|avoid|except|no)\b.*$/i, "")) || (no && !wants) || (PAST.test(x.all) && !wants)) continue;
      if ((AWAY.test(x.before) && !TOWARDS.test(x.before)) || (AWAY.test(x.after) && !/^\s*\S+\s+(?:से|se)?\s*$/i.test(x.after) && !TOWARDS.test(x.before))) continue;
      if (PRICE.test(x.before) || (PRICE.test(x.after) && !wants)) continue;
      if (/\b(?:sell\w*|sold|stock\w*|bechte|bechna|ammu\w*|ammutha\w*)\b|बेच|అమ్మ/i.test(x.before)) continue; // the goods, not the website
      named.push(m);
    }
    // "White colour, gold colour": both, unless a colour in between was turned down.
    const [m, z] = [named[0], named[named.length - 1]], all = m && !no ? { 0: t.slice(m.index!, z.index! + z[0].length), index: m.index } : z;
    put(all ?? null, "design", () => "Colours: " + (no ? [z] : named).map(x => english(x[0].trim())).join(", "), "design", "The client names the colours.");
    }

    const host = t.match(/\b(i|we|you)(?:['’](?:ll|ve))?\s+(?:(?:already|will|can|have|also|please)\s+)*(have|own|got|get|buy|bought|purchased?|pay for|paid for|arranged?|take care of|manage)\s+(?:(?:the|a|an|my|our|own|both|web|good|new|active|already|also|for)\s+){0,4}(?:hosting|domain)\b(?: name)?(?:\s*(?:,|and|&|aur|\+)\s*(?:the |a |my |our )?(?:hosting|domain)(?: name)?\b)?(?:\s+already)?/i), near = host && thought(t, host.index!, host[0].length);
    // A question or a problem about the hosting settles nothing. "Tell me which password to share" is about something else.
    const stuck = near && (/\b(?:expir\w*|lost|no access)\b|(?<!\b(?:payments?|design|mobile|speed|log ?in|site|website|other)\s)\b(?:problems?|issues?|trouble)\b/i.test(t) || /\b(?:ask|who|which|what|how|had|used to)\b/i.test(near.before) || /^\s*(?:related\s+)?(?:questions?|doubts?)\b|\bin mind\b/i.test(near.after) || NO.test(near.all) || open(near));
    if (host && !stuck && !(/^you/i.test(host[1]) && /^(?:have|own|got|bought|paid)/i.test(host[2]))) {
      const both = /hosting/i.test(host[0]) && /domain/i.test(host[0]), theirs = !/^you/i.test(host[0]), one = /hosting/i.test(host[0]) ? "hosting" : "domain name";
      // "I will buy the domain and you will arrange hosting": both are settled, by two people.
      const rest = t.slice(host.index! + host[0].length).match(/^\s*(?:,|and|but|&)?\s*(?:and\s+)?(i|we|you)(?:['’]ll|\s+will|\s+can|\s+must|\s+please)?\s+(?:have|get|buy|purchase|pay for|arrange|take care of|manage|handle|provide)\s+(?:(?:the|a|my|our|your)\s+)?(hosting|domain)\b/i);
      if (!both && rest && rest[2].toLowerCase() !== one.split(" ")[0]) { const other = /^you/i.test(rest[1]) ? "you arrange it" : "the client", first = theirs ? "the client" : "you arrange it"; put({ 0: host[0] + rest[0], index: host.index }, "decision", one === "hosting" ? `Hosting: ${first}. Domain: ${other}` : `Domain: ${first}. Hosting: ${other}`, "hosting", "The client says who takes care of which one."); }
      else if (!both) put(host, "decision", `Only the ${one} is settled`, "hosting", `The client says who has the ${one}. Ask about the ${one === "hosting" ? "domain name" : "hosting"} too.`, "Unclear");
      else put(host, theirs ? "responsibility" : "decision", theirs ? "Client responsibility: hosting and domain" : "Hosting and domain: you arrange them", "hosting", theirs ? "The client has them or gets them." : "The client asks you to arrange them. Agree on who pays.");
    }
    // "White and pink.": two colours and nothing else.
    if (!["content", "ml"].includes(type) && !out.some(x => x.key === "design" && x.index >= s.index!)) { const m = t.match(new RegExp(`^\\s*(${SEVERAL})\\s*$`, "iu")); if (m && /[\s,&]/.test(m[1].trim()) && english(m[1]).match(/\band\b|,|&/)) put({ 0: m[1], index: m[0].indexOf(m[1]) }, "design", () => "Colours: " + english(m[1].trim()), "design", "The client names the colours."); }
    // "Domain mera hai, hosting tum dekh lo": each has its own person.
    { const bits = [...t.matchAll(/[^,;]+/g)].flatMap(x => { const w = x[0], d = /\bdomain\b|डोमेन|డొమైన్/iu.test(w), h = /\bhosting\b|होस्टिंग|హోస్టింగ్/iu.test(w); if (d === h) return []; const me = /\b(?:mer[aei]|hamar[aei]|main|mai|hum|nenu|memu|naa?|maa?|naad[ie]|maad[ie])\b|मेर|हमार|मैं|नేను|నా |మా |నేను|మేము|\b(?:we|i|my|our)\b/iu.test(w), you = /\bplease\s+(?:arrange|get|buy|handle|manage|take care|provide)|^\s*(?:and\s+|but\s+)?(?:you|arrange|get|buy|handle)\b|\b(?:tum|tu|aap|tumhar\w*|aapk\w*|meeru|meere|nuvvu|nuvve)\b|तुम|आप|మీరు|నువ్వు/iu.test(w); return me === you ? [] : [{ what: d ? "Domain" : "Hosting", me, at: x.index!, w }]; });
      if (bits.length === 2 && bits[0].what !== bits[1].what && !NO.test(t) && !asks) { for (let i = out.length - 1; i >= 0; i--) if (out[i].key === "hosting") out.splice(i, 1); const d = bits.find(b => b.what === "Domain")!, h = bits.find(b => b.what === "Hosting")!, who = (x: { me: boolean }) => (x.me ? "the client" : "you arrange it"); if (d.me && h.me) put({ 0: t.trim(), index: t.length - t.trimStart().length }, "responsibility", "Client responsibility: hosting and domain", "hosting", "The client has them or gets them."); else put({ 0: t.trim(), index: t.length - t.trimStart().length }, "decision", `Domain: ${who(d)}. Hosting: ${who(h)}`, "hosting", "The client says who takes care of which one."); } }
    // "Domain aur hosting bhi mera", "डोमेन और होस्टिंग मेरे जिम्मे", "I own the domain and will handle hosting": both, in any order.
    const HD = "(?:web\\s*)?(?:hosting|domain(?:\\s+name)?|होस्टिंग|डोमेन|డొమైన్|హోస్టింగ్)", mine = fine(t.match(new RegExp(`${HD}\\s*(?:,|&|\\+|and|aur|mariyu|और|व|మరియు)?\\s*${HD}\\s+(?:(?:bhi|dono|donon|kuda|rendu|both|भी|दोनों|కూడా|రెండూ|రెండు)\\s+)*(?:(?:(?:all|both|will|would)\\s+)*comes?\\s+from\\s+(?:me|us|(?:my|our)\\s+(?:side|end))|(?:is|are)\\s+(?:on (?:me|us)|mine|ours|with (?:me|us)|my (?:side|job|responsibility))|(?:mer[aei]|hamar[aei]|main|mai|hum|nenu|memu|naave|naavi|naadi|naade|maave|maavi|naa daggara|maa daggara)\\b|(?:मेर[ेाी]|हमार[ेाी]|मैं|हम)(?![\\p{L}\\p{M}])|(?:నావే|నావి|నాదే|నాది|మావే|మావి|నేను|మేము|నా దగ్గర|మా దగ్గర))`, "iu"))
      ?? t.match(/\b(?:i|we)\s+(?:already\s+)?(?:own|have|bought|got)\s+(?:the\s+|a\s+|my\s+|our\s+)?domain(?:\s+name)?\s+(?:and|&)\s+(?:(?:i|we)\s*)?(?:['’]ll\s+|will\s+|can\s+)?(?:handle|manage|arrange|buy|pay for|take care of|get)\s+(?:the\s+|my\s+|our\s+)?hosting\b/i));
    if (mine && /host|होस्ट|హోస్ట/iu.test(mine[0]) && /domain|डोमेन|డొమైన్/iu.test(mine[0])) { for (let i = out.length - 1; i >= 0; i--) if (out[i].key === "hosting") out.splice(i, 1); put(mine, "responsibility", "Client responsibility: hosting and domain", "hosting", "The client has them or gets them."); }
    // "Domain hosting anni meere chudandi": both, by the freelancer.
    const yours = !mine && fine(t.match(new RegExp(`${HD}\\s*(?:,|&|\\+|and|aur|mariyu|और|మరియు)?\\s*${HD}\\s+(?:(?:bhi|dono|donon|sab|kuda|rendu|anni|both|भी|दोनों|सब|కూడా|రెండూ|అన్నీ)\\s+)*(?:(?:aap|tum|meer[ue]|nuvv[ue])\\b|(?:आप|तुम)(?![\\p{L}\\p{M}])|మీరే|మీరు|నువ్వే|నువ్వు)`, "iu")));
    if (yours && /host|होस्ट|హోస్ట/iu.test(yours[0]) && /domain|डोमेन|డొమైన్/iu.test(yours[0]) && !out.some(x => x.key === "hosting")) put(yours, "decision", "Hosting and domain: you arrange them", "hosting", "The client asks you to arrange them. Agree on who pays.");
    // "Photos and copy are on me"
    const listed = fine(t.match(/\b((?:the\s+)?(?:photos?|pictures?|pics|images?|copy|text|content|words|videos?|logo)(?:\s*(?:,|and|&)\s*(?:the\s+)?(?:photos?|pictures?|pics|images?|copy|text|content|words|videos?|logo)){0,3})(?=(?:\s*(?:,|and|&)\s*(?:the\s+)?(?:hosting|domain))*\s+(?:(?:all|both|will|would)\s+)*comes?\s+from\s+(?:me|us|(?:my|our)\s+(?:side|end))\b)/i));
    const stuff = listed ?? fine(t.match(/\b((?:the\s+)?(?:photos?|pictures?|pics|images?|copy|text|content|words|videos?|logo)(?:\s*(?:,|and|&)\s*(?:the\s+)?(?:photos?|pictures?|pics|images?|copy|text|content|words|videos?|logo)){0,3})\s+(?:(?:is|are|will be)\s+(?:on|from)\s+(?:me|us)|(?:is|are)\s+my\s+(?:job|responsibility|side))\b/i));
    put(stuff, "responsibility", () => "Client responsibility: " + stuff![1], "content", "Responsibility is assigned explicitly.");
    if (type === "marketing") {
      const ads = "(?:ads|ad (?:spend|budget|costs?|money)|advert\\w+)", theirs = fine(t.match(new RegExp(`\\b(?:i|we)(?:\\s+will|['’]ll)?\\s+pay\\s+(?:for\\s+)?(?:the\\s+|all\\s+(?:the\\s+)?)?${ads}\\b[^,;]{0,20}|\\b${ads}\\s+(?:is|are|will be)\\s+paid by (?:me|us)\\b`, "i")));
      // "We pay for ads from your monthly fee": then the fee is not all for the work.
      const within = theirs && /\b(?:from|out of|within|inside|included in|part of|using)\s+(?:your|the|my|our|this|that|same)\s+(?:\w+\s+){0,2}(?:fees?|budget|price|charges?|payment|amount|package|retainer)\b/i.test(t);
      // "₹30,000 per month including ₹6,000 for ads": then the amount is known as well.
      const share = text.match(/\b(?:including|incl\.?|of which|out of which)\s+((?:₹|rs\.?\s?|\$)?\s?\d[\d,]*k?)\s+(?:is\s+)?(?:(?:for|on|as|of)\s+)?(?:the\s+)?(?:ads?|advert\w+)\b/i);
      if (share && s.index! <= share.index! && share.index! < s.index! + t.length) { out.splice(0, out.length, ...out.filter(x => x.key !== "adbudget")); put({ 0: share[0], index: share.index! - s.index! }, "constraint", `Ad spend: ${share[1].trim()}, included in the price`, "adbudget", "The ads are paid out of the whole amount. The rest is for your work."); }
      else if (within) put(theirs, "constraint", "Ad spend comes out of your fee, amount not agreed", "adbudget", "The client wants to pay the ads from the same money. Agree how much is for the ads and how much is for your work.", "Unclear");
      else put(theirs, "constraint", "Ad spend: paid by the client, separate from your fee", "adbudget", "The client pays for the ads. Ask for the amount when you need it.");
      if (!theirs) put(fine(t.match(new RegExp(`\\b${ads}\\s+(?:is|are|will be)\\s+(?:separate|extra|on top)\\b`, "i"))), "constraint", "Ad spend is separate from your fee, but not who pays it", "adbudget", "The client says the ads cost extra. Ask who pays the platform, and how much.", "Unclear");
      // Looking at the posts is not the same as approving them. Two approvers are asked about.
      const by = [...t.matchAll(/\b(i|we|(?:my|our)\s+[a-z]+)(?:\s+will|\s+can|['’]ll|\s+must)?\s+(?:approve|sign off(?: on)?)s?\s+(?:the\s+|every\s+|each\s+|all\s+(?:the\s+)?)?(posts?|reels?|creatives?|captions?|designs?|content|them|it|everything)\b/gi)].filter(m => !/^(?:them|it|everything)$/i.test(m[2]) || /\b(?:posts?|reels?|creatives?|captions?|content)\b/i.test(t)).filter(m => fine(m));
      if (by.length === 1) put(by[0], "decision", () => "Posts approved by: " + (/^(?:i|we)$/i.test(by[0][1]) ? "the client" : "the client’s " + by[0][1].replace(/^(?:my|our)\s+/i, "")), "approval", "The client says who approves the posts.");
    }
    if (type === "ecommerce") {
      put(fine(t.match(/\b(?:i|we)\s+(?:will\s+|can\s+|only\s+)?(?:ship|deliver|courier)\s+(?:only\s+)?(?:across|all over|within|in|to|through|with|via|everywhere|by courier)\b[^,;]*/i)), "decision", q => "Fulfilment: " + q.replace(/^(?:i|we)\s+(?:will\s+|can\s+)?/i, ""), "fulfilment", "The client says how customers get their orders.");
      // "Send the pictures and I will upload them": pictures, not the products.
      const add = fine(t.match(/\b(?:i|we|my team|our team)(?:\s+will|\s+can|['’]ll)\s+(?:add|upload|manage|update|enter)\s+(?:(?:them)(?<=\b(?:products?|items?)\b.*)|(?:the\s+|all\s+(?:the\s+)?|our\s+|my\s+|new\s+)?(?:products?|items?|stock)\b(?!\s+(?:details?|descriptions?|list|names?|prices?|photos?|pictures?|images?|videos?)\b))[^,;]{0,20}/i)) ?? fine(t.match(/\b(?:main|mai|hum|nenu|memu)\s+(?:(?:sab|saare|khud|all)\s+)?products?\s+(?:khud\s+)?(?:upload|add|update)\s+(?:kar\s?(?:unga|ungi|enge|dunga|dungi|denge)|chest\w*)/i));
      if (!add || !/\bthem\b/i.test(add[0]) || !/\b(?:pictures?|photos?|images?|files?|videos?|descriptions?|details?|text)\b/i.test(t)) put(add, "decision", "Product management: done by the client", "products", "The client says who adds the products.");
    }
    if (type === "app") put(fine(t.match(/\b(?:main |core )?screens?\s*(?:are|:|will be)\s*[a-z][\w ]{1,24}(?:\s*(?:,|&|\band\b)\s*[a-z][\w ]{1,24})+/i)), "deliverable", q => "Screens: " + q.replace(/^.*?screens?\s*(?:are|:|will be)\s*/i, ""), "screens", "The client names the main screens.");
  }
  return out;
}
