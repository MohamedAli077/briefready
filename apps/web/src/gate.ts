import type { Requirement } from "./types";

/** "Madam ki manzoori milne par", "మా సార్ చెప్పాక", "with the owner's go-ahead": somebody has to agree, or something has to happen, before this is wanted. */
const PERM = "(?:man[zj]oo?ri|man[zj]uri|permission|approval|ijaa?[zj]at|anumat[iy]|sammati|sah?mati|clearance|consent|sign[- ]?off|green (?:signal|light)|go[- ]?ahead|hari jhandi|nod)";
const PERM_HI = "(?:मंज़ूरी|मंज़ूरी|मंजूरी|मंज़ूरी|अनुमति|इजाज़त|इजाज़त|इजाजत|परमिशन|अप्रूवल|हरी झंडी|सहमति|ग्रीन सिग्नल)", PERM_TE = "(?:అనుమతి|ఆమోదం|అప్రూవల్|పర్మిషన్|గ్రీన్ సిగ్నల్|అంగీకారం|సమ్మతి)";
const GATE = new RegExp([
  `\\b(?:on|upon|after|with|pending|awaiting|needs?|requires?|until|without|once|only with|waiting for|for)\\s+(?:[\\w'’]+\\s+){0,4}?${PERM}\\b`,
  `\\b${PERM}\\s+(?:\\w+\\s+){0,2}?(?:par|pe|mil\\w*|aa?ye|aane|ke baad|lekar|leke|le kar|is(?:t|th)e\\w*|vast\\w*|vach\\w*|unte\\w*|tarvat\\w*|taruvat\\w*|tho|tarwata|raaka\\w*|teesuku\\w*|kavali|chahiye|comes|is given|first)\\b`,
  "\\b(?!(?:kholne|dekhne|karne)\\b)\\w{2,}ne\\s+(?:par|pe)\\s+hi\\b", "\\b(?:milne|aane|bolne|kehne|kahne|maanne|manne|badhne|bachne)\\s+(?:par|pe|ke\\s+baad)\\b",
  "\\b(?:chepp|vachh?|ichh?|oppukunn?|ayy?)(?:aa?k[ae]\\w*|ina\\s+tar[uv]*[vw]?ata\\w*)(?=\\s|[,.]|$)",
  `${PERM_HI}\\s+(?:\\S+\\s+){0,2}?(?:पर|मिल\\S*|आए|आने|के बाद|लेकर|ले कर|हो|चाहिए|से)(?![\\p{L}\\p{M}])`, "(?:मिल|आ|बोल|कह|मान|बढ़|बच|दे|हो)ने\\s+(?:पर|के\\s+बाद)(?![\\p{L}\\p{M}])", "\\S+ने\\s+पर\\s+ही(?![\\p{L}\\p{M}])",
  PERM_TE, "(?:చెప్ప|వచ్చ|ఇచ్చ|ఒప్పుకున్న|అయ్య)(?:ాక|ాకే|ాకనే|ిన\\s+తర్వాత\\S*|ిన\\s+తరువాత\\S*)(?![\\p{L}\\p{M}])",
].join("|"), "iu");
/** "Order aane par notification", "after admin approval the post is shown": how the site works, not whether the client wants it. */
const WORKS = /\b(?:orders?|clicks?|submit\w*|register\w*|log ?in|sign ?up|book\w*|scan|users?|customers?|visitors?|students?|patients?|guests?|members?|admin)\b[^.?!।\n]{0,25}?(?:\b\w+ne\s+(?:par|pe|ke)\b|\bapproval\b)|(?:ऑर्डर|क्लिक|ग्राहक|ग्राहकों|यूज़र|कस्टमर|एडमिन)[^.?!।\n]{0,25}?ने\s+(?:पर|के)|(?:కస్టమర్|యూజర్|ఆర్డర్|అడ్మిన్)/iu;
export const gated = (s: string) => GATE.test(s) && !WORKS.test(s);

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
  if (!GATE.test(text)) return [];
  const ps = parts(text), inside = (p: Part) => wishes.filter(r => r.start !== undefined && r.start < p.b && p.a < r.end!), out = new Set<Requirement>();
  ps.forEach((p, i) => {
    if (!gated(text.slice(p.a, p.b))) return;
    const own = inside(p); if (own.length) return own.forEach(r => out.add(r));
    const t = text.slice(p.a, p.b), named = names.find(([, re]) => re.test(t)); if (named) { const m = t.match(named[1])!; return add(named[0], p.a + m.index!, m[0].length); }
    // "… and, with the trustee's approval, a donation page": the words in front speak about what follows.
    const after = ps[i + 1]; if (after && after.s === p.s && /^\s*(?:with|after|once|on|upon|if)\b/i.test(t) && /(?:^|[.?!\n]|\band|\bbut|\baur)[\s,]*$/i.test(text.slice(0, p.a))) { const x = inside(after); if (x.length) return x.forEach(r => out.add(r)); const s = text.slice(after.a, after.b), w = s.trim(); if (w && w.split(/\s+/).length < 7) add(w.replace(/^(?:an?|the)\s+/i, ""), after.a + s.indexOf(w), w.length); return; }
    // "Booking chahiye. Madam ki manzoori milne par hi." A short sentence of its own still speaks about the one before.
    const short = text.slice(p.a, p.b).trim().split(/\s+/).length < 9, near = (q?: Part & { s: number }) => !!q && (q.s === p.s || (short && !OWN_JOB.test(t) && Math.abs(q.s - p.s) === 1));
    const prev = ps.slice(0, i).reverse().find(q => near(q) && inside(q).length) ?? (near(ps[i + 1]) && ps[i + 1].s === p.s ? ps[i + 1] : undefined); if (prev) inside(prev).forEach(r => out.add(r));
  });
  return [...out];
}
