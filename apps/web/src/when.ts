import { aroundWork } from "./dayfor";
import { amounts } from "./deal/money";
import type { ChatMsg, Doubt, Span } from "./chat";
import { iso } from "./deal/book";
import { plusDays } from "./deal/orders";
import { western } from "./lang";

/**
 * Relative dates are worked out from the day the message was written, never from today.
 * The answer is only a suggestion: the client is asked, and their own words stay with it.
 */
export type Order = "dmy" | "mdy";
/** Tells 25/01 from 01/25 when any date in the chat shows it. Undefined when both readings fit. */
export function orderOf(dates: string[]): Order | undefined {
  const ps = dates.map(d => d.match(/^(\d{1,2})[/.-](\d{1,2})[/.-]\d{2,4}$/)).filter(Boolean) as RegExpMatchArray[];
  if (ps.some(p => +p[1] > 12)) return "dmy"; if (ps.some(p => +p[2] > 12)) return "mdy";
  return;
}
/** The day a chat message was sent, as 2027-01-12. */
export function sentOn(date: string, order: Order = "dmy"): string | undefined {
  if (/^\d{4}-\d{2}-\d{2}$/.test(date)) return date;
  const p = date.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/); if (!p) return;
  const y = p[3].length === 2 ? 2000 + +p[3] : +p[3], [d, m] = order === "dmy" ? [+p[1], +p[2]] : [+p[2], +p[1]], x = new Date(y, m - 1, d);
  return x.getMonth() === m - 1 && x.getDate() === d ? iso(x) : undefined;
}
const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const N: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, fifteen: 15, twenty: 20, thirty: 30, ek: 1, do: 2, teen: 3, das: 10 };
const num = (w: string) => (/^\d+$/.test(w) ? +w : N[w.toLowerCase()]);
const NUMS = "\\d{1,3}|" + Object.keys(N).join("|");
const WAIT = /\b(?:after|once|when)\s+(?:(?:i|we|you)\s+)?(?:receiv\w*\s+)?(?:the\s+)?(?:advance|payment|design|approval|content|logo|images?|photos?|domain|launch|demo|feedback)[^.?!,\n]*|\b(?:advance|payment|design|approval|content)\s+(?:ke baad|tarvata|taruvata)/i;
const FEAST = /\b(?:before|by|till|until|around|se pehle|ke pehle|kante mundu)?\s*(?:diwali|deepavali|dussehra|dasara|holi|eid|christmas|pongal|sankranti|ugadi|onam|navratri|ganesh chaturthi|rakhi|new year|valentine'?s? day)(?:\s+(?:se pehle|ke pehle|tak|mundu|ki mundu))?/i;
export interface When { index: number; len: number; words: string; /** The likely date, when the words give one. */ iso?: string; /** Why the date is still open. */ why: string; kind: "date" | "after" | "feast" | "soon" | "twoways" }
const RULES: [RegExp, (m: RegExpMatchArray, from: string) => string | undefined][] = [
  [/\b(?:day after tomorrow|parso|parson|ellundi)\b|परसों|ఎల్లుండి/i, (_, f) => plusDays(f, 2)],
  [/\b(?:tomorrow|repu|repatiki|repatlo\w*|kal tak)\b|कल तक|రేపటికి|రేపు/i, (_, f) => plusDays(f, 1)],
  [/\b(?:today|tonight|aaj|aaj hi|ivala|ee ?roju)\b|आज|ఈరోజు/i, (_, f) => f],
  [new RegExp(`\\b(?:within|in|next)\\s+(${NUMS})\\s+(working|business)\\s+days?\\b|\\b(${NUMS})\\s+(?:working|business)\\s+days?\\b`, "i"), (m, f) => plusDays(f, num(m[1] ?? m[3]), true)],
  [new RegExp(`\\b(?:within|in)\\s+(?:the\\s+)?(?:next\\s+)?(${NUMS})\\s+(day|week|month)s?\\b|\\b(${NUMS})\\s+(din|roju\\w*|haft\\w*|vaar\\w*|mah?in\\w*|nel\\w*)\\s*(?:mein|me|lo|ke andar|lopu)\\b`, "i"), (m, f) => { const n = num(m[1] ?? m[3]), u = (m[2] ?? m[4]).toLowerCase(); if (/^(?:month|mah?in|nel)/.test(u)) { const d = new Date(f + "T00:00:00"), day = d.getDate(); d.setMonth(d.getMonth() + n); if (d.getDate() !== day) d.setDate(0); return iso(d); } return plusDays(f, n * (/^(?:week|haft|vaar)/.test(u) ? 7 : 1)); }],
  [new RegExp(`\\b(this|next|coming|by|before|on|ready|done|finished|live|delivered)\\s+(${DAYS.join("|")})\\b`, "i"), (m, f) => { const at = new Date(f + "T00:00:00").getDay(), ahead = (DAYS.indexOf(m[2].toLowerCase()) - at + 7) % 7 || 7; return /next/i.test(m[1]) ? undefined : plusDays(f, ahead); }],
  [/\b(?:this|coming) weekend\b/i, (_, f) => plusDays(f, (6 - new Date(f + "T00:00:00").getDay() + 7) % 7)],
  [/\b(?:end of (?:the |this )?month|month[- ]end|mahine ke (?:end|aakhir)|nela(?:khari| chivar)\w*)\b/i, (_, f) => { const d = new Date(f + "T00:00:00"); return iso(new Date(d.getFullYear(), d.getMonth() + 1, 0)); }],
  [/\bnext (?:week|month)\b|\bagle (?:hafte|mahine)\b/i, () => undefined],
];
const MARKS = /\b(?:live|deliver\w*|need|want|finish\w*|complete\w*|ready|launch\w*|deadline|by|before|within|tak|cha(?:hiye|hie|iye|hye|ie)|ka+[vw]a+li+|give|send me|done|submit|urgent\w*|kar do|cheyyandi)\b|तक|चाहिए|కావాలి/i;
const NOT_WORK = /\b(?:advance|pay\w*|send you|i(?:'ll| will)|we(?:'ll| will)|call|meet\w*|talk|bhej\w*|discuss\w*|already|yesterday|free|available|busy)\b/i;
const MONTH = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
/** The delivery wording in a message that is not an exact date. The last one wins. */
export function relative(raw: string, from?: string): When | undefined {
  const text = western(raw); let best: When | undefined;
  const ok = (i: number, len: number) => { const a = Math.max(0, ...[...text.slice(0, i).matchAll(/[.?!\n।]/g)].map(m => m.index! + 1)), rest = text.slice(i + len).search(/[.?!\n।]/), s = text.slice(a, rest < 0 ? undefined : i + len + rest); const cut = (x: string) => x.split(/[,;]|\s(?:and|but|aur|par|kani|mariyu)\s/i); return MARKS.test(s) && !NOT_WORK.test(s) && !aroundWork(cut(text.slice(a, i)).pop()!, cut(text.slice(i + len, rest < 0 ? undefined : i + len + rest))[0]); };
  const take = (w: When) => { if (ok(w.index, w.len) && (!best || w.index >= best.index)) best = w; };
  const words = (i: number, len: number) => raw.slice(i, i + len).trim();
  for (const m of text.matchAll(/(?<![\d/.-])(\d{1,2})([/.-])(\d{1,2})\2(\d{4}|\d{2})(?![\d/-]|\.\d)/g)) {
    const [a, b, y] = [+m[1], +m[3], m[4].length === 2 ? 2000 + +m[4] : +m[4]]; if (a > 31 || b > 31 || (a > 12 && b > 12) || !a || !b) continue;
    const both = a <= 12 && b <= 12 && a !== b, d = a > 12 || !both ? a : b, mo = a > 12 || !both ? b : a;
    take(both ? { index: m.index!, len: m[0].length, words: words(m.index!, m[0].length), kind: "twoways", why: `This can be ${a} ${MONTH[b - 1]} or ${b} ${MONTH[a - 1]} ${y}. Ask which one.` }
      : { index: m.index!, len: m[0].length, words: words(m.index!, m[0].length), kind: "date", iso: b > 12 ? iso(new Date(y, a - 1, b)) : iso(new Date(y, mo - 1, d)), why: "exact" });
  }
  const wait = text.match(new RegExp(`\\b(?:(?:${NUMS})\\s+(?:working\\s+)?(?:days?|weeks?)\\s+)?(?:${WAIT.source})`, "i"));
  if (wait) take({ index: wait.index!, len: wait[0].length, words: words(wait.index!, wait[0].length), kind: "after", why: "The date depends on something that has not happened yet. Agree on both dates." });
  const feast = text.match(FEAST); if (feast && /\S/.test(feast[0])) { const lead = feast[0].length - feast[0].trimStart().length; take({ index: feast.index! + lead, len: feast[0].trim().length, words: feast[0].trim(), kind: "feast", why: "The exact date of this occasion is not known here. Ask for a calendar date." }); }
  if (!wait) for (const [re, f] of RULES) { const m = text.match(re); if (!m) continue; const day = from ? f(m, from) : undefined; take({ index: m.index!, len: m[0].length, words: words(m.index!, m[0].length), kind: "soon", iso: day, why: from ? "" : "The day this was written is not known, so the exact date is open." }); if (best?.index === m.index) break; }
  return best;
}
/** The hour of a deadline, in the client's own words. A place or a zone is kept only when they name one: it is never guessed. */
export interface Clock { index: number; len: number; words: string; zone: string }
const HOUR = "(?:\\b(?:shaam|sham|subah|raat|dopahar|sayantram|udayam|ratri)\\s+(?:ko\\s+|ke\\s+)?|(?:शाम|सुबह|रात|दोपहर)\\s+(?:को\\s+|के\\s+)?|(?:సాయంత్రం|ఉదయం|రాత్రి|మధ్యాహ్నం)\\s+)?(?<![\\d:.,₹$/-])(?:\\d{1,2}(?:[:.][0-5]\\d)?\\s*(?:[ap]\\.?m\\b\\.?|(?:o'?clock|baje|gant\\w+)\\b|बजे|గంటల\\p{L}*\\p{M}*)|(?:[01]?\\d|2[0-3]):[0-5]\\d(?:\\s*hrs?\\b)?)|\\b(?:midnight|noon)\\b";
const ZONE = /^\s*,?\s*\(?((?:IST|GST|EST|EDT|ET|CST|CDT|CT|MST|MDT|MT|PST|PDT|PT|GMT|UTC|BST|CET|CEST|EET|SGT|HKT|JST|AEST|AEDT|AST|PKT)(?:\s?[+-]\s?\d{1,2}(?::?\d{2})?)?\b|(?:in |by )?(?:[A-Z][a-z]+\s){1,2}(?:standard )?time\b|(?:in )?(?:my|our|your|local) time\b|(?:Indian|Dubai|London|New York|Singapore|US|UK|UAE|India|dubai|india|new york|london|singapore)\s+(?:standard )?time\b)/;
const LAST_DAY = /\b(?:deliver\w*|deadline|before|by|till|until|latest|finish\w*|complete\w*|launch\w*|submit\w*|go live|ready|tak|kalla|lopu|lopala)\b|तक|లోపు|కల్లా/i;
/** Hours that are not about the delivery: opening times, bookings, calls. */
const OTHER_HOURS = /\b(?:open\w*|clos(?:e|es|ing)|timings?|hours|slots?|book\w*|class\w*|shifts?|show\w*|call|meet\w*|talk|event|every ?day|daily|reminder|backup)\b|खुल|తెరిచ/i;
export function clockIn(raw: string): Clock | undefined {
  const text = western(raw); let best: Clock | undefined;
  for (const m of text.matchAll(new RegExp(HOUR, "giu"))) {
    const i = m.index!, end = i + m[0].trimEnd().length, a = Math.max(0, ...[...text.slice(0, i).matchAll(/[?!\n।]|\.(?=\s)/g)].map(x => x.index! + 1)), rest = text.slice(end).search(/[?!\n।]|\.(?=\s|$)/), s = text.slice(a, rest < 0 ? undefined : end + rest);
    if (!LAST_DAY.test(s) || OTHER_HOURS.test(s) || /^\s*(?:to|-|–|se)\s*\d/i.test(text.slice(end))) continue;
    const zone = text.slice(end).match(ZONE), len = zone ? end - i + zone[0].length : m[0].trimEnd().replace(/^([^.]*)\.$/, "$1").length;
    best = { index: i, len, words: raw.slice(i, i + len).replace(/\s+/g, " ").replace(/\($/, "").replace(/^([^.]*)\.$/, "$1").trim(), zone: zone ? zone[1].trim() : "" };
  }
  return best;
}
export const orderFrom = (msgs: ChatMsg[]) => orderOf(msgs.map(m => m.date));
/** What the rules may use from a chat export besides its words. */
export function contextOf(msgs: ChatMsg[], spans: Span[], doubts: Doubt[]): { sent: (i: number) => string | undefined; who: (i: number) => string | undefined; doubts: Doubt[]; offers: number[] } {
  const order = orderFrom(msgs);
  // Amounts the freelancer named. When the client repeats one, it is a yes to a price, not a new budget.
  const clients = new Set(spans.map(s => s.msg.sender)), offers = msgs.filter(m => !clients.has(m.sender) && !/budget|बजट|బడ్జెట్/i.test(m.text)).flatMap(m => amounts(m.text).map(a => a.minor));
  return { offers, who: i => spans.find(x => i >= x.start && i < x.end)?.msg.sender, sent: i => { const s = spans.find(x => i >= x.start && i < x.end); return s ? sentOn(s.msg.date, order) : undefined; }, doubts };
}
