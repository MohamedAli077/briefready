import { analyze } from "./analyze";
import { dateKey, pageNames, toNumber } from "./details";
import type { Requirement } from "./types";

export type ChangeKind = "changed" | "new" | "removed" | "within" | "settled";
export interface Change { id: string; kind: ChangeKind; label: string; quote: string; start: number; end: number; signed?: string; why: string }

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const value = (r: Requirement) => {
  if (r.weightKey === "pages") { const said = r.text.match(/^Page count: (\d+)$/)?.[1]; if (said) return said; const n = (r.evidence ?? "").match(/(\w+)[- ]pag/i)?.[1] ?? ""; return String(toNumber(n) ?? (pageNames(r.evidence).length || norm(r.text))); }
  if (r.weightKey === "deadline" && dateKey(r.text)) return dateKey(r.text)!;
  return norm(r.text.includes(":") ? r.text.slice(r.text.indexOf(":") + 1) : r.evidence ?? r.text);
};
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

const PAIRS = /\b(terms|search|drag|before|privacy|pick|black|shipping|sign in|log ?in) (and|&) (conditions|filters?|drop|after|cookies?|white|returns|sign ?up|register)\b/gi;
/** Only the verb of a request ("add kar dena"): the thing itself was already found. */
const ONLY_VERB = /^(?:but\s+)?(?:no|without)\s+(?:any\s+)?(?:extra|more|additional)\b|^(?:bhi\s+|kuda\s+)?(?:add\s+)?(?:kar\s*(?:do|dena|dijiye|de|na)|chey(?:y?andi|yi|i)|pett?andi|karo|karna|karen|karwa do|please|it|them|na)$/i;
const NOT_WORK = /^(?:i|we|it|you|my|the budget|budget|please)?\s*(?:need|want|deliver|finish|complete|confirm|check|let me|tell|call|send me|know|think|wonder|budget|is\b|are\b|by\b|before\b|if\b|thanks?)/i;
/** Splits "a blog section, a wishlist and gift cards" into one entry per request, keeping each position. */
function requests(msg: string): { text: string; start: number; end: number }[] {
  const spans: { start: number; end: number }[] = [];
  const LEAD = /\b(?:also|add(?:ing)?|include|including|plus|one more|another|in addition|on top of that|can (?:we|you|i) (?:have|get|make|build))\b/i;
  for (const s of msg.matchAll(/[^.?!\n]+(?:\.(?=\d)[^.?!\n]+)*/g)) {
    const m = s[0].match(LEAD);
    if (!m || /\b(?:don'?t|do not|no need to|not)\s+$/i.test(s[0].slice(0, m.index))) continue;
    // "Coupon code ka option bhi add karo": in Hindi and Telugu the thing comes before the verb.
    if (ONLY_VERB.test(s[0].slice(m.index).trim())) {
      const head = s[0].slice(0, m.index).replace(/\s+(?:(?:ka|ki|ke|wala) (?:option|feature|page)|bhi|kuda|ko|ek|aur)(?=\s|$)/gi, x => " ".repeat(x.length)).trimEnd(), lead = head.match(/^(?:\s|\b(?:bhai|bhaiya|bro|sir|please|aur|bas|ek|chhota|chota|sa|inka|okati)\b)*/i)![0].length;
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
      const lead = raw.match(/^(?:\s|:|\b(?:also|and|please|can you|can we|could you|have|get|add(?:ing)?|include|including|plus|in addition|on top of that|to|i|we|want|need|would like|a|an|the|some)\b)*/i)?.[0].length ?? 0;
      const text = raw.slice(lead).replace(/\u0001/g, " ").replace(/\s*\b(?:too|as well|please|also)\s*$/i, "").trim();
      if (text.length > 2) out.push({ text, start: sp.start + from + lead, end: sp.start + c.i });
      from = c.i + c.n;
    }
  }
  return out.filter((r, i) => !out.slice(0, i).some(o => overlap(o, r)));
}

/**
 * Compares a later client message with the scope already confirmed.
 * Rule-based: it finds changed values, extra requests and dropped features. It cannot judge
 * whether a vague extra ("make it pop") is work, so the freelancer reviews every row.
 */
export function checkChange(signed: Requirement[], msg: string, type: string): Change[] {
  if (!msg.trim()) return [];
  const ok = signed.filter(r => r.status === "Confirmed");
  const a = analyze(msg, msg.length, type);
  const out: Omit<Change, "id">[] = [];
  const quote = (r: Requirement) => ({ quote: r.evidence ?? "", start: r.start ?? 0, end: r.end ?? 0 });

  for (const r of a.reqs) {
    if (r.status !== "Confirmed" || r.category === "objective" || !r.evidence) continue;
    const q = quote(r);
    const excl = r.text.match(/^Excluded:\s*(.+)$/i);
    if (excl) {
      const hit = ok.find(s => !s.text.startsWith("Excluded") && s.text.toLowerCase().includes(excl[1].toLowerCase()));
      if (hit) out.push({ kind: "removed", label: hit.text, ...q, signed: hit.text, why: "The client now says they do not want something that was confirmed. The price or timeline may change." });
      continue;
    }
    if (r.weightKey) {
      const prev = ok.find(s => s.weightKey === r.weightKey && !s.text.startsWith("Excluded"));
      if (!prev && r.category === "feature") { out.push({ kind: "new", label: r.text, ...q, why: "Not in the confirmed scope. This is extra work." }); continue; }
      if (!prev) { out.push({ kind: "settled", label: r.text, ...q, why: "Settles a decision that was still open." }); continue; }
      if (r.weightKey === "pages" ? samePages(prev, r) : prev.text === r.text || value(prev) === value(r)) out.push({ kind: "within", label: r.text, ...q, signed: prev.text, why: "Same as the confirmed scope." });
      else out.push({ kind: "changed", label: r.text, ...q, signed: prev.text, why: "Different from what was confirmed. Needs a new quote or a new date." });
      continue;
    }
    // The AI words items its own way ("Add a blog section" for "Blog"), so compare the meaning, not the exact text.
    const same = ok.find(s => s.text === r.text) ?? ok.find(s => s.category !== "objective" && !s.text.startsWith("Excluded") && covers(s.text, r.text));
    if (same) out.push({ kind: "within", label: r.text, ...q, signed: same.text, why: "Already in the confirmed scope." });
    else out.push({ kind: "new", label: r.text, ...q, why: "Not in the confirmed scope. This is extra work." });
  }

  // Every separate request in the message, including things the feature list does not know ("a wishlist").
  for (const p of requests(msg)) {
    if (out.some(o => overlap(o, p)) || NOT_WORK.test(p.text) || ONLY_VERB.test(p.text) || /^(?:it|this|that|them)\b/i.test(p.text)) continue;
    // "One more reel" is more than the four that were agreed.
    const same = /^(?:one|two|three|\d+)?\s*(?:more|another|extra|additional)\b/i.test(p.text) ? undefined : ok.find(s => !s.text.startsWith("Excluded") && covers(s.text, p.text));
    out.push(same
      ? { kind: "within", label: same.text, quote: msg.slice(p.start, p.end), start: p.start, end: p.end, signed: same.text, why: "Already in the confirmed scope." }
      : { kind: "new", label: "Extra request: " + p.text, quote: msg.slice(p.start, p.end), start: p.start, end: p.end, why: "Reads as a new request. Not in the confirmed scope." });
  }
  // Change of mind wording ("instead of", "switch to").
  for (const m of msg.matchAll(/\b(?:instead of|switch(?:ing)? to|change (?:it |the \w+ )?to|replace)\b[^.?!\n]*/gi)) {
    const span = { start: m.index!, end: m.index! + m[0].length };
    if (out.some(o => o.kind !== "within" && overlap(o, span))) continue;
    for (let i = out.length - 1; i >= 0; i--) if (out[i].kind === "within" && overlap(out[i], span)) out.splice(i, 1);
    out.push({ kind: "changed", label: "Change of decision: " + m[0].trim(), quote: m[0], ...span, why: "The client is changing something. Check which confirmed item it touches." });
  }
  return out.sort((x, y) => x.start - y.start).map((c, i) => ({ id: "C" + String(i + 1).padStart(2, "0"), ...c }));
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
