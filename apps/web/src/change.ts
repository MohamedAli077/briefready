import { ROMAN_THINGS } from "./roman";
import { ANSWER, THING_NAMES } from "./noticed";
import { analyze } from "./analyze";
import { dateKey, pageNames, toNumber } from "./details";
import { tiedIn } from "./stance";
import type { Requirement } from "./types";

export type ChangeKind = "changed" | "new" | "removed" | "within" | "settled";
export interface Change { id: string; kind: ChangeKind; label: string; quote: string; start: number; end: number; signed?: string; why: string;
  /** What the client tied it to: "only if it's free". */
  cond?: string }

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const value = (r: Requirement) => {
  if (r.weightKey === "pages") { const said = r.text.match(/^Page count: (\d+)$/)?.[1]; if (said) return said; const n = (r.evidence ?? "").match(/(\w+)[- ]pag/i)?.[1] ?? ""; return String(toNumber(n) ?? (pageNames(r.evidence).length || norm(r.text))); }
  if (r.weightKey === "deadline" && dateKey(r.text)) return dateKey(r.text)!;
  if (r.weightKey === "words") return norm(r.text.match(/\d[\d,]*(?:\s*(?:-|–|to)\s*\d[\d,]*)?/)?.[0] ?? r.text);
  return norm(r.text.includes(":") ? r.text.slice(r.text.indexOf(":") + 1) : r.evidence ?? r.text);
};
const lineOf = (t: string, i: number) => { const a = Math.max(...[".", "?", "!", "\n"].map(c => t.lastIndexOf(c, i - 1))) + 1, b = t.slice(i).search(/[.?!\n]/); return t.slice(a, b < 0 ? undefined : i + b); };
const overlap = (a: { start: number; end: number }, b: { start: number; end: number }) => a.start < b.end && b.start < a.end;
const samePages = (a: Requirement, b: Requirement) => {
  const names = (r: Requirement) => { const n = pageNames(r.evidence); return (n.length > 1 ? n : pageNames(r.text)).map(norm).sort(); };
  const x = names(a), y = names(b);
  return x.length > 1 && y.length > 1 ? x.join() === y.join() : value(a) === value(b);
};

const FILLER = /\b(?:a|an|the|some|one|more|another|extra|also|please|new|section|page|pages|feature|option|functionality|system|support|to|for|on|in|my|our|website|site|app|too|as well)\b/g;
const core = (s: string) => s.toLowerCase().replace(/^[^:]{2,20}:\s*/, "").replace(FILLER, " ").replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter(Boolean).map(w => (w.length > 3 ? w.replace(/s$/, "") : w));
/** True when the agreed item already covers the asked one ("a wishlist" and "Wishlist page"). */
export const covers = (agreed: string, asked: string) => { const a = new Set(core(agreed)), b = core(asked); return b.length > 0 && b.every(w => a.has(w)); };

const DO = "(?:add|take out|leave out|get rid of|keep(?!\\s+(?:it|that|this|them)\\b)|remove|delete|drop|include|fix|integrate|build|create|replace|renew|upload|(?:we|i) (?:also )?(?:need|want|would like)|(?:do not|don'?t|don’t) (?:remove|delete|drop|add))";
const JOIN = new RegExp(`(?<!\\b(?:add|remove|delete|edit|create|upload|change|update|view|to))(?:\\s*[,;]\\s*(?:and\\s+|but\\s+|also\\s+|then\\s+)?|\\s+(?:and|but|then|plus)\\s+)(?=(?:(?:also|please|then|just|can you|could you|kindly)\\s+){0,3}${DO}\\b)|(?<=\\b(?:do|dena|dijiye|karo|hai|hain|raha|rahi|hatao|na?hi|andi|cheyy?andi|ledh?u)),?\\s+(?:aur|mariyu|और|మరియు)\\s+`, "gi");
/**
 * "The checkout is broken and please add a wishlist" is two messages in one. Every part becomes its own sentence, and every
 * letter keeps its place, so quotes still point at the client's own words. A sentence that opens with "if" stays whole.
 */
export const clauses = (msg: string) => msg.replace(/[^.?!।\n]+/g, s => (/^\s*(?:only\s+)?(?:if|when|once|after|until|unless|agar|provided|as long as)\b/i.test(s) ? s : s.replace(JOIN, (m, i: number) => (/\b(?:if|provided|as long as|unless)\b/i.test(s.slice(0, i)) && /^\s*(?:[,;]\s*)?(?:and\s+)?keep (?:to )?(?:the |our )?(?:same|current|original|date|deadline|price|budget|delivery)\b/i.test(s.slice(i)) ? m : "." + " ".repeat(m.length - 1)))));
const TIE = "(?:only (?:if|when|after|once)|if|provided(?: that)?|providing|as long as|unless|on (?:the )?condition(?: that)?|subject to)";
const COND = new RegExp(`\\s*,?\\s*\\b(?:but\\s+)?(${TIE}\\b(?!\\s+(?:possible|you (?:can|could|want|like)\\b(?!\\s+(?:also\\s+)?(?:deliver|finish|complete|launch|do|make|keep|give|save|reduce|manage|have)\\b)|needed|required)\\b)[^.?!\\n]*)`, "i"), COND_FIRST = new RegExp(`^\\s*(${TIE}\\b(?!\\s+(?:possible|you (?:can|could|want|like)\\b(?!\\s+(?:also\\s+)?(?:deliver|finish|complete|launch|do|make|keep|give|save|reduce|manage|have)\\b))\\b)[^,.?!\\n]*),`, "i");
/** The condition in one sentence, and where it is. */
const tied = (s: string) => { const own = tiedIn(s); if (own) return own; const f = s.match(COND_FIRST); if (f) return { text: f[1].trim(), from: 0, to: f[0].length }; const m = s.match(COND); return m && m.index! > 0 ? { text: m[1].trim(), from: m.index!, to: s.length } : undefined; };
/** "Please remove the gallery": the name of the thing. */
const REMOVE = /^\s*(?:(?:please|also|and|but|ok(?:ay)?|sorry|actually|now|then|just|kindly|can you|could you|we want to|i want to|let'?s)[\s,]+)*(?:remove|drop|delete|cancel|skip|take out|leave out|get rid of)\s+(?:the\s+|our\s+|that\s+|this\s+)?([^.?!,\n]{3,60}?)(?:\s+(?:from|too|also|please|completely|now|instead|for now)\b.*)?$/i;
/** The sentence without its condition. Blanks keep every place the same. */
const blank = (s: string, c = tied(s)) => (c ? s.slice(0, c.from) + " ".repeat(c.to - c.from) + s.slice(c.to) : s);
/** Words that make a request bigger or smaller, so they have to stay in it. "Page" and "section" say nothing new. */
const says = (label: string, phrase: string) => { const has = new Set(core(label)); return core(phrase).some(w => w.length > 1 && !has.has(w) && !/^(?:it|that|this|with|and|of|at|is|be|kar|do|karo|ka|ki|bhi|user|account|customer|login|log|panel|online|booking|payment|free|same|price|budget|instead|now|you|can|we|i|need|want)$/.test(w)); };

const PAIRS = /\b(add|terms|search|drag|before|privacy|pick|black|shipping|sign in|log ?in) (and|&) (remove|edit|delete|update|conditions|filters?|drop|after|cookies?|white|returns|sign ?up|register)\b/gi;
/** Only the verb of a request ("add kar dena"): the thing itself was already found. */
const ONLY_VERB = /^(?:but\s+)?(?:no|without)\s+(?:any\s+)?(?:extra|more|additional)\b|^(?:bhi\s+|kuda\s+)?(?:add\s+)?(?:kar\s*(?:do|dena|dijiye|de|na)|(?:jod|daal|laga)\s+(?:do|dena|dijiye|de)(?:\s+na)?|kalap\w+|badha\s?(?:do|dena|dijiye|o)|(?:ऐड|एड) कर\S*(?:\s+(?:दो|दीजिए|देना|दें))?|యాడ్ చే\S*|जोड़\S*(?:\s+(?:दो|दीजिए|देना|दें))?|लगा (?:दो|दीजिए|देना)|పెట్టండి|జోడించండి|కలపండి|chey(?:y?andi|yi|i)|pett?andi|karo|karna|karen|karwa do|please|it|them|na)$/i;
const NOT_WORK = /^(?:i|we|it|you|my|the budget|budget|please)?\s*(?:keep (?:the |it )?(?:at |in |within )?(?:the )?(?:same|price|budget|cost|date)|need|want|deliver|finish|complete|confirm|check|let me|tell|call|send me|know|think|wonder|budget|is\b|are\b|by\b|before\b|if\b|thanks?)/i;
/** Splits "a blog section, a wishlist and gift cards" into one entry per request, keeping each position. */
function requests(whole: string): { text: string; start: number; end: number }[] {
  // What it depends on is kept apart from what is asked. Blanks keep every place the same.
  const msg = whole.replace(/[^.?!\n]+(?:\.(?=\d)[^.?!\n]+)*/g, s => blank(s));
  const spans: { start: number; end: number }[] = [];
  const LEAD = /\b(?:also|add(?:ing)?|include|including|plus|one more|another|in addition|on top of that|can (?:we|you|i) (?:have|get|make|build)|jod (?:do|dena|dijiye|de)|daal (?:do|dena|dijiye|de)|laga (?:do|dena|dijiye|de)|pett?andi|kalap\w+)\b|(?<=\bpages?\s)badha\s?(?:do|dena|dijiye|o)\b|(?:ऐड|एड) कर\S*|యాడ్ చే\S*|जोड़\S*|लगा (?:दो|दीजिए|देना)|పెట్టండి|జోడించండి|కలపండి/i;
  for (const s of msg.matchAll(/[^.?!\n]+(?:\.(?=\d)[^.?!\n]+)*/g)) {
    const m = s[0].match(LEAD);
    if (!m || /\b(?:don'?t|do not|no need to|not)\s+$/i.test(s[0].slice(0, m.index))) continue;
    // "Coupon code ka option bhi add karo": in Hindi and Telugu the thing comes before the verb.
    if (ONLY_VERB.test(s[0].slice(m.index).trim())) {
      const head = s[0].slice(0, m.index).replace(/\s+(?:(?:ka|ki|ke|wala) (?:option|feature|page)|bhi|kuda|ko|ek|aur)(?=\s|$)/gi, x => " ".repeat(x.length)).trimEnd(), lead = head.match(/^(?:\s|\b(?:bhai|bhaiya|bro|sir|please|aur|bas|ek|chhota|chota|sa|inka|okati|uski jagah|iski jagah|uske badle|daani badulu|dani badulu)\b|.*\b(?:mat (?:hatana|hatao|nikalna|nikalo)|teeseyakandi|tiyakandi)\b[\s,]*(?:aur|mariyu|and|kani|lekin)?)*/i)![0].length;
      if (head.length - lead > 2) spans.push({ start: s.index! + lead, end: s.index! + head.length });
      continue;
    }
    spans.push({ start: s.index! + m.index!, end: s.index! + s[0].length });
  }
  // "Please add:" followed by a bulleted list
  for (const m of msg.matchAll(/\b(?:add|include|also)\b[^\n]*:\s*\n((?:\s*(?:[-*•]|\d+[.)])\s+[^\n]+\n?)+)/gi)) {
    let at = m.index! + m[0].length - m[1].length;
    for (const line of m[1].split("\n")) { const lead = line.match(/^\s*(?:[-*•]|\d+[.)])\s+/)?.[0].length ?? 0; if (line.trim()) spans.push({ start: at + lead, end: at + line.length }); at += line.length + 1; }
  }
  const out: { text: string; start: number; end: number }[] = [];
  for (const sp of spans) {
    const body = msg.slice(sp.start, sp.end).replace(PAIRS, m => m.replace(/ /g, "\u0001"));
    let at = 0;
    const cuts = [...body.matchAll(/,(?!\d)\s*(?:and\s+)?|\s+(?:and|&|plus|as well as)\s+/gi)].filter(c => {
      const before = body.slice(at, c.index), after = body.slice(c.index! + c[0].length);
      // "for customers and admins" is one request, "a blog and a wishlist" is two.
      const joined = !c[0].includes(",") && /\b(?:for|between|with|from)\s+\S+(?:\s\S+)?$/i.test(before) && !/^(?:a|an|the|also|add|\d)\b/i.test(after);
      if (!joined) at = c.index! + c[0].length;
      return !joined;
    });
    let from = 0;
    for (const c of [...cuts.map(c => ({ i: c.index!, n: c[0].length })), { i: body.length, n: 0 }]) {
      const raw = body.slice(from, c.i);
      const lead = raw.match(/^(?:\s|:|\b(?:also|and|please|can you|can we|could you|have|get|do|make|write|design|add(?:ing)?|include|including|plus|in addition|on top of that|to|i|we|want|need|would like|a|an|the|some)\b)*/i)?.[0].length ?? 0;
      const text = raw.slice(lead).replace(/\u0001/g, " ").replace(/\s*\b(?:too|as well|please|also|instead)\s*$/i, "").trim();
      if (text.length > 2) out.push({ text, start: sp.start + from + lead, end: sp.start + c.i });
      from = c.i + c.n;
    }
  }
  return out.filter((r, i) => !out.slice(0, i).some(o => overlap(o, r)));
}

const COUNTED = /^(?:pages|pieces|words|count|length|duration|products)$/, MORE_OF = /\b(?:other|more|extra|additional|another|remaining|rest of)\b/i;
/**
 * Compares a later client message with the scope already confirmed.
 * Rule-based: it finds changed values, extra requests and dropped features. It cannot judge
 * whether a vague extra ("make it pop") is work, so the freelancer reviews every row.
 */
export function checkChange(signed: Requirement[], raw: string, type: string): Change[] {
  if (!raw.trim()) return [];
  const msg = clauses(raw), asks = requests(msg);
  const ok = signed.filter(r => r.status === "Confirmed");
  const a = analyze(msg, msg.length, type);
  const out: Omit<Change, "id">[] = [];
  const limits = [...msg.matchAll(/[^.?!।\n]+(?:\.(?=\d)[^.?!।\n]+)*/g)].flatMap(s => { const c = tied(s[0]); return c ? [{ start: s.index! + c.from, end: s.index! + c.to, asks: REMOVE.test(blank(s[0], c)) || asks.some(p => p.start < s.index! + s[0].length && s.index! < p.end) }] : []; });
  const quote = (r: Requirement) => ({ quote: r.evidence ?? "", start: r.start ?? 0, end: r.end ?? 0 });

  for (const r of a.reqs) {
    if (r.status !== "Confirmed" || r.category === "objective" || !r.evidence) continue;
    const q = quote(r);
    // "Add a gallery only if the total stays under 45,000": the amount belongs to the condition, it is not a new budget. The same for a date.
    if ((r.weightKey === "budget" || r.weightKey === "deadline") && limits.some(c => c.asks && q.start < c.end && c.start < q.end)) continue;
    const excl = r.text.match(/^Excluded:\s*(.+)$/i);
    if (excl) {
      const hit = ok.find(s => !s.text.startsWith("Excluded") && s.text.toLowerCase().includes(excl[1].toLowerCase()));
      if (hit) out.push({ kind: "removed", label: hit.text, ...q, signed: hit.text, why: "The client now says they do not want something that was confirmed. The price or timeline may change." });
      continue;
    }
    // "Also do the other 10 page templates": more than was agreed, not the answer to an open question.
    if (COUNTED.test(r.weightKey ?? "") && /\b\d+ (?:more|extra|additional|other)\b/i.test(q.quote) && !asks.some(p => overlap(p, q))) { out.push({ kind: "new", label: "Extra request: " + r.text.replace(/^[^:]*: /, ""), ...q, why: "More than what was agreed. This is extra work." }); continue; }
    if (COUNTED.test(r.weightKey ?? "") && asks.some(p => overlap(p, q))) {
      const line = lineOf(msg, q.start), one = r.weightKey === "pages" && ok.some(s => /\b(?:home ?page|landing page|single page|one[- ]page(?:r)?)\b/i.test(s.text + " " + (s.evidence ?? "")));
      if (MORE_OF.test(line) || (one && /\b(?:also|add|include|plus|too|as well)\b/i.test(line))) continue;
    }
    if (r.weightKey) {
      const prev = ok.find(s => s.weightKey === r.weightKey && !s.text.startsWith("Excluded"));
      if (!prev && r.category === "feature") { out.push({ kind: "new", label: r.text, ...q, why: "Not in the confirmed scope. This is extra work." }); continue; }
      if (!prev) { out.push({ kind: "settled", label: r.text, ...q, why: "Settles a decision that was still open." }); continue; }
      // "Add Stripe" does not say that the first one goes away.
      if (r.weightKey === "gateway" && value(prev) !== value(r) && /\b(?:add|integrate|include|also|as well|second|another|too)\b/i.test(lineOf(msg, q.start)) && !/\b(?:instead|replace|switch|change|remove)\b/i.test(lineOf(msg, q.start))) { out.push({ kind: "new", label: r.text.replace(/^Payment gateway:\s*/i, "") + " as one more payment gateway", ...q, why: `“${prev.text}” was agreed, and the client did not say to drop it. Ask whether both should work.` }); continue; }
      if (r.weightKey === "pages" ? samePages(prev, r) : prev.text === r.text || value(prev) === value(r)) out.push({ kind: "within", label: r.text, ...q, signed: prev.text, why: "Same as the confirmed scope." });
      else out.push({ kind: "changed", label: r.text, ...q, signed: prev.text, why: "Different from what was confirmed. Needs a new quote or a new date." });
      continue;
    }
    // The AI words items its own way ("Add a blog section" for "Blog"), so compare the meaning, not the exact text.
    const same = ok.find(s => s.text === r.text) ?? ok.find(s => s.category !== "objective" && !s.text.startsWith("Excluded") && covers(s.text, r.text));
    if (same) out.push({ kind: "within", label: r.text, ...q, signed: same.text, why: "Already in the confirmed scope." });
    // "Gallery mat hatana": nothing to add, only something to leave alone.
    // "Boss approved the design": news about the work, not more of it.
    else if (/^The client wants to keep this/.test(r.why) || ANSWER.test(r.text)) continue;
    // "Wishlist add karo": named the way the client wrote it, like every other request.
    else { const own = (ROMAN_THINGS.has(r.text) || THING_NAMES.has(r.text)) && asks.find(p => p.text.toLowerCase() === r.text.toLowerCase() && overlap(p, q)); out.push({ kind: "new", label: own ? "Extra request: " + own.text : r.text, ...q, why: "Not in the confirmed scope. This is extra work." }); }
  }

  // Every separate request in the message, including things the feature list does not know ("a wishlist").
  for (const p of asks) {
    if (out.some(o => overlap(o, p)) || NOT_WORK.test(p.text) || ONLY_VERB.test(p.text) || /^(?:it|this|that|them)\b/i.test(p.text)) continue;
    // "One more reel" is more than the four that were agreed.
    const same = /^(?:one|two|three|\d+)?\s*(?:more|another|extra|additional)\b/i.test(p.text) ? undefined : ok.find(s => !s.text.startsWith("Excluded") && covers(s.text, p.text));
    out.push(same
      ? { kind: "within", label: same.text, quote: msg.slice(p.start, p.end), start: p.start, end: p.end, signed: same.text, why: "Already in the confirmed scope." }
      : { kind: "new", label: "Extra request: " + p.text, quote: msg.slice(p.start, p.end), start: p.start, end: p.end, why: "Reads as a new request. Not in the confirmed scope." });
  }
  // "Extra charge lekapothe booking pettandi": wanted, but only under the client's condition.
  for (const r of a.reqs) {
    const want = r.text.match(/^Only if: (.+)$/)?.[1]; if (!want || r.start === undefined) continue;
    if (out.some(o => overlap(o, { start: r.start!, end: r.end! }))) continue;
    const same = ok.find(s => !/^(?:Excluded|Later|Only if)/.test(s.text) && covers(s.text, want));
    out.push(same ? { kind: "within", label: same.text, ...quote(r), signed: same.text, why: "Already in the confirmed scope." } : { kind: "new", label: want, ...quote(r), why: "Not in the confirmed scope. This is extra work." });
  }
  // "Remove the gallery": things the feature list does not know, but the agreement does.
  for (const s of msg.matchAll(/[^.?!\n]+/g)) {
    const m = blank(s[0]).trimEnd().match(REMOVE), hit = m && ok.find(x => x.category !== "objective" && !x.weightKey && !/^(?:Excluded|Later)/.test(x.text) && covers(x.text, m[1])); if (!hit) continue;
    const start = s.index! + s[0].length - s[0].trimStart().length, span = { start, end: s.index! + s[0].trimEnd().length };
    // "Remove the blog only if we can save 4,000" is a removal with a condition, not a wish to keep it.
    if (tied(s[0])) for (let i = out.length - 1; i >= 0; i--) if (out[i].kind === "within" && out[i].signed === hit.text && overlap(out[i], span)) out.splice(i, 1);
    // "Sorry, keep it" came after it.
    if (!out.some(o => (o.kind === "removed" || o.signed === hit.text) && overlap(o, span))) out.push({ kind: "removed", label: hit.text, quote: "", ...span, signed: hit.text, why: "The client now says they do not want something that was confirmed. The price or timeline may change." });
  }
  // "Admin dashboard with analytics" is more than an admin dashboard, so the client's own words are the name of the work.
  for (const p of asks) {
    const fresh = out.filter(o => o.kind === "new" && !o.label.startsWith("Extra request: ") && !/ as one more payment gateway$/.test(o.label) && overlap(o, p));
    if (fresh.length === 1 && says(fresh[0].label, p.text)) Object.assign(fresh[0], { label: "Extra request: " + p.text, start: Math.min(p.start, fresh[0].start), end: Math.max(p.end, fresh[0].end) });
  }
  // "A blog with comments": the blog was agreed, the comments were not.
  for (const p of asks) {
    const more = p.text.match(/\b(?:with|including)\s+(.+)$/i)?.[1], i = more ? out.findIndex(o => o.kind === "within" && o.signed && overlap(o, p)) : -1; if (!more || i < 0) continue;
    const was = out[i], agreed = ok.filter(x => !/^(?:Excluded|Later)/.test(x.text)).map(x => x.text + " " + (x.evidence ?? "")).join(" "); if (!says(agreed, more)) continue;
    out[i] = { ...was, kind: "new", label: "Extra request: " + p.text, start: p.start, end: p.end, why: `“${was.signed}” was agreed, but the agreement does not mention “${more}”. That part can be extra work.`, signed: undefined };
  }
  for (const s of msg.matchAll(/[^.?!\n]+(?:\.(?=\d)[^.?!\n]+)*/g)) { const c = tied(s[0]); if (c) for (const o of out) if ((o.kind === "new" || o.kind === "removed") && !o.cond && o.start < s.index! + s[0].length && s.index! < o.end) { o.cond = c.text; o.why += ` The client wants it only on a condition: “${c.text}”.`; } }
  // Change of mind wording ("instead of", "switch to").
  for (const m of msg.matchAll(/[^.?!\n]*\b(?:k[eio] (?:badle|bajaye?)|badulu)\b[^.?!\n]*|\b(?:instead of|switch(?:ing)? to|change (?:it |the \w+ )?to|replace)\b[^.?!\n]*/gi)) {
    const span = { start: m.index!, end: m.index! + m[0].length };
    if (out.some(o => o.kind !== "within" && overlap(o, span))) continue;
    // "24 May instead of 10 May": the new day is already listed.
    if (/^instead of/i.test(m[0].trim()) && out.some(o => o.kind === "changed" && o.end <= span.start && !/[.?!\n]\s/.test(msg.slice(o.end, span.start)))) continue;
    for (let i = out.length - 1; i >= 0; i--) if (out[i].kind === "within" && overlap(out[i], span)) out.splice(i, 1);
    out.push({ kind: "changed", label: "Change of decision: " + m[0].trim(), quote: m[0], ...span, why: "The client is changing something. Check which confirmed item it touches." });
  }
  return out.sort((x, y) => x.start - y.start).map((c, i) => ({ id: "C" + String(i + 1).padStart(2, "0"), ...c, quote: raw.slice(c.start, c.end) || c.quote }));
}

/** The request in plain words, for messages and for the updated scope. */
export const name = (c: Change) => { const t = c.label.replace(/^Extra request:\s*/i, ""); return t.charAt(0).toUpperCase() + t.slice(1); };

export function changeReply(cs: Change[]): string {
  const g = (k: ChangeKind) => cs.filter(c => c.kind === k);
  const L = ["Thanks for the update! I checked it against the scope you confirmed.", ""];
  if (g("changed").length) L.push("Changes to something we agreed:", ...g("changed").map(c => `• ${c.label.trim()}${c.signed ? ` (we agreed: ${c.signed})` : ""}`), "");
  if (g("new").length) L.push("New work, not in the agreed scope:", ...g("new").map(c => `• ${name(c)}`), "");
  if (g("removed").length) L.push("Removed from the scope:", ...g("removed").map(c => `• ${c.label}`), "");
  if (g("settled").length) L.push("Noted, this answers something that was open:", ...g("settled").map(c => `• ${c.label}`), "");
  if (g("within").length && (g("changed").length || g("new").length || g("removed").length)) L.push("Already included, no change:", ...g("within").map(c => `• ${name(c)}`), "");
  if (g("settled").length && !g("changed").length && !g("new").length && !g("removed").length) L.push("This does not change what we agreed.");
  else if (g("within").length && !g("changed").length && !g("new").length && !g("removed").length) L.push("Everything here is already in the agreed scope, so no change is needed.");
  else L.push("These affect the price and the delivery date. I will send an updated quote. Reply YES to go ahead with the change, or tell me to keep the original scope.");
  return L.join("\n");
}
