import type { Requirement } from "./types";

/** "Madam ki manzoori milne par", "మా సార్ చెప్పాక", "with the owner's go-ahead": somebody has to agree, or something has to happen, before this is wanted. */
const PERM = "(?:man[zj]oo?ri|man[zj]uri|permission|approval|ijaa?[zj]at|anumat[iy]|sammati|sah?mati|clearance|consent|sign[- ]?off|green (?:signal|light)|go[- ]?ahead|hari jhandi|nod)";
const PERM_HI = "(?:मंज़ूरी|मंज़ूरी|मंजूरी|मंज़ूरी|अनुमति|इजाज़त|इजाज़त|इजाजत|परमिशन|अप्रूवल|हरी झंडी|सहमति|ग्रीन सिग्नल)", PERM_TE = "(?:అనుమతి|ఆమోదం|అప్రూవల్|పర్మిషన్|గ్రీన్ సిగ్నల్|అంగీకారం|సమ్మతి)";
const GATE = new RegExp([
  "\\bonly\\s+(?:once|after)\\s+(?!(?:(?:the|a|an|any)\\s+)?(?:users?|customers?|visitors?|they|someone|members?|guests?|log|sign|pay))", "\\b(?:kare|karega|karegi|karenge|ho|hoga|aaye|aayega|jaye|mile|bole|kahe)\\s+(?:tab|tabhi|tab hi)\\b",
  `\\b(?:on|upon|after|with|pending|awaiting|needs?|requires?|until|without|once|only with|waiting for|for)\\s+(?:[\\w'’]+\\s+){0,4}?${PERM}\\b`,
  `\\b${PERM}\\s+(?:\\w+\\s+){0,2}?(?:par|pe|mil\\w*|aa?ye|aane|ke baad|lekar|leke|le kar|is(?:t|th)e\\w*|vast\\w*|vach\\w*|unte\\w*|tarvat\\w*|taruvat\\w*|tho|tarwata|raaka\\w*|teesuku\\w*|kavali|chahiye|comes|is given|first)\\b`,
  "\\b(?!(?:kholne|dekhne|karne)\\b)\\w{2,}ne\\s+(?:par|pe)\\s+hi\\b", "\\b(?:milne|aane|bolne|kehne|kahne|maanne|manne|badhne|bachne)\\s+(?:par|pe|ke\\s+baad)\\b",
  "\\b(?:chepp|vachh?|ichh?|oppukunn?|ayy?)(?:aa?k[ae]\\w*|ina\\s+tar[uv]*[vw]?ata\\w*)(?=\\s|[,.]|$)",
  `${PERM_HI}\\s+(?:\\S+\\s+){0,2}?(?:पर|मिल\\S*|आए|आने|के बाद|लेकर|ले कर|हो|चाहिए|से)(?![\\p{L}\\p{M}])`, "(?:मिल|आ|बोल|कह|मान|बढ़|बच|दे|हो)ने\\s+(?:पर|के\\s+बाद)(?![\\p{L}\\p{M}])", "\\S+ने\\s+पर\\s+ही(?![\\p{L}\\p{M}])",
  // "సరే అన్నాకే", "దీదీ की हाँ के बाद ही", "akka sare annaka": after somebody's yes.
  "(?:సరే|ఓకే|ఓకె|అవును|ఒకే)\\s+(?:\\S+\\s+)?(?:అన్న|చెప్ప)\\S*(?:ాక|ాకే|ాకనే|తర్వాత|తరువాత|ప్పుడే|తేనే|ేనే)(?![\\p{L}\\p{M}])", "అంటేనే(?![\\p{L}\\p{M}])|(?:హా|అవును|సరే)\\s+అంటే(?![\\p{L}\\p{M}])",
  "(?<![\\p{L}\\p{M}])(?:हाँ|हां|हामी|ओके|haan|haa|han|hami|ok|okay|yes|sare|avunu)\\s+(?:\\S+\\s+){0,2}?(?:के\\s+बाद|होने\\s+पर|मिल\\S*\\s+(?:पर|तब|तो)|पर\\s+ही|ke\\s+baad|hone\\s+(?:par|pe|ke)|(?:anna|cheppa|chepp?i)\\w*(?:ka|ke|kane|aake|aka|tarvat\\w*))(?![\\p{L}\\p{M}])",
  PERM_TE, "(?:చెప్ప|వచ్చ|ఇచ్చ|ఒప్పుకున్న|అన్న|అయ్య)(?:ాక|ాకే|ాకనే|ిన\\s+తర్వాత\\S*|ిన\\s+తరువాత\\S*)(?![\\p{L}\\p{M}])",
].join("|"), "iu");
/** Somebody other than the client, and a word for deciding: "after the insurance people clear it", "pehle papa se puchh lu", "faisla meri partner karegi". */
const WHO = "(?:grandm\\w+|grandf\\w+|editor|dadi|nani|dada|bua|mausi|mami|sasural|saas|sasur|ammamma|nanamma|tatay+a|दादी|नानी|दादा|संपादक|అమ్మమ్మ|నానమ్మ|తాతయ్య|ఎడిటర్|mother|father|mom|mum|dad|wife|husband|brother|sister|uncle|aunt\\w*|parents|family|partners?|boss|manager|owner|director|principal|head|chief|chair\\w*|president|trustees?|board|committee|council|lawyer|accountant|investors?|landlord|warden|doctor|people|team|office|management|sir|madam|ma'?am|papa|pitaji|mummy|maa|bhaiya?|bhai|didi|behen|chacha|biwi|pati|seth|malik|nanna\\w*|amma|akka|anna|annayya|garu|yajamani|bharta|bharya|मैडम|मैम|सर|पापा|पिताजी|मम्मी|माँ|भैया|भाई|दीदी|पत्नी|पति|मालिक|मैनेजर|पार्टनर|कमेटी|बॉस|నాన్న\\S*|అమ్మ\\S*|అక్క|అన్న\\S*|సార్|సర్|మేడమ్|మేడం|మేనేజర్\\S*|ఓనర్\\S*|పార్ట్‌?నర్\\S*|భర్త|భార్య|యజమాని|బాస్)";
const DECIDE = "(?:ok(?:ay)?s?|okays|approves?|agrees?|clears?|confirms?|decides?|allows?|permits?|signs?|accepts?|likes?|nods?|haan|haa|han|hami|faisla|fais?le|decision|final|puch+h?\\w*|pooch\\w*|batay?e\\w*|bole\\w*|bolenge|kahe\\w*|maan\\w*|raazi|razi|oppuk\\w*|adig\\w*|adag\\w*|chepp\\w*|nirnay\\w*|हाँ|हां|फैसला|फ़ैसला|पूछ\\S*|बोल\\S*|कहे\\S*|मान\\S*|राज़ी|राजी|तय|ఒప్పుకు\\S*|అడిగి\\S*|అడగ\\S*|చెప్ప\\S*|చెప్తే\\S*|నిర్ణయ\\S*)";
const E1 = "(?<![\\p{L}\\p{M}])", E2 = "(?![\\p{L}\\p{M}])";
const DECIDER = new RegExp(`${E1}${WHO}${E2}\\s+(?:\\S+\\s+)?(?:maan|man|haan (?:kar|bol|keh)|raazi ho|मान|हाँ (?:कर|बोल|कह)|राज़ी हो)\\s*(?:ja\\S*|जा\\S*|de\\S*|दे\\S*|gaye|le\\S*)\\s+(?:to|toh|tab|tabhi|तो|तब|तभी)${E2}|${E1}${WHO}${E2}\\s+(?:(?:still|also|first|only)\\s+)?(?:(?:has|have|needs?|got|is|are)\\s+(?:still\\s+|yet\\s+)?to|must|should|(?:has|have|did)(?:n['’]?t| not)|(?:is|are)\\s+yet\\s+to)\\s+(?:first\\s+|yet\\s+)?(?:be\\s+)?(?:ok(?:ay)?|approv\\w*|agree\\w*|clear\\w*|confirm\\w*|decide\\w*|allow\\w*|permit\\w*|sign\\w*|accept\\w*|asked)${E2}|${E1}(?:once|after|when|until|till|if|unless|as soon as)${E2}[^.?!।\\n]{0,30}${E1}${WHO}${E2}[^.?!।\\n]{0,20}${E1}${DECIDE}${E2}|${E1}(?:jab|tab|tabhi|agar|pehle|ka|ki|जब|तब|तभी|अगर|पहले|का|की|matram|kosam|gurinchi|మాత్రం|గురించి)${E2}[^.?!।\\n]{0,40}${E1}${WHO}${E2}[^.?!।\\n]{0,24}${E1}${DECIDE}${E2}|${E1}(?:fais+la|फैसला|फ़ैसला|nirnayam|నిర్ణయం)${E2}`, "iu");
/** "Approval ravali", "मंज़ूरी बाकी है": the word itself, unless it is already there or nobody asks for it. */
const ANY_PERM = new RegExp(`${E1}(?:${PERM}|${PERM_HI})${E2}|${PERM_TE}`, "iu"), HAVE_PERM = /\b(?:mil\s+ga[yi]\w*|mil\s+chuk\w*|already|got|have|has|given|received|vach+indi|vachesindi|no|not|without any|don['’]?t|nahi\w*)\b|मिल\s+(?:गई|गयी|चुकी)|नहीं|వచ్చింది|వచ్చేసింది|అక్కర్లేదు|అవసరం లేదు/iu;
/** "Whether we get a gallery is up to my sister", "patni se baat karni hai", "partner tho matladali": still to be settled with somebody. */
const TALK = new RegExp(`${E1}(?:whether|up to (?:my|our|the|him|her|them))${E2}|${E1}(?:convince|persuade|ask|check with|discuss (?:it |this )?with|talk to|speak (?:to|with)|run (?:it|this) (?:by|past)|on hold until|waiting (?:for|on))\\s+(?:my|our|the)\\s+(?:\\w+\\s+)?${WHO}${E2}|${E1}${WHO}\\s+(?:se|tho|to|ni|ko|से|को|తో|ని)\\s+(?:\\S+\\s+){0,2}?(?:baat|discuss|matlad\\w*|matlaad\\w*|charch\\w*|puch\\w*|pooch\\w*|adag\\w*|బాత|మాట్లాడ\\S*|చర్చ\\S*|అడగ\\S*|बात|चर्चा|पूछ\\S*)${E2}`, "iu");
/** "Sir ne approval de diya", "the doctor has already approved it": that yes is there. */
const DONE = /\b(?:approval|permission|manzoori|clearance|ok|anumat[iy])\s+(?:\w+\s+)?(?:de\s+d\w+|mil\s+(?:ga|chuk)\w*|aa\s+ga\w*|came|is (?:there|given|done)|vach+indi|ichar\w*|ich+aru)\b|\b(?:already|has|have)\s+(?:been\s+)?(?:approved|agreed|cleared|confirmed|okayed)\b|(?:मंज़ूरी|मंजूरी|मंज़ूरी|अनुमति|परमिशन)\s+(?:दे दी|मिल (?:गई|गयी|चुकी))|(?:అనుమతి|పర్మిషన్)\s+(?:వచ్చింది|ఇచ్చారు|వచ్చేసింది)/iu;
/** "Order aane par notification", "after admin approval the post is shown": how the site works, not whether the client wants it. */
const WORKS = /\b(?:orders?|clicks?|submit\w*|register\w*|log ?in|sign ?up|book\w*|scan|users?|customers?|visitors?|students?|patients?|guests?|members?|admin)\b[^.?!।\n]{0,25}?(?:\b\w+ne\s+(?:par|pe|ke)\b|\bapproval\b)|(?:ऑर्डर|क्लिक|ग्राहक|ग्राहकों|यूज़र|कस्टमर|एडमिन)[^.?!।\n]{0,25}?ने\s+(?:पर|के)|(?:కస్టమర్|యూజర్|ఆర్డర్|అడ్మిన్)/iu;
/** "Chairman already cleared the gallery, go ahead": nothing is missing any more. */
const GOT = /\b(?:we|i|they)\s+(?:already\s+)?(?:have|got|received)\s+(?:the\s+|full\s+|written\s+|all\s+)?(?:permission|approval|consent|clearance)\b|\b(?:is|are)\s+(?:totally |completely |already |all )?(?:fine|ok|okay|happy|good|on board)\s+with\b/i;
export const cleared = (s: string) => (DONE.test(s) || (GOT.test(s) && !/\b(?:if|once|when|after|until|till|unless|before)\b/i.test(s))) && !DECIDER.test(s) && !TALK.test(s);
/** A yes of somebody is missing. "After we open" is about time, not about a yes. */
export const asksSomebody = (s: string) => !DONE.test(s) && !WORKS.test(s) && (DECIDER.test(s) || TALK.test(s) || (ANY_PERM.test(s) && !HAVE_PERM.test(s)) || YES_AFTER.test(s));
const YES_AFTER = /(?<![\p{L}\p{M}])(?:हाँ|हां|हामी|ओके|haan|haa|han|hami|sare|avunu|సరే|ఓకే|అవును)\s+(?:\S+\s+){0,2}?(?:के\s+बाद|मिल\S*|होने|ke\s+baad|mil\w*|anna\w*|chepp\w*|అన్న\S*|అంటే\S*|చెప్ప\S*)(?![\p{L}\p{M}])/iu;
export const gated = (s: string) => !DONE.test(s) && !/^\s*(?:so\s+|then\s+|please\s+)*go ahead\b/i.test(s) && (GATE.test(s) || DECIDER.test(s) || TALK.test(s) || (ANY_PERM.test(s) && !HAVE_PERM.test(s))) && !WORKS.test(s);

interface Part { a: number; b: number }
/** The parts of the text that hold one thought each. `s` counts the sentences. */
function parts(text: string): (Part & { s: number })[] {
  const out: (Part & { s: number })[] = []; let s = 0;
  for (const m of text.matchAll(/[^.?!।\n]+/g)) {
    let from = 0; const t = m[0], put = (x: number, y: number) => { if (t.slice(x, y).trim()) out.push({ a: m.index! + x, b: m.index! + y, s }); };
    for (const c of t.matchAll(/[,;]|\s(?:and|but|aur|lekin|magar|mariyu|kani|kaani|और|लेकिन|मगर|మరియు|కానీ|కాని)\s/giu)) { put(from, c.index!); from = c.index! + c[0].length; }
    put(from, t.length); s++;
  }
  return out;
}
/** What somebody sends or pays after something happened is their own job, not a condition for the work. */
const OWN_JOB = /\b(?:photos?|pics?|images?|content|text|logo|videos?|payments?|pay|balance|invoice|advance|bhej\w*|pampi\w*|send|share)\b|फोटो|फ़ोटो|भेज|पेमेंट|भुगतान|दूँगा|दूंगा|ఫోటో|పంపి|పేమెంట్|చెల్లి/iu;
/** Which wishes stand under such a condition. A condition with no wish of its own belongs to the one before it, or else to the one behind it. */
export function waiting(text: string, wishes: Requirement[], names: [string, RegExp][], add: (name: string, at: number, len: number) => void): Requirement[] {
  if (!GATE.test(text) && !DECIDER.test(text) && !TALK.test(text) && !ANY_PERM.test(text)) return [];
  const ps = parts(text), inside = (p: Part) => wishes.filter(r => r.start !== undefined && r.start < p.b && p.a < r.end!), out = new Set<Requirement>();
  ps.forEach((p, i) => {
    if (!gated(text.slice(p.a, p.b))) return;
    const own = inside(p); if (own.length) return own.forEach(r => out.add(r));
    const t = text.slice(p.a, p.b), named = names.find(([, re]) => re.test(t)); if (named) { const m = t.match(named[1])!; return add(named[0], p.a + m.index!, m[0].length); }
    // "… and, with the trustee's approval, a donation page": the words in front speak about what follows.
    const after = ps[i + 1]; if (after && after.s === p.s && /^\s*(?:with|after|once|on|upon|if)\b/i.test(t) && /(?:^|[.?!\n]|\band|\bbut|\baur)[\s,]*$/i.test(text.slice(0, p.a))) { const x = inside(after); if (x.length) return x.forEach(r => out.add(r)); const s = text.slice(after.a, after.b), w = s.trim(); if (w && w.split(/\s+/).length < 7) add(w.replace(/^(?:an?|the)\s+/i, ""), after.a + s.indexOf(w), w.length); return; }
    // "Booking chahiye. Madam ki manzoori milne par hi." A short sentence of its own still speaks about the one before.
    const short = text.slice(p.a, p.b).trim().split(/\s+/).length < 9, near = (q?: Part & { s: number }) => !!q && (q.s === p.s || (short && !OWN_JOB.test(t) && Math.abs(q.s - p.s) === 1));
    const prev = ps.slice(0, i).reverse().find(q => near(q) && inside(q).length) ?? (near(ps[i + 1]) && ps[i + 1].s === p.s ? ps[i + 1] : undefined); if (prev) return inside(prev).forEach(r => out.add(r));
    // "Chat would be great but only once my son joins": the thing is named, and no rule took it as a wish yet.
    for (const q of ps.slice(0, i).reverse()) { if (q.s !== p.s) break; const w = text.slice(q.a, q.b), n = names.find(([, re]) => re.test(w)); if (n) { const m = w.match(n[1])!; add(n[0], q.a + m.index!, m[0].length); break; } }
  });
  return [...out];
}
