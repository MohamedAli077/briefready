/**
 * WhatsApp chat export parser. Reads Android ("12/01/2027, 10:15 am - Name: text"),
 * iOS ("[12/01/27, 10:15:32 AM] Name: text") and ISO-dated exports, in 12- or 24-hour time.
 * Multi-line messages are joined; system lines and non-audio media are dropped;
 * voice notes are kept as attachments so they can be transcribed.
 */
export interface ChatMsg { i: number; date: string; time: string; sender: string; text: string; media?: string; confirms?: string }
export interface Span { start: number; end: number; msg: ChatMsg }
export interface ChatOpts { me: string; exclude?: string[]; from?: string; max?: number }

const D = "(\\d{1,2}[/.-]\\d{1,2}[/.-]\\d{2,4}|\\d{4}-\\d{2}-\\d{2})";
const TM = "(\\d{1,2}[:.]\\d{2}(?:[:.]\\d{2})?(?:\\s?[ap]\\.?\\s?m\\.?)?)";
const ANDROID = new RegExp("^" + D + ",?\\s+" + TM + "\\s+[-–]\\s+([^:]{1,60}?):\\s?([\\s\\S]*)$", "i");
const IOS = new RegExp("^\\[" + D + ",?\\s+" + TM + "\\]\\s+([^:]{1,60}?):\\s?([\\s\\S]*)$", "i");
/** A chat read from a screenshot: "Client: …" and "Me: …", without days or hours, because none may be made up. */
const SHOT = /^(Client|Me):\s?([\s\S]*)$/;
export const AUDIO_EXT = /\.(?:opus|ogg|m4a|mp3|aac|wav|amr)$/i;
const ATTACH = /^(?:<attached:\s*(.+?)>|(.+?\.\w{2,5})\s+\(file attached\))$/i;
const SKIP = /^(?:<media omitted>|(?:image|video|audio|sticker|document|gif|contact card) omitted|this message was deleted|you deleted this message|<this message was edited>|null|missed (?:voice|video) call|waiting for this message.*)$/i;
const clean = (s: string) => s.replace(/[\u200e\u200f\u202a-\u202e\ufeff]/g, "").replace(/[\u202f\u00a0]/g, " ");
export const NOT_TRANSCRIBED = "(voice note, not transcribed)";

/** What WhatsApp itself writes. "Place the logo on the left" and "chats must be end-to-end encrypted" are the client's own words. */
const NOTICE = /^\W*(?:messages (?:and calls|to this)[^]*end-to-end encrypted|.{1,40} created (?:this )?group\b|.{1,40} added you$|.{1,40} changed the (?:subject|group name|group description)\b|(?:you|\+[\d ()-]{7,20}) left(?: the group)?\.?$)/i;

export function parseChat(raw: string): ChatMsg[] {
  const out: ChatMsg[] = [], lines = clean(raw).split(/\r?\n/), shot = SHOT.test(lines.find(l => l.trim()) ?? "") && lines.some(l => /^Client:/.test(l));
  for (const line of lines) {
    const s = shot && line.match(SHOT); if (s) { out.push({ i: out.length, date: "", time: "", sender: s[1], text: s[2].trim() }); continue; }
    const m = line.match(IOS) ?? line.match(ANDROID);
    if (m) out.push({ i: out.length, date: m[1], time: m[2].trim(), sender: m[3].trim(), text: m[4].trim() });
    else if (out.length && line.trim()) out[out.length - 1].text += "\n" + line.trim();
  }
  const kept: ChatMsg[] = [];
  for (const x of out) {
    const t = x.text.trim();
    if (!t || SKIP.test(t) || NOTICE.test(t) || t.toLowerCase() === `${x.sender.toLowerCase()} left`) continue;
    const a = t.match(ATTACH);
    if (a) { const file = (a[1] ?? a[2]).trim(); if (!AUDIO_EXT.test(file)) continue; kept.push({ ...x, media: file, text: NOT_TRANSCRIBED }); continue; }
    kept.push(x);
  }
  return kept.map((x, i) => ({ ...x, i }));
}

export const isChat = (raw: string) => parseChat(raw.slice(0, 4000)).length >= 2;

export function senders(msgs: ChatMsg[]): string[] {
  const seen: string[] = [];
  for (const m of msgs) if (!seen.includes(m.sender)) seen.push(m.sender);
  return seen;
}
export const dates = (msgs: ChatMsg[]) => [...new Set(msgs.map(m => m.date))];
/** The person who did not send the first message is usually the freelancer. */
export const guessMe = (msgs: ChatMsg[]) => { const all = senders(msgs); return all.every(s => s === "Client" || s === "Me") ? "Me" : all[1] ?? ""; };

const YES = /^(?:ha+n?|haan+ ?(?:ji|bhai|sir)?|ha ji|ji|ji haan|yes+|yeah|yep|yup|ok+|okay|okk|oke|k+|done|sure|fine|theek hai|theek h|thik hai|thik h|acha|accha|sahi hai|chalega|perfect|correct|confirmed?|bilkul|avunu|sare|sari|cool|great|हाँ|हां|हा|जी|जी हाँ|ठीक है|అవును|సరే|(?:👍|👌|✅|☑️?|🙏)[\u{1F3FB}-\u{1F3FF}]?)(?:[ ,]+(?:sir|bhai|bro|ji|madam|boss|anna|haan|yes|ok|okay|please|cha(?:hiye|hie|iye|hye|ie)|ka+[vw]a+li+|चाहिए|కావాలి))?[.! ]*(?:👍|👌|✅|🙏|[\u{1F3FB}-\u{1F3FF}]|\ufe0f)*$/iu;
/** Words that say yes, not only "I have seen it". */
const FIRM = /^(?:ha+n?\b|ji haan|yes|yeah|yep|yup|correct|confirm|bilkul|avunu|हाँ|हां|जी हाँ|అవును)/iu;
const CHOICE = /\b(?:or|ya|leda|leka)\b(?!\s+(?:not|no|na?hi+n?)\b)|\bvs\b|या|లేదా/i;
const OPEN = /\b(?:what|which|when|where|who|why|how(?: many| much)?|kya cha(?:hiye|hie|iye|hye|ie)|kaun ?s[aie]|kab|kitn[aei]|kaise|kahan|enti|emiti|evaru|eppudu|enni|entha|ela|ekkada)\b|कब|कितन|कौन|कहाँ|कैसे|ఎప్పుడు|ఎంత|ఎన్ని|ఏది|ఎలా/i;
const MONEY = /₹|\b(?:rs|inr)\.?\s?\d|\$\s?\d|\d\s?(?:k|lakhs?|rupees|rs)\b|\b(?:extra charge|extra cost|advance|quotation|total price)\b/i;
const TAKEN_BACK = /^(?:no\b|na?hi+n?|wait|actually|sorry|not now|vaddh?u|kadu|नहीं|వద్దు)/i;
/** A short answer that could belong to more than one question, or that does not answer the question. */
export interface Doubt { start: number; end: number; said: string; question: string; why: string; about: string[] }
const asks = (t: string) => t.split(/(?<=\?)\s*|\n+/).map(x => x.trim()).filter(x => x.includes("?"));
/** What a question is about, so that a later clear answer closes it. */
const TOPIC: [RegExp, string][] = [[/razorpay|upi|cash|gateway|stripe|paytm/i, "gateway"], [/login|account/i, "accounts"], [/page/i, "pages"], [/₹|budget|price|cost/i, "budget"], [/when|date|deadline|kab/i, "deadline"], [/logo|photo|image|content/i, "content"], [/host|domain/i, "hosting"], [/deliver|pick ?up/i, "fulfilment"], [/colou?r|design/i, "design"]];

const topics = (t: string) => TOPIC.filter(([re]) => re.test(t)).map(x => x[1]);
/** "Sorry, budget is 40k" after a yes about Razorpay changes the budget, not the yes. */
const sameTopic = (q: string, t: string) => { const b = topics(t); return !b.length || topics(q).some(x => b.includes(x)); };

/** Which question a short "yes" answers, or why that is not certain. */
function pairOf(pool: ChatMsg[], k: number, me: string, isClient: (m: ChatMsg) => boolean): { q?: string; doubt?: string; about?: string } {
  const said = pool[k].text.trim(), qs: string[] = []; let gap = false, seen = 0;
  for (let j = k - 1; j >= 0 && seen < 3; j--) {
    const x = pool[j]; seen++;
    if (isClient(x)) { if (x.sender === pool[k].sender && (YES.test(x.text.trim()) || x.text.trim().split(/\s+/).length > 3)) break; continue; }
    if (x.sender !== me) continue;
    const found = asks(x.text); qs.unshift(...found);
    if (found.length && dates(pool.slice(j, k + 1)).length > 2) gap = true;
  }
  // "The dashboard will cost ₹5,000 extra. Okay?": the question alone says too little.
  if (!qs.length) return {};
  const last = pool.slice(Math.max(0, k - 3), k).reverse().find(x => x.sender === me && x.text.includes("?"))!.text.trim();
  const all = qs.join(" "), next = pool.slice(k + 1, k + 4).find(isClient);
  if (qs.length > 1) return { doubt: `You asked ${qs.length} questions before this short answer, so it is not certain which one it answers.`, about: all };
  if (next && next.sender === pool[k].sender && TAKEN_BACK.test(next.text.trim()) && next.text.length < 60 && sameTopic(last, next.text)) return { doubt: "The client said something different right after this.", about: last };
  if (CHOICE.test(qs[0])) return { doubt: "You offered a choice, and a yes does not say which one.", about: qs[0] };
  if (OPEN.test(qs[0]) && !/\b(?:okay|ok|fine|right|correct|theek|sahi|chalega)\s*\?/i.test(qs[0])) return { doubt: "This question needs more than a yes.", about: qs[0] };
  if (MONEY.test(last) && !FIRM.test(said)) return { doubt: "This is about money, and the answer may only mean “I have seen it”. Get a clear yes.", about: last };
  if (gap) return { doubt: "Days passed between the question and this answer.", about: last };
  return { q: last };
}
/** A short answer that opens with a small number and says nothing else that could be counted. */
const PAGE_COUNT = /^(?:(?:around|about|maybe|max(?:imum)?|only|just|i think|bas|sirf)\s+)?(?:\d{1,2}|two|three|four|five|six|seven|eight|nine|ten|do|teen|chaar|paanch|chhe|saat|aath|das)(?=$|[\s.!,])(?!\s*(?:k\b|days?|weeks?|months?|din|lakhs?|hazaar|thousand|velu|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|pages?\b))(?:\s+(?:should|will|is|are|be|enough|fine|ok(?:ay)?|good|max(?:imum)?|only|for|now|kaafi|bas|cha(?:hiye|hie|iye|hye|ie)|hai|chalu|ka+[vw]a+li+|please|sir|ji|do|to|start|with))*[.! ]*$/i;
/** Your one question right before it, when it asks for this. */
const PLAIN = "how|many|much|what|whats|is|are|s|the|a|do|does|you|u|your|want|need|like|will|would|should|have|has|for|on|in|of|it|this|and|so|ok|okay|please|sir|hi|hello|then|number|total|overall|maximum|max|approximate|approx|rough|roughly|about|exact|site|website|project|app|work|logo|there|be|can|share|tell|me|us|kitna|kitne|kitni|cha(?:hiye|hie|iye|hye|ie)|hai|aapka|aap|ka|ki|ke|ko|bhai|enni|entha|ka+[vw]a+li+|mee|meeku|undali|mind|whole|entire|full|complete";
/** Only a question about this one thing counts. "Ad budget", "products per page" and "pages and revisions" ask for something else. */
const onlyAbout = (q: string, thing: string) => new RegExp(`\\b(?:${thing})\\b`, "i").test(q) && !q.toLowerCase().replace(/[^\p{L}\p{M}\s]/gu, " ").split(/\s+/).some(w => w && !new RegExp(`^(?:${PLAIN}|${thing})$`).test(w));
/** "25000": an amount with no word or sign that says it is money. */
const BARE_SUM = /^(?:(?:around|about|max(?:imum)?|up ?to|only|bas|sirf)\s+)?\d[\d,]{2,8}(?:\s+(?:only|max(?:imum)?|tak|hai|total|sir|ji))*[.! ]*$/i;
function askedFor(thing: string, pool: ChatMsg[], k: number, me: string): string | undefined {
  const was = pool[k - 1]; if (!was || was.sender !== me) return;
  const qs = asks(was.text); return qs.length === 1 && onlyAbout(qs[0], thing) ? qs[0] : undefined;
}
export const JOIN = "\n\n";

/**
 * Builds the client text. A short "yes" from the client right after your question is read
 * together with that question ("Razorpay okay?" + "haan"), and labelled so the evidence shows it.
 * The newest messages are kept when the text is too long.
 */
export function clientText(msgs: ChatMsg[], opts: ChatOpts | string, maxArg = 20000) {
  const o: ChatOpts = typeof opts === "string" ? { me: opts, max: maxArg } : opts;
  const max = o.max ?? 20000;
  const startIdx = o.from ? Math.max(0, msgs.findIndex(m => m.date === o.from)) : 0;
  const pool = msgs.slice(startIdx);
  const isClient = (m: ChatMsg) => m.sender !== o.me && !(o.exclude ?? []).includes(m.sender);
  const segs: ChatMsg[] = [];
  const open = new Map<number, { question: string; why: string }>();
  let untranscribed = 0;
  pool.forEach((m, k) => {
    if (!isClient(m)) return;
    if (m.media && m.text === NOT_TRANSCRIBED) { untranscribed++; return; }
    if (YES.test(m.text.trim())) {
      const p = pairOf(pool, k, o.me, isClient);
      if (p.q) { segs.push({ ...m, text: `${p.q} → ${m.text.trim()}`, confirms: p.q }); return; }
      if (p.doubt) { open.set(m.i, { question: p.about!.replace(/\s+/g, " ").replace(/[“”]/g, "'").slice(0, 200), why: p.doubt }); segs.push(m); return; }
    }
    // "How many pages?", "Six should be enough": the number means nothing without the question.
    const asked = PAGE_COUNT.test(m.text.trim()) ? askedFor("pages?", pool, k, o.me) : BARE_SUM.test(m.text.trim()) ? askedFor("budget", pool, k, o.me) : undefined;
    if (asked) { segs.push({ ...m, text: `${asked} → ${m.text.trim()}`, confirms: asked }); return; }
    segs.push(m);
  });
  let keep = segs, dropped = 0;
  while (keep.length > 1 && keep.reduce((n, m) => n + m.text.length + JOIN.length, 0) > max) { keep = keep.slice(1); dropped++; }
  const spans: Span[] = [];
  let text = "";
  for (const m of keep) { if (text) text += JOIN; spans.push({ start: text.length, end: text.length + m.text.length, msg: m }); text += m.text; }
  const doubts: Doubt[] = spans.flatMap(s => { const d = open.get(s.msg.i); return d ? [{ start: s.start, end: s.end, said: s.msg.text.trim(), ...d, about: topics(d.question) }] : []; });
  return { text, spans, dropped, count: keep.length, untranscribed, doubts };
}

export const spanAt = (spans: Span[], i?: number) => (i === undefined ? undefined : spans.find(s => i >= s.start && i < s.end));

/** Replaces voice-note attachment lines in a raw export with their transcripts. */
export function insertTranscripts(raw: string, transcripts: Record<string, string>): string {
  return raw.split(/\r?\n/).map(line => {
    for (const [file, text] of Object.entries(transcripts)) {
      if (!line.includes(file)) continue;
      const t = "(voice note) " + text.replace(/\s+/g, " ").trim();
      return line.replace(new RegExp("<attached:\\s*" + file.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\s*>|" + file.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\s+\\(file attached\\)"), t);
    }
    return line;
  }).join("\n");
}
export const audioFiles = (raw: string) => [...new Set([...clean(raw).matchAll(/(?:<attached:\s*([^>]+?\.(?:opus|ogg|m4a|mp3|aac|wav|amr))\s*>|([^\s<>]+\.(?:opus|ogg|m4a|mp3|aac|wav|amr))\s+\(file attached\))/gi)].map(m => (m[1] ?? m[2]).trim()))];
