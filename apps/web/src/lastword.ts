import { amounts } from "./deal/money";

/**
 * Short closing words that speak about what was said before them: "Keep it at 45k", "don't include it",
 * "the login is broken", "let me check with them". Each rule needs its whole sentence to fit, so it says nothing in doubt.
 */
interface Part { s: string; at: number; asks: boolean }
const L = "(?<![\\p{L}\\p{M}])", R = "(?![\\p{L}\\p{M}])";
const parts = (t: string, ends: RegExp): Part[] => { const out: Part[] = []; let from = 0; for (const m of t.matchAll(ends)) { out.push({ s: t.slice(from, m.index!), at: from, asks: m[0] === "?" }); from = m.index! + m[0].length; } out.push({ s: t.slice(from), at: from, asks: false }); return out.filter(p => p.s.trim() && p.s.length <= 320); };
const sentences = (t: string) => parts(t, /[.!?।](?=\s|$)|\n/g), clauses = (t: string) => parts(t, /[.!?।](?=\s|$)|[\n;,]/g);

const OPEN = "(?:(?:ok(?:ay)?|no|so|then|and|but|fine|please|now|actually|sorry|let['’]?s|let us|we(?:['’]ll| will| can)?|i(?:['’]ll| will| can)?|just|toh?|chalo|sare|lekin|aur|नहीं|चलो|ठीक है|లేదు|కాదు|సరే)[\\s,]+)*";
const SUM = "(?<sum>(?:₹|rs\\.?|inr)?\\s?\\d[\\d,.]*\\s?(?:k|lakhs?|thousand|hazaa?r|hajaa?r|velu|वेल|हजार|हज़ार|लाख|వేలు|వేలే|వేలకే|లక్షలు|rupees|rs|/-)?)";
const FINAL = [
  new RegExp(`^\\s*${OPEN}(?:keep|leave|hold|fix|close|settle|finali[sz]e|lock|stay|stick|go|make)\\s+(?:(?:it|that|this|the budget|budget|the price|the total)\\s+)?(?:(?:down\\s+)?(?:at|to|on|with|for|as)\\s+)?${SUM}(?:\\s+(?:only|then|final|please|max))*\\s*$`, "iu"),
  new RegExp(`^\\s*${OPEN}${SUM}\\s*(?:(?:hi|ही|pe|par|me|mein|ko|को|पर|ke|ki|ku|కి|కే|కు)\\s+)*(?:rakh\\w*|रख\\S*|fix|final|फाइनल|फिक्स|ఫిక్స్|ఫైనల్|unch\\w*|ఉంచ\\S*)(?:\\s+(?:hain?|hai|है|हैं|karo|kar do|करो|कर दो|kar lete hain|do|dena|cheddam|cheyandi|చేద్దాం|చేయండి|दो))*\\s*$`, "iu"),
];
const PERHAPS = new RegExp(`^\\s*${OPEN}(?:may ?be|perhaps|possibly|sh?a+yad|शायद|bahusha|బహుశా)\\s+(?:(?:it|that|budget|make it|even)\\s+)?${SUM}\\s*$`, "iu");
/** The last amount, when a sentence of its own closes the matter ("Keep it at 45k") or opens it again ("Maybe 45k"). */
export function closingSum(text: string): { is: "one" | "open" | "part"; text: string; at: number; len: number; value: number; first: number } | undefined {
  const all = parts(text, /[.!?।](?=\s|$)|\n|,(?=\s)/g), sums = all.map(p => amounts(p.s)); let last = -1; sums.forEach((x, i) => { if (x.length) last = i; });
  if (last < 1) return;
  const p = all[last], before = sums.slice(0, last).flat(); if (p.asks || sums[last].length !== 1 || !before.length) return;
  const sure = FINAL.map(re => re.exec(p.s)).find(Boolean), m = sure ?? PERHAPS.exec(p.s); if (!m) return;
  // "Domain costs 5k. Keep it at 3k" is about the domain: the sentence before has to be about the budget, or name only an amount.
  const prev = all[last - 1]; if (!sums[last - 1].length || ASIDE.test(prev.s) && !PIECE.test(prev.s)) return;
  // A "keep 10k" that is far below everything said before is money for something else.
  const value = sums[last][0].minor, top = Math.max(...before.map(a => a.minor)); if (value * 4 < top && !PIECE.test(prev.s)) return;
  const words = m.groups!.sum.trim(), at = p.at + m.index + m[0].indexOf(words);
  return { is: PIECE.test(prev.s) ? "part" : sure ? "one" : "open", text: words.replace(/వేల(?:ే|కే)$/u, "వేలు"), at, len: words.length, value, first: before[before.length - 1].minor };
}
const ASIDE = new RegExp(`${L}(?:advance|deposit|paid|sent|domain|hosting|ads?|logo|photos?|reels?|video|maintenance|monthly|per|each|token|first (?:half|part)|freelancer|agency|company|studio|quoted|asked|he|she|they|you said|annaru|chepp?aru|bol[aei]|kah[ai]|बोल\\S*|कहा|చెప్పా\\S*|అన్నా\\S*|एडवांस|अडवांस|అడ్వాన్స్|डोमेन|డొమైన్)${R}`, "iu");

/** A part of the job with its own price. */
const PIECE = /\b(?:domain|hosting|ads?|logo|photos?|reels?|video|maintenance)\b/i;

const NOT_IT = new RegExp(`^\\s*(?:(?:but|so|and|then|now|please|lekin|par|kani|ab|लेकिन|पर|अब|కానీ|ఇప్పుడు)\\s+)*(?:(?:please\\s+)?(?:do\\s?n['’]?t|do not|never|no need to)\\s+(?:include|add|put|build|make|do|want|need)\\s+(?:it|that|one)|(?:leave|take)\\s+(?:it|that)\\s+out|(?:skip|drop|forget)\\s+(?:it|that)|(?:use\\s+|usko\\s+|उसे\\s+)?(?:mat|मत)\\s+(?:daal|dal|laga|rakh|jod|banan|डाल|लगा|रख|जोड़|जोड|बना)\\S*|(?:adi\\s+|అది\\s+)?(?:pett?[ao]d+h?u|పెట్టొద్దు|పెట్టవద్దు|వద్దు|va+d+h?u))(?:\\s+(?:for now|now|please|in|then))*\\s*$`, "iu");
const THOUGHT = new RegExp(`${L}(?:thought (?:about|of)|were thinking (?:about|of)|was thinking (?:about|of)|considered|socha|soch rahe the|सोचा|सोच रहे थे|ఆలోచించా\\S*|aalochincha\\w*|alochincha\\w*)${R}`, "iu");
const BOT = /chat ?bot|चैटबॉट|చాట్\u200c?బాట్/iu;
/** "Thought about a chatbot, don't include it": the no speaks about what was named just before. */
export function droppedThought(text: string): { at: number; len: number } | undefined {
  const all = clauses(text).flatMap(p => { const c = /\s(?:but|lekin|par|kani|लेकिन|पर|కానీ)\s/iu.exec(p.s); return c ? [{ ...p, s: p.s.slice(0, c.index) }, { s: p.s.slice(c.index), at: p.at + c.index, asks: p.asks }] : [p]; }); let hit: { at: number; len: number } | undefined;
  for (const [i, p] of all.entries()) {
    const m = BOT.exec(p.s); if (!m) continue; hit = undefined;
    const next = all[i + 1]; if (THOUGHT.test(p.s) && next && !next.asks && NOT_IT.test(next.s)) hit = { at: p.at + m.index, len: next.at + next.s.trimEnd().length - p.at - m.index };
  }
  return hit;
}

const LOGIN = /\b(?:log ?in|sign ?in)\b(?: page| form| button)?/i, BROKEN = "(?:broken|not working|does\\s?n['’]?t work|doesnt work|is failing|kharab|kaam nahi|pani ch?eyat?l?e?d?h?u|खराब|काम नहीं|పని చేయ\\S*)";
/** "Fix the broken login": a repair of something that is there, not a wish for a new login. */
export function repair(text: string): { at: number; len: number; what: string } | undefined {
  for (const p of sentences(text)) for (const c of p.s.split(/\s(?=(?:and|aur|mariyu)\s)/i).reduce<Part[]>((o, s) => [...o, { s, at: o.length ? o[o.length - 1].at + o[o.length - 1].s.length + 1 : p.at, asks: p.asks }], [])) {
    const m = LOGIN.exec(c.s); if (!m || c.asks || !(new RegExp(`${L}${BROKEN}${R}`, "iu").test(c.s))) continue;
    if (/\b(?:new|rebuild|redesign|other|old|competitor|their|his|her|cousin|friend)\b/i.test(c.s)) continue;
    const lead = c.s.length - c.s.trimStart().length; return { at: c.at + lead, len: c.s.trim().length, what: "login" };
  }
}
const PANEL = /\b(?:add|need|want|include|build|create|have|with)\s+(?:(?:a|an|the|one|simple|small)\s+)*((?:(?:reporting|reports?|analytics|sales|stats|statistics|customer|client|user|seller|vendor|student|teacher|staff)\s+)?dashboard)\b(?!\s+(?:design|template|camera))/i, PANEL_IF = /\b((?:(?:reporting|analytics|sales)\s+)?dashboard)\s+(?:only\s+)?(?:if|agar)\s+[^.!?\n;,]+/i;
/** A dashboard that is not the admin's. */
export function dashboard(text: string): { text: string; at: number; len: number; is: "yes" | "if" } | undefined {
  for (const p of parts(text, /[.!?।](?=\s|$)|[\n;]/g)) {
    if (p.asks || /\b(?:admin|car|bike|no|not|without|never|remove|maybe|might|later|perhaps)\b|n['’]t\b/i.test(p.s)) continue;
    const c = PANEL_IF.exec(p.s); if (c) return { text: c[1], at: p.at + c.index, len: c[0].length, is: "if" };
    const m = PANEL.exec(p.s); if (m && !/\b(?:if|unless|once|agar)\b/i.test(p.s)) return { text: m[1], at: p.at + m.index, len: m[0].length, is: "yes" };
  }
}

const SAYS_NO = /^\s*(?:[\p{L}][\p{L} .'’]{0,24}:\s*)?(?:no|nahi+n?|नहीं|ka+du|కాదు)\s*[,.–—-]\s*(\S[^\n]{3,100})$/iu;
const CHECKS = /^\s*(?:[\p{L}][\p{L} .'’]{0,24}:\s*)?(?:(?:ok(?:ay)?|hmm+|wait|hold on)[\s,.]+)*(?:let me|i(?:['’]ll| will| need to| have to)|we(?:['’]ll| will| need to| have to))\s+(?:first\s+)?(?:check|ask|talk|discuss|confirm|speak|decide)\b(?:\s+(?:this|it|that))?\s*(?:with|to)?\s*(?:them|him|her|my \w+|our \w+|the \w+|each other|first)\b/iu;
/** One person says no, and the next answer is only "let me check with them": nobody has decided this yet. */
export function undecided(text: string): { said: string; at: number; len: number } | undefined {
  const all: Part[] = []; let from = 0; for (const s of text.split("\n")) { if (s.trim()) all.push({ s, at: from, asks: false }); from += s.length + 1; }
  for (let i = all.length - 1; i > 1; i--) { const n = CHECKS.test(all[i].s) ? SAYS_NO.exec(all[i - 1].s) : null; if (n) return { said: n[1].trim().replace(/[.!]+$/, ""), at: all[i - 1].at, len: all[i].at + all[i].s.trimEnd().length - all[i - 1].at }; }
}
const PAID = /\b(?:i|we)(?:['’]ve| have)?\s+(?:already\s+)?(?:paid|sent|transferred)\s+(?:you\s+)?(?:an?\s+)?(?:advance (?:of )?)?(\d{1,3})(?![\d,.]*\d)(?!\s*(?:k\b|%|percent|lakhs?|thousand|hazaa?r|rs|rupees|days?|weeks?|photos?|images?|files?|pages?|logos?|videos?|mails?|messages?|times?))(?=\s*(?:already|before|yesterday|last \w+|as advance|in advance|[.;,!]|$))/i;
/** "I paid 15 already": fifteen what? */
export function paidWhat(text: string): { n: string; at: number; len: number } | undefined { const m = PAID.exec(text); return m ? { n: m[1], at: m.index, len: m[0].length } : undefined; }
/** "Chatbot" is one word: the chat inside it is no wish of its own. */
export const onlyBot = (text: string) => BOT.test(text) && !/(?:chat|चैट|చాట్)(?![\s\u200c]?(?:bot|बॉट|బాట్))/iu.test(text);
/** "Send photos on Monday and the site must be ready by Friday": the second half is not the client's job. */
export const ownHalf = (label: string) => label.replace(/\s*(?:,|;|\band\b|\bbut\b)\s+(?:the |your |my |our )?(?:site|website|app|page|design|logo|work|project|video)s?\s+(?:must|should|has to|have to|needs? to|is|will)\s[^]*$/i, "");
