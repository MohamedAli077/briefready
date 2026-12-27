import { NAMES } from "./verdict";

/**
 * What somebody decided about a feature when the feature itself is what the sentence is about: "login was cancelled",
 * "the board rejected the blog", "गैलरी को मंजूरी मिल गई", "blog meeda discussion nadustundi". Naming a feature is not asking for it.
 * The decision has to stand right at the feature, so "add login so users can cancel orders" and "show rejected bookings" are left alone.
 */
export type Decided = "no" | "open" | "later" | "yes";
export interface Decision { label: string; is: Decided; /** The words that say it. */ at: number; len: number; /** The last mention of the feature that this decision is about. */ mention: number; /** Set by the last look (see settle.ts): how it was found. */ by?: "pair" | "back" | "given" | "wait" | "pending" | "alone" }

const L = "(?<![\\p{L}\\p{M}\\p{N}])", R = "(?![\\p{L}\\p{M}\\p{N}])";
const DROP = "decided against|said no to|gave up on|cancel(?:l?ed)?|called off|scrapped|dropped|rejected|turned down|refused|declined|vetoed|denied|disapproved|ruled out|removed|struck (?:off|out)|taken (?:out|off)|thrown out|axed|abandoned|discarded|shelved|withdrawn|excluded|discontinued|deleted";
const OKAY = "signed off on|approved|cleared|agreed|accepted|okayed|ok(?:ay)?['’]?ed|sanctioned|signed off|green[- ]?lit|confirmed|finali[sz]ed|decided|settled";
const STATES: [Decided, string][] = [
  ["no", `${DROP}|(?:did not|didn['’]?t|does not|doesn['’]?t) make (?:the cut|it)|(?:out of|not in|outside|beyond)(?: the| our)? scope|off the (?:table|list|plan)|no longer (?:needed|required|wanted|necessary|part|in|on|planned|happening)|not (?:part of|happening|going ahead)|unnecessary|(?<=\\b(?:is|are|was|were) )(?:out|gone|dead)(?=\\s*(?:$|[,;]))`],
  ["open", "still (?:debating|discussing|considering|weighing|deciding on|thinking about|unsure about)|under (?:discussion|consideration|review|debate)|(?:being |getting )?(?:discussed|debated|considered|evaluated|reviewed|looked at)|pending|on hold|up in the air|undecided|uncertain|unclear|tentative|in (?:doubt|question|limbo)|an open question|not (?:sure|certain|final)|tbd|tbc|to be (?:decided|confirmed|discussed|agreed)|a maybe"],
  ["later", "postponed|deferred|put off|parked|pushed back|moved to (?:phase|version|stage) (?:2|two)"],
  ["yes", `${OKAY}|(?:fine|good to go|a yes)(?=\\s*,?\\s*(?:so |please |and )*(?:add|include|go ahead|do it)\\b)|back (?:on|in)(?=\\s*(?:$|[,;]|and\\b|the (?:plan|list|scope)))|on again|reinstated|brought back|(?:right now|now|immediately|straight away|at launch)(?=\\s*(?:$|[,;]|and\\b|but\\b))`],
];
/** Hindi, Telugu and mixed typing put the decision at the end, and somebody or something can stand in between. */
const INDIC: [Decided, string][] = [
  ["open", ["(?:charcha|baat ?cheet|baat|discussion|discuss|vichaa?r|soch|matlad\\w*|alochi\\w*)(?:\\s+\\p{L}[\\p{L}\\p{M}]*){0,2}?\\s*(?:chal|ho rah|kar rah|rahe|raha|rahi|baa?ki|nadus\\w*|jarug\\w*|ches?tun\\w*|cheyali|undi)[\\p{L}]*|matladutun\\w*|alochistun\\w*",
    "(?:decide|decision|tay|final|faisla|fix|nirnayam?|confirm|approve|approval|man[zj]oori|permission|anumati)(?:\\s+(?:abhi|inka|tak))?\\s+(?:(?:nahi+n?|nai|nhi)(?:\\s+(?:hua|hui|kiya|ki|mili|mila|hai|aayi))*|baa?ki(?:\\s+hai)?|hona(?:\\s+hai)?|ka+(?:le|la)?du|avva?le?du|raa?ledu|cheyya?le?du|cheya?le?du|teesuko?le?du|cheyali|kavali|pending)"].join("|")],
  ["open", ["(?:चर्चा|बातचीत|बात|विचार|डिस्कशन)(?:\\s+\\S+){0,2}?\\s*(?:चल|हो रह|कर रह|जारी|बाकी)[\\p{L}\\p{M}]*(?:\\s+(?:रही|रहा|रहे))?(?:\\s+है)?|सोच रहे|सोच रहा|सोच रही", "(?:फैसला|फ़ैसला|निर्णय|तय|फाइनल|मंजूरी|मंज़ूरी|मंज़ूरी|अनुमति|कन्फर्म|अप्रूव)(?:\\s+(?:अभी|तक))?\\s+(?:नहीं|बाकी|बाक़ी|होना|लेना)(?:\\s+(?:हुआ|हुई|लिया|किया|मिली|है))*|पेंडिंग",
    "(?:చర్చ|డిస్కషన్)[\\p{L}\\p{M}]*(?:\\s+(?:జరుగు|చేస్తు|నడుస్తు|చేయాలి|ఉంది)[\\p{L}\\p{M}]*)?|మాట్లాడుతు[\\p{L}\\p{M}]*|ఆలోచిస్తు[\\p{L}\\p{M}]*|నిర్ణయం\\s+(?:తీసుకోలేదు|కాలేదు|తీసుకోవాలి|రాలేదు)|నిర్ణయించలేదు|(?:ఫైనల్|ఫిక్స్|ఖరారు|డిసైడ్|అప్రూవ్|కన్ఫర్మ్)\\s+(?:కాలేదు|అవ్వలేదు|చేయలేదు)|(?:అనుమతి|పర్మిషన్)\\s+(?:రాలేదు|ఇంకా రాలేదు|రావాలి)|పెండింగ్"].join("|")],
  ["no", ["(?:cancel|canc[ae]l|reject|drop|scrap|remove|radd|mana|khaa?rij|khatam)\\s+(?:hi\\s+)?(?:kar|ho|kiy|ki\\b|hu[ai]|gay|ches|chei|ayi|ayyi|ayind|avut|cheya|chey)[\\p{L}]*(?:\\s+(?:di\\w*|ga\\w*|hai|chuk\\w*))*", "vadilesa\\w*|vadilesin\\w*|tiraskari\\w*|teesesa\\w*|tisesa\\w*|aapesa\\w*|vaddanna\\w*|vaddani cheppa\\w*",
    "(?:रद्द|कैंसल|कैंसिल|कैन्सल|रिजेक्ट|ड्रॉप|खारिज|ख़ारिज|नामंजूर|अस्वीकार|मना)\\s*(?:ही\\s+)?(?:कर|हो|किया|की|हुआ|हुई)[\\p{L}\\p{M}]*(?:\\s+(?:दी|दिया|गई|गया|गयी|है|चुके|चुका))*|छोड़ (?:दिया|दी)|छोड़ (?:दिया|दी)",
    "(?:రద్దు|క్యాన్సిల్|కాన్సిల్|క్యాన్సల్|రిజెక్ట్|డ్రాప్)\\s*(?:చేశ|చేసి|అయి|అయ్యి|చేయ)[\\p{L}\\p{M}]*|తిరస్కరిం[\\p{L}\\p{M}]*|వదిలేశ[\\p{L}\\p{M}]*|వదిలేసి[\\p{L}\\p{M}]*|తీసేశ[\\p{L}\\p{M}]*|ఆపేశ[\\p{L}\\p{M}]*|వద్దన్న[\\p{L}\\p{M}]*|వద్దని\\s+చెప్పా[\\p{L}\\p{M}]*"].join("|")],
  ["yes", ["(?:approve|manzoor|man[zj]ur|pass|sanction|okay|ok)\\s+(?:kar\\s+d|kar\\s+l|ho\\s+g|kiy|ches|ayi|ayyi|ayind)[\\p{L}]*(?:\\s+(?:hai|gay\\w*|di\\w*))*|oppukunn\\w*|(?:man[zj]oori|approval|permission|anumati)\\s+(?:mil\\s+g|de\\s+d|aa\\s+g|vach+ind|vach+es|ich+a)[\\p{L}]*(?:\\s+hai)?|maan\\s+(?:gay\\w*|liya)",
    "(?:मंजूरी|मंज़ूरी|मंज़ूरी|अनुमति|परमिशन|अप्रूवल)\\s+(?:मिल\\s+(?:गई|गयी|चुकी)|दे\\s+दी|आ\\s+गई)(?:\\s+है)?|(?:मंजूर|मंज़ूर|अप्रूव|पास)\\s+(?:हो\\s+ग|कर\\s+द|कर\\s+ल|किया)[\\p{L}\\p{M}]*(?:\\s+है)?|मान\\s+(?:लिया|गए|गये|गई)",
    "(?:అనుమతి|పర్మిషన్|అప్రూవల్)\\s+(?:వచ్చింది|వచ్చేసింది|ఇచ్చా[\\p{L}\\p{M}]*)|ఒప్పుకున్నా[\\p{L}\\p{M}]*|ఒప్పుకుంది|ఆమోదించా[\\p{L}\\p{M}]*|(?:abhi|ippudu|अभी|ఇప్పుడు)(?=\\s*(?:$|[,;]))|(?:అప్రూవ్|ఓకే)\\s+(?:చేశా|అయి|అయ్యి)[\\p{L}\\p{M}]*"].join("|")],
];
const NOUN = "(?:['’]s|idea|plan|part|page|section|features?|module|system|option|thing|bit|wala|wali|request|proposal|integration)";
const AUX = "(?:is|are|was|were|has|have|had|been|be|got|gets|remains?|stays?|being|now|still|also|just|all|completely|currently|already|finally|yet|recently|since|later|then|to|needs?|must|should|will|may|might|could|can|not|never|isn['’]?t|wasn['’]?t|hasn['’]?t|haven['’]?t|aren['’]?t|officially|(?:unanimously|formally))";
/** Between the feature and the decision only these words may stand. */
const LINK = new RegExp(`^[\\s"”)]*(?:${NOUN}\\s+)*(?:[-–—:,]\\s*)?(?:${AUX}\\s+)*$`, "iu");
/** ", but now it is …": the feature again, as "it". */
const AGAIN = new RegExp(`(?:^|[,;–—-]|${L}(?:and|but|so|then)\\s)\\s*(?:(?:and|but|so|then|now|today|this week)\\s+)*(?:(?:it|that|this|they|both)\\s+)(?:${AUX}\\s+)+$`, "iu");
const PERSON = "(?:i|we|they|he|she|(?:my|our|the|their|his|her)\\s+[\\p{L}]+(?:\\s+[\\p{L}]+)?|[\\p{L}]+\\s+(?:sir|madam|ji|garu)|management|sir|madam|boss)";
/** "We cancelled the …", "the board has rejected our …". */
const ACTIVE = new RegExp(`(?:^\\s*|[,;]\\s*|${L}(?:and|but|because|since|as)\\s+)(?:${PERSON}\\s+(?:(?:have|has|had|is|are|am|just|already|finally|also|then|now)\\s+)*)?$`, "iu");
const DET = /^\s+(?:(?:the|our|that|this|a|an|any|online|whole|entire)\s+)*$/i;
/** The site at work, not a decision: "login is rejected after three tries", "cancelled by the customer". */
const RUNS = /^\s*(?:after (?:\d|two|three|five|ten)|automatically|when(?:ever)?\b|by (?:the |a )?(?:system|users?|customers?|guests?|patients?|admin|app)\b|(?:orders?|appointments?|requests?|list|emails?|tickets?)\b)/i;
const SOMEONE_ELSE = /\b(?:users?|customers?|guests?|patients?|visitors?|students?|orders?|appointments?|tickets?|log)\b|ग्राहक|यूज़र|कस्टमर|मरीज|ऑर्डर|కస్టమర్|యూజర్|పేషెంట్|ఆర్డర్/iu;
const IF = /(?<![\p{L}\p{M}])(?:if|unless|once|when|whether|agar|jab|yadi|अगर|जब|यदि|ఒకవేళ)(?![\p{L}\p{M}])/iu;
const WISH = /(?<![\p{L}\p{M}])(?:add|want|need|needed|required|include|keep|put|build|must|cha+h?iy?ey?|chaiye|kava+li|pett(?:u|and\w*)|daa?l(?:o|na|do)|jod(?:o|na)|rakho|चाहिए|जोड़\S*|जोड़\S*|डाल\S*|रखो|रखिए|కావాలి|పెట్టండి|పెట్టు|చేర్చండి)(?![\p{L}\p{M}])/iu;
const NOT = /(?<![\p{L}\p{M}])(?:not|no|never|don['’]?t|nahi+n?|nai|mat|vaddh?u|without|नहीं|मत|వద్దు|వద్దని)(?![\p{L}\p{M}])/iu;
const LIST = /^\s*(?:(?:,|&|and|or|aur|mariyu|और|మరియు)\s*)+(?:(?:the|our|a|an|online)\s+)?$/iu;
const EN = STATES.map(([is, s]) => [is, new RegExp(`${L}(?:${s})${R}`, "giu")] as const), IN = INDIC.map(([is, s]) => [is, new RegExp(`${L}(?:${s})${R}`, "giu")] as const);
/** "is off", "was binned": something was done to it, in words this list does not know. Then the client is asked. */
const ODD = new RegExp(`^\\s*(?:${NOUN}\\s+)*(?:is|are|was|were|has been|have been|got)\\s+(?:now\\s+|just\\s+|also\\s+)*(off|out|over|dead|gone|[a-z]{3,}(?:ed|wn|nned))(?=\\s*(?:$|[,;]|\\b(?:by|now|yesterday|today|last|this|for|in|from)\\b))`, "i");
const FINE_ED = /^(?:needed|required|wanted|added|included|used|based|limited|placed|linked|connected|integrated|designed|requested|asked|planned|expected|preferred|shown|updated|loved|liked|interested|supposed|allowed|locked|protected|related|named|called|located|grown|known|done)$/i;

const BACK = /(?<![\p{L}\p{M}])(?:now|ab|ippudu|अब|ఇప్పుడు)\s+(?:(?:it|that|we|i|please|the|\p{L}[\p{L}\p{M}]*)\s+){0,3}(?:add|want|need|include|back|kar\s*do|cha+h?iy?ey?|chaiye|kava+li|pettand\w*|daa?l\w*|कर दो|कर दीजिए|चाहिए|जोड़\S*|जोड़\S*|డ|కావాలి|పెట్టండి|పెట్టు)(?![\p{L}\p{M}])/iu;

/** Things the lists of features do not know. They matter here only when somebody turned them down or has not decided. */
const EXTRA: [string, RegExp][] = [["Newsletter", /news ?letter/i], ["Map", /(?:google\s+)?map/i], ["Search", /search(?:\s+bar)?/i], ["Wishlist", /wish ?list/i], ["Cart", /(?:shopping\s+)?cart/i], ["Chatbot", /chat ?bot/i], ["Forum", /forum/i], ["Calendar", /calendar/i], ["Testimonials", /testimonials?/i], ["Catalogue", /catalog(?:ue)?/i], ["FAQ", /faqs?/i]];
export const MORE = EXTRA.map(([n]) => n);
interface Mention { label: string; at: number; end: number; s: number }
/** The last decision about each feature. A later plain request for the same feature brings it back. */
export function decisions(text: string): Decision[] {
  const all: Mention[] = [], lines: { a: number; b: number; ask: boolean }[] = [];
  for (const m of text.matchAll(/[^.?!।\n]+/g)) lines.push({ a: m.index!, b: m.index! + m[0].length, ask: text[m.index! + m[0].length] === "?" });
  for (const [label, re] of [...NAMES, ...EXTRA]) for (const m of text.matchAll(new RegExp(`${L}(?:${re.source})(?![a-z0-9])`, "giu"))) {
    const s = lines.findIndex(l => m.index! >= l.a && m.index! < l.b);
    // "The payment is pending" is about the client's own money. Only a payment on the website is a feature.
    if (s >= 0 && (label !== "Online payments" || /online|gateway|ऑनलाइन|ఆన్/iu.test(m[0]))) all.push({ label, at: m.index!, end: m.index! + m[0].length, s });
  }
  if (!all.length) return [];
  all.sort((x, y) => x.at - y.at);
  const found: Decision[] = [];
  lines.forEach((l, s) => {
    if (l.b - l.a > 600) return;
    const here = all.filter(m => m.s === s), line = text.slice(l.a, l.b), put = (ms: Mention[], is: Decided, at: number, end: number) => { for (const m of ms) found.push({ label: m.label, is, at: Math.min(at, m.at), len: Math.max(end, m.end) - Math.min(at, m.at), mention: m.at }); };
    /** "The blog and the gallery were cancelled": one decision for the whole list. */
    const back = (i: number) => { const out = [here[i]]; while (i > 0 && LIST.test(text.slice(here[i - 1].end, here[i].at))) out.push(here[--i]); return out; };
    const on = (i: number) => { const out = [here[i]]; while (i + 1 < here.length && LIST.test(text.slice(here[i].end, here[i + 1].at))) out.push(here[++i]); return out; };
    if (IF.test(line)) return;
    const taken: [number, number][] = [];
    for (const [set, indic] of [[EN, false], [IN, true]] as const) for (const [is0, re] of set) for (const m of line.matchAll(re)) {
      const at = l.a + m.index!, end = at + m[0].length; if (taken.some(([x, y]) => at < y && end > x)) continue;
      const rest = text.slice(end, l.b); if (RUNS.test(rest)) continue;
      // "ఒప్పుకున్నాకే పెట్టండి", "approve hone ke baad": the yes still has to come.
      if (is0 === "yes" && indic && (/(?:ాక|ాకే|ాకనే|తే|తేనే|aa?ka|aa?ke|te|tene)$/iu.test(m[0]) || /^\s*(?:tar[uv]\w*|తర్వాత|తరువాత|ke baad|के बाद|to\b|तो|tab|तब)/iu.test(rest))) continue;
      const i = here.reduce((k, x, j) => (x.end <= at ? j : k), -1), next = here.findIndex(x => x.at >= end), gap = i >= 0 ? text.slice(here[i].end, at) : text.slice(l.a, at);
      if (is0 === "yes" && indic && NOT.test(gap)) continue;
      let is: Decided = is0, about: Mention[] = [];
      if (i >= 0 && (indic ? !SOMEONE_ELSE.test(gap) && !WISH.test(gap) && gap.trim().split(/\s+/).length < 7 && !/[;]/.test(gap) : LINK.test(gap + (/\s$/.test(gap) ? "" : " ")) || AGAIN.test(gap))) about = back(i);
      else if (!indic && next >= 0 && (is0 === "no" || is0 === "yes" || /^still \w+ing|^still unsure/i.test(m[0])) && DET.test(text.slice(end, here[next].at)) && ACTIVE.test(line.slice(0, m.index!)) && (/\p{L}/u.test(line.slice(0, m.index!)) || /\b(?:the|our|that|this)\s*$/i.test(text.slice(end, here[next].at)))) about = on(next);
      // "We used to have a blog. No longer needed.": the sentence before named it.
      else if (!here.length && s > 0 && !/\n\s*\n[^]*\n\s*\n/.test(text.slice(lines[s - 1].a, l.a)) && new RegExp(`^\\s*(?:(?:but|and|so|now|it|that|this|the last (?:one|item)|woh|wo|adi|वह|वो|అది)\\s+)*(?:${AUX}\\s+)*$`, "iu").test(line.slice(0, m.index!)) && /^\s*(?:(?:any ?more|now|by (?:my|our|the) \w+|yesterday|today|last \w+|this \w+|for now)\s*)*(?:$|,)/i.test(rest)) { const before = all.filter(x => x.s === s - 1); if (before.length && (new Set(before.map(x => x.label)).size === 1 || /\bthe last (?:one|item)\b/i.test(line))) about = [before[before.length - 1]]; }
      if (!about.length) continue;
      const lead = gap.toLowerCase();
      if (!indic) {
        const not = /\b(?:not|never)\b|n['’]t\b|\b(?:is|was|are|were|has|have|had|did|do|does|wo|ca|could|should|would|must)nt\b/.test(lead), soon = /\b(?:yet to|needs? to|to|must|should|will|may|might|could|can)\s+(?:\w+\s+)?be\b/.test(lead), perhaps = /\b(?:may|might|could|can)\b/.test(lead);
        if (is0 === "yes" && (not || soon)) is = "open"; else if (is0 === "no" && not) is = "yes"; else if (is0 === "no" && perhaps) is = "open"; else if (is0 === "open" && not) continue;
      }
      // "Pehle mana kiya tha, ab kar do": turned down before, and wanted now.
      if (is === "no" && BACK.test(rest) && !NOT.test(rest)) is = "yes";
      if (l.ask) is = "open";
      taken.push([at, end]); put(about, is, at, end);
    }
    here.forEach((m, i) => { const w = text.slice(m.end, l.b).match(ODD); if (w && !FINE_ED.test(w[1]) && !found.some(d => d.label === m.label && d.mention === m.at) && /^\s*(?:(?:but|and|so|the|our|that|this|online|also)\s+)*$/i.test(text.slice(i ? here[i - 1].end : l.a, m.at).split(/[,;]/).pop()!)) put(back(i), "open", m.at, m.end + w[0].length); });
  });
  const last = new Map<string, Decision>();
  for (const d of found.sort((x, y) => x.at + x.len - y.at - y.len)) last.set(d.label, d);
  for (const [label, d] of last) for (const m of all) if (m.label === label && m.at >= d.at + d.len) {
    // Said again later. A request brings it back, a yes does not outlive a later "no", and a mention alone changes nothing.
    const l = lines[m.s], cut = (s: string) => s.split(/[,;]|\s(?:but|lekin|par|kani)\s/i), near = cut(text.slice(l.a, m.at)).pop()! + " " + cut(text.slice(m.end, l.b))[0];
    const wish = WISH.test(near) && !NOT.test(near) && !IF.test(text.slice(l.a, l.b)) && !l.ask;
    if (d.is === "yes" ? !wish : wish) { last.delete(label); if (d.is !== "yes") last.set(label, { label, is: "yes", at: m.at, len: m.end - m.at, mention: m.at }); break; }
  }
  return [...last.values()];
}
