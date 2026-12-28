import { CLASH } from "./people";
import { covers } from "./change";
import { fullText, HALFWAY, THEN_WORK, isBudget, isConflict, isDayAgain, pageNames, sameValue, toNumber } from "./details";
import { sameThing } from "./noticed";
import { NOT_NOW } from "./stance";
import { NAMES } from "./verdict";
import { dayKey } from "./settle";
import { sumOf } from "./sums";
import { answeredBy, counted, givenBack, leftOut } from "./tidy";
import { UNSEEN, WATCH } from "./watchouts";
import type { Requirement, Status } from "./types";

const PICTURE = /screen ?shot|image|picture|\bpics?\b|photo|reference|mock ?up|sketch|attach|\blink\b|https?:|\b(?:same|match\w*|copy|like)\b/i;
/** Wishes for later, exclusions and unclear short answers: the AI may not turn these into agreed work. */
const held = (r: Requirement) => NOT_NOW.test(r.text) || /^Short answer:/.test(r.text);

/** Identifies an item across re-runs of the analysis, where ids are not stable. */
export const signature = (r: Requirement) => (r.weightKey ?? "") + "|" + (r.evidence ?? r.text).trim().toLowerCase();
/** Which feature the words are about, whatever the AI calls it: "Table reservation" from "table booking" is still the booking. */
const about = (s: string) => NAMES.filter(([, re]) => re.test(s)).map(([n]) => n);
/** The AI quotes the old wish, or the very words the rules read as a no. A wish that comes later is a new one. */
const overlapsOrBefore = (a: Requirement, k: Requirement) => a.start !== undefined && k.start !== undefined && (a.start <= k.start || a.start < k.end!);
const overlaps = (a: Requirement, b: Requirement) => a.start !== undefined && b.start !== undefined && a.start < b.end! && b.start < a.end!;

/** "Add a blog section" is a feature. Only a number of pages, a list of them, or a short answer like "5" settles the page count. */
const saysPages = (r: Requirement) => {
  const q = r.evidence ?? "", n = (w?: string) => !!w && toNumber(w) !== undefined;
  return pageNames(q).length > 1 || [...q.matchAll(/(\w+)[- ](?:\w+[- ])?pages?\b/gi)].some(m => n(m[1]) || m[0].split(/[- ]/).some(n)) || (q.trim().split(/\s+/).length <= 3 && q.split(/\W+/).some(n));
};

const BOTH = (s: string) => /\blogo\b/i.test(s) && /\bweb ?site\b/i.test(s);

/** What a quote has to mention before it can settle a decision. "Make online payments" does not say which payment method. */
const NUMBER = /\d|\b(?:one|two|three|four|five|six|seven|eight|nine|ten|ek|teen|chaar|paanch|lakhs?|thousand|hazaar)\b/i;
const SETTLES: Record<string, RegExp> = {
  gateway: /razor|upi|phone ?pe|paytm|stripe|paypal|g(?:oogle )?pay|\bcod\b|cash|cards?\b|net ?banking|cashfree|instamojo|bank/i,
  content: /photo|image|pic|text|content|logo|menu|video|cop(?:y|ies)|material|write|writing|details|description|catalog/i,
  budget: NUMBER, deadline: new RegExp(NUMBER.source + "|\\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|week|month|day|diwali|today|tomorrow|kal)", "i"),
  hosting: /host|domain|server|maint|deploy|manage/i, acceptance: /accept|approv|done|finish|complete|test|sign|final/i,
  fulfilment: /deliver|pick|collect|ship|courier|store|shop/i, platform: /android|ios|iphone|both|flutter|react|web/i,
  concepts: /concept|option|version|revision|draft|round/i, formats: /svg|png|pdf|jpe?g|eps|\bai\b|psd|format|file/i,
};
/** Client words in Hindi or Telugu script are left to the AI and the meaning check. */
const canSettle = (r: Requirement) => /[\u0900-\u0c7f]/.test(r.evidence ?? "") || !SETTLES[r.weightKey!] || SETTLES[r.weightKey!].test(r.evidence ?? "");

const UNSETTLED = /\bnot (?:yet )?(?:been )?(?:fixed|decided|final\w*|set|known|sure|confirmed)\b|\bundecided\b|\bto be (?:decided|confirmed)\b/i;
const PART_PAY = /\b(?:advance|deposit|upfront|instal\w*|before (?:the )?(?:work|start\w*|begin\w*)|monthly|per month|every month|maintenance)\b/i;

const HUE = /\b(?:white|black|gold(?:en)?|silver|blue|navy|green|mint|red|maroon|pink|purple|violet|orange|yellow|brown|beige|cream|gr[ae]y|teal|turquoise|peach|lavender)\b/g;
const EMPTY = /^(?:the|a|an|and|with|for|of|to|in|on|by|before|should|must|will|be|is|include[sd]?|including|have|has|add|added|need(?:s|ed)?|want(?:s|ed)?|required?|website|site|app|section|feature|system|client|please|me|my|our|we|i)$/;
const core = (s: string) => [...new Set(s.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [])].filter(w => !EMPTY.test(w)).sort();
/** The AI point says what the warning is about. A long quote with another wish in it ("add a wishlist and reply 24/7") does not count. */
const aboutSame = (a: Requirement, k: Requirement) => {
  const both = Math.min(a.end!, k.end!) - Math.max(a.start!, k.start!), said = core(a.text), has = new Set(core(k.evidence ?? ""));
  return both >= 0.6 * (a.end! - a.start!) || (both >= 0.6 * (k.end! - k.start!) && said.filter(w => has.has(w)).length * 2 >= said.length);
};
/** "Contact form" and "The website should include a contact form" are one point. The wording of the rules stays. */
function once(rs: Requirement[]): Requirement[] {
  return rs.filter(a => {
    if (!a.ai || a.weightKey || a.category === "objective") return true;
    const w = core(a.text); if (!w.length) return true;
    return !rs.some(r => r !== a && !r.ai && r.category !== "objective" && (
      a.status === "Missing" ? r.status !== "Missing" && core(r.text).join(" ") === w.join(" ")
      : r.status === a.status && overlaps(a, r) && (core(r.text).join(" ") === w.join(" ") || (r.weightKey === "step" && w.every(x => core(r.text).includes(x))))));
  });
}

/** "Budget is 10k" under the name Budget would read "Budget: Budget is 10k". */
const plainly = (a: Requirement): Requirement => (a.weightKey === "budget" ? { ...a, text: a.text.replace(/^(?:the\s+|client['’]s\s+)?(?:maximum\s+|total\s+)?budget\s+(?:is|of|=)\s+(?=\S*\d)/i, "Budget: ") } : a);
/** "Online booking" and "Appointment booking calendar" from the same words are one point. The more exact name stays. */
function oneBooking(rs: Requirement[]): Requirement[] {
  const plain = rs.find(r => r.text === "Online booking" && r.status === "Confirmed" && !r.ai && r.manual === undefined);
  const exact = plain && rs.find(r => r.ai && !r.weightKey && r.status === "Confirmed" && r.category !== "objective" && !NOT_NOW.test(r.text) && /\bbooking|\bappointments?\b|\breservations?\b/i.test(r.text) && r.text.split(/\s+/).length < 7 && !/\band\b|,/i.test(r.text) && overlaps(r, plain));
  return exact ? rs.filter(r => r !== exact).map(r => (r === plain ? { ...r, text: exact.text } : r)) : rs;
}

/** Words for what the client can spend, and for the day the whole work is due. */
const LIMIT = /\b(?:budget|spend\w*|limit|ceiling|afford\w*|maximum|max)\b/i;
const MONEY = /₹|\brs\b|\binr\b|rupees?|\d\s*k\b|lakhs?|\bbudget\b|\bspend|\bafford/i;
const WHOLE_WORK = /\b(?:web ?site|site|app|project|work|delivery|deadline|store|shop|page|it)\b/i, READY = /\b(?:need\w*|ready|live|launch\w*|deliver\w*|finish\w*|complet\w*|deadline|due|done|want\w*|require\w*)\b/i;
const PART_WORK = /\b(?:draft|phase|stage|version|review|call|meeting|event|photos?|logo|content|text|menu|trial|demo|sample|test\w*|mock ?up|first|part|pay\w*|invoice|quote|proposal|hosting|domain|training)\b/i;
/**
 * The rules settled the budget and the delivery day, or ask about them. The AI may not put a second amount or day
 * next to that under another category: an old amount would look agreed again, and an open day would look decided.
 */
const secondValue = (a: Requirement, rules: Requirement[]) => {
  if (a.status !== "Confirmed" || a.weightKey || a.category === "feature" || a.category === "deliverable" || NOT_NOW.test(a.text)) return false;
  if (LIMIT.test(a.text) && MONEY.test(a.text) && sumOf(a.text) >= 500 && !PART_PAY.test(a.text) && rules.some(r => r.weightKey === "budget" && (isConflict(r) || r.status !== "Missing" && sumOf(r.text) >= 500))) return true;
  const day = dayKey(a.text);
  if (!day || !WHOLE_WORK.test(a.text) || !READY.test(a.text) || PART_WORK.test(a.text)) return false;
  return rules.some(r => /^Two different dates/.test(r.text) || (r.weightKey === "deadline" && r.status !== "Missing" && !!dayKey(r.text)));
};

/**
 * Combines the built-in rules with a (later) AI result. The AI adds findings, but it can never
 * downgrade or drop a key decision that the rules confirmed with an exact quote.
 */
export function mergeAi(found: Requirement[], ai: Requirement[], keys: Set<string>): Requirement[] {
  const rules = givenBack(found);
  // "A logo and a website" are two things. An AI point that names only one of them may not replace both.
  const both = rules.find(r => r.category === "objective" && r.status === "Confirmed" && BOTH(r.evidence ?? "") && !ai.some(a => a.status === "Confirmed" && overlaps(a, r) && BOTH(a.text)));
  const kept = rules.filter(r => r === both || held(r) || CLASH.test(r.text) || WATCH.test(r.text) || (/^Delivery time: /.test(r.text) && !ai.some(a => a.evidence && r.evidence && a.text.includes(r.evidence))) || (r.weightKey && (r.status === "Confirmed" || isConflict(r))));
  const keptKeys = new Set(kept.map(r => r.weightKey));
  const used = new Set(kept.map(r => r.id));
  const goal = rules.find(r => r.category === "objective" && r.status === "Confirmed");
  let n = 0;
  const vague = rules.filter(r => r.weightKey && r.weightKey !== "design" && r.status === "Unclear");
  // A wish the AI finds unclear ("a blog, but I am not sure") is a yes or no question for the client.
  const wish = (a: Requirement) => (a.status === "Unclear" && a.category === "feature" && !a.weightKey && a.evidence && !/^Vague wording|^Excluded/.test(a.text) ? { ...a, text: a.text.charAt(0).toUpperCase() + a.text.slice(1), doubt: true } : a);
  // "Put it back": the words do not say what, so the AI only guessed. A question of the rules about that feature stays.
  const guessed = (a: Requirement) => { const names = about(a.text); return a.status === "Confirmed" && a.category !== "objective" && !NOT_NOW.test(a.text) && !!a.evidence && names.length === 1 && !about(a.evidence).length && !/[\u0900-\u0c7f]/.test(a.evidence) ? rules.find(r => r.status === "Unclear" && r.doubt && about(r.text).includes(names[0])) : undefined; };
  // What the rules ask about one feature stays a question, also when the AI is sure of it.
  const asked = (a: Requirement) => { const said = about(a.evidence ?? ""), open = a.status === "Confirmed" && a.category !== "objective" && !NOT_NOW.test(a.text) && said.length === 1 && rules.find(r => r.status === "Unclear" && r.doubt && r.text.replace(NOT_NOW, "") === said[0] && overlaps(a, r)); if (open) return open; const names = NAMES.filter(([, re]) => re.test(a.text)); return a.status === "Confirmed" && a.category !== "objective" && names.length === 1 && !NOT_NOW.test(a.text) ? rules.find(r => r.status === "Unclear" && r.doubt && r.text.replace(NOT_NOW, "") === names[0][0] && (r.start === undefined || a.start === undefined || a.start <= r.end!)) : undefined; };
  const fromAi = ai.map(plainly).map(a => { const q = asked(a) ?? guessed(a); return q ? { ...a, status: "Unclear" as const, doubt: true, why: q.why } : a; }).map(a => {
    // "The budget is not fixed" is a true sentence, and still an open point.
    if (a.status === "Confirmed" && (a.weightKey === "budget" || a.weightKey === "deadline" || /\b(?:budget|price|cost|deadline|date)\b/i.test(a.text)) && UNSETTLED.test(a.text)) a = { ...a, status: "Unclear" };
    // Five pages asked, seven names given: the AI may not pick one of them.
    if (a.status === "Confirmed" && a.category !== "objective" && saysPages(a) && rules.some(r => /^Page count does not match/.test(r.text))) a = { ...a, status: "Unclear" };
    // "First draft by 2 May" is a day along the way, also when the AI calls it a deadline.
    if (a.weightKey === "deadline" && a.status !== "Missing") { const said = [a.evidence ?? "", a.text].find(s => HALFWAY.test(s)), half = said?.match(HALFWAY); if (half && !THEN_WORK.test(said!.slice(half.index! + half[0].length))) return { ...a, weightKey: undefined }; }
    // An advance or a monthly fee is money, but not the budget.
    if (a.weightKey === "budget" && a.status === "Confirmed" && PART_PAY.test(a.text) && !/\bbudget\b/i.test(a.text)) return { ...a, weightKey: undefined };
    // Money and the delivery day are promises. What only the AI read, and no rule could confirm, is asked before it counts.
    if ((a.weightKey === "budget" || a.weightKey === "deadline") && a.status === "Confirmed" && !rules.some(r => r.weightKey === a.weightKey && r.status === "Confirmed")) return { ...a, status: "Unclear" as const, doubt: true, why: `Only the AI read this as the ${a.weightKey === "budget" ? "budget" : "delivery date"}. Ask the client before you count on it.` };
    if (!a.weightKey || a.status === "Missing") return a;
    // A decision of another kind of project, or a quote that cannot settle this one: still a point, but not that decision.
    if (a.category === "objective" || !keys.has(a.weightKey) || !canSettle(a) && (a.status === "Confirmed" || a.weightKey === "content" || a.weightKey === "gateway") || (a.weightKey === "pages" && a.status === "Confirmed" && !saysPages(a))) return { ...a, weightKey: undefined };
    // "Around five pages" is not settled by reading the same words again.
    const v = a.status === "Confirmed" && vague.find(r => r.weightKey === a.weightKey && overlaps(r, a));
    return v ? { ...a, status: "Unclear" as const, why: v.why } : a;
  }).map(a => counted(leftOut(a))).map(wish).filter(a => { // after the wrong keys are gone: the AI likes to file everything under "content"
    // "Reply any time, 24/7" has a warning and a question, so the AI may not call the same words agreed.
    if (a.category !== "objective" && !/^(?:budget|deadline|gateway|pages)$/.test(a.weightKey ?? "") && kept.some(k => WATCH.test(k.text) && overlaps(a, k) && aboutSame(a, k))) return false;
    if (secondValue(a, rules)) return false;
    if (both && overlaps(a, both) && !a.weightKey && /\blogo\b|\bweb ?site\b/i.test(a.text)) return false;
    // The day of the event is not the day the work is due, and it is listed once.
    if (a.status !== "Missing" && kept.some(k => (k.weightKey === "event" || k.weightKey === "step") && overlaps(a, k) && (a.weightKey === "deadline" || a.text.includes(k.evidence ?? "\0")))) return false;
    if (!a.weightKey && /\brounds?\b|\brevisions?\b/i.test(a.text) && kept.some(k => /^Revisions: /.test(k.text) && overlaps(a, k))) return false;
    // "3,000 words max each" is already in the word count.
    if (a.status === "Confirmed" && !a.weightKey && kept.some(k => /^(?:words|pieces|count)$/.test(k.weightKey ?? "") && overlaps(a, k) && covers(k.text, a.text))) return false;
    // "Colours are blue and white" for "Colours: blue and white".
    if (a.status === "Confirmed" && !a.weightKey && /\b(?:colou?rs?|theme|palette|design|background)\b/i.test(a.text) && kept.some(k => { const m = k.text.match(/^Colours: (.+)$/), have: string[] = m?.[1].toLowerCase().match(/[a-z]+/g) ?? [], said: string[] = a.text.toLowerCase().match(HUE) ?? []; return said.length > 0 && said.every(w => have.includes(w)); })) return false;
    // The budget or the day a second time, under another category. The first one has the key, the line and the rules for it.
    if (a.status === "Confirmed" && !a.weightKey && (keptKeys.has("budget") && isBudget(a, kept) && kept.some(k => k.weightKey === "budget" && overlaps(a, k)) || isDayAgain(a, kept))) return false;
    // The same point in other words ("Enable online payments" for "Online payments").
    if (a.status === "Confirmed" && kept.some(k => k.category === a.category && overlaps(a, k) && covers(a.text, k.text))) return false;
    if (kept.some(k => held(k) && overlaps(a, k) && (/^Short/.test(k.text) || covers(k.text.replace(NOT_NOW, ""), a.text) || covers(a.text, k.text.replace(NOT_NOW, "")) || (a.evidence ?? "").length >= (k.evidence ?? "").length))) return false;
    // The same refusal under another name. The client's own words decide, not the name the AI gave them.
    if (a.status === "Confirmed" && a.category !== "objective" && !NOT_NOW.test(a.text)) { const said = about(a.evidence ?? ""); if (said.length && kept.some(k => NOT_NOW.test(k.text) && overlaps(a, k) && said.every(n => about(k.text).includes(n) || k.text.replace(NOT_NOW, "").toLowerCase() === n.toLowerCase()))) return false; }
    // The rules saw it left out or put off later in the chat, so an older mention does not bring it back.
    if (a.status === "Confirmed" && a.category !== "objective" && kept.some(k => NOT_NOW.test(k.text) && a.end !== undefined && k.start !== undefined && a.end <= k.start && !/,|\band\b/i.test(a.text) && covers(a.text, k.text.replace(NOT_NOW, "")))) return false;
    if (a.status !== "Missing" && a.category === "feature" && !NOT_NOW.test(a.text) && !/,|\band\b/i.test(a.text) && kept.some(k => /^Excluded: /.test(k.text) && sameThing(a.text, k.text) && overlapsOrBefore(a, k))) return false;
    if (kept.some(k => CLASH.test(k.text) && !isConflict(a) && (covers(k.text.replace(CLASH, ""), a.text) || covers(a.text, k.text.replace(CLASH, "")) || (/payments/.test(k.text) && (a.weightKey === "gateway" || /\bpay/i.test(a.text)))))) return false;
    // "The same as this image": the AI has read words only, so it cannot say what is in the picture.
    if (a.category !== "objective" && PICTURE.test(a.text) && kept.some(k => k.text === UNSEEN && overlaps(a, k))) return false;
    if (a.weightKey === "gateway" && kept.some(k => NOT_NOW.test(k.text) && /pay/i.test(k.text))) return false;
    if (a.weightKey && keptKeys.has(a.weightKey)) return false;
    if (a.status === "Missing" && a.weightKey && !keys.has(a.weightKey)) return false;
    return !(a.status !== "Confirmed" && kept.some(k => overlaps(a, k)));
  }).map(a => {
    // A clearly stated goal stays clear even when the AI objects to an adjective in it ("a simple logo").
    if (a.category === "objective" && a.status === "Unclear" && goal) a = { ...a, status: "Confirmed", why: goal.why };
    // Reuse the rule's id for the same finding, so questions already picked for it stay picked.
    const same = rules.find(r => !used.has(r.id) && (signature(r) === signature(a) || (!!a.weightKey && r.weightKey === a.weightKey)));
    if (same) used.add(same.id);
    return { ...a, ai: true, id: same?.id ?? "A" + String(++n).padStart(2, "0") };
  });
  const out = [...kept, ...fromAi];
  const have = new Set(out.map(r => r.weightKey).filter(Boolean));
  const rest = rules.filter(r => !used.has(r.id) && (
    r.status === "Missing" ? !have.has(r.weightKey) : r.status === "Confirmed" ? !fromAi.some(a => overlaps(a, r) && !(r.category === "feature" && (a.category === "objective" || (/\bweb ?site\b|\bapp\b|\bstore\b/i.test(a.text) && !/^(?:online )?(?:booking|payment)/i.test(a.text))))) : isConflict(r) || !fromAi.some(a => a.status !== "Confirmed" && overlaps(a, r))));
  return answeredBy(oneBooking(once([...out, ...rest])).sort((a, b) => (a.start ?? 1e9) - (b.start ?? 1e9)), keys);
}

/**
 * Re-applies the user's own decisions, and answers the AI already found, on top of a fresh analysis.
 * A newer client reply about the same key decision wins over both.
 */
export function carryOver(prev: Requirement[], next: Requirement[], removed: string[] = [], keepAi = true): Requirement[] {
  const newer = (r: Requirement) => r.source === "client_clarification";
  let out = next.filter(r => newer(r) || !removed.includes(signature(r)));
  const prevReply = new Set(prev.filter(newer).map(signature));
  const answered = (p: Requirement) => !!p.weightKey && out.some(r => r.weightKey === p.weightKey && r.status === "Confirmed" && newer(r) && !prevReply.has(signature(r)));
  for (const q of prev) {
    const p = accepted(q);
    if (p.manual !== undefined) {
      if (answered(p)) continue;
      const i = out.findIndex(r => signature(r) === p.manual);
      if (i >= 0) out[i] = { ...p, id: out[i].id };
      else out.push(p);
      // An answered decision is no longer missing or conflicting.
      if (p.status === "Confirmed" && p.weightKey) out = out.filter(r => r === p || r.manual !== undefined || r.weightKey !== p.weightKey || r.status === "Confirmed");
    } else if (keepAi && p.ai && p.status === "Confirmed") {
      if (p.weightKey ? out.some(r => r.weightKey === p.weightKey && r.status === "Confirmed") : out.some(r => overlaps(r, p))) continue;
      out = out.filter(r => !p.weightKey || r.weightKey !== p.weightKey);
      out.push(p);
    }
  }
  const seen = new Set<string>();
  return out.map((r, i) => { const id = seen.has(r.id) ? `${r.id}-${i}` : r.id; seen.add(id); return id === r.id ? r : { ...r, id }; });
}

/** Extra work accepted before 0.7 was saved without the "decided by the user" mark. Its id still shows it. */
const accepted = (r: Requirement): Requirement => (r.manual === undefined && (/^[XU]/.test(r.id) || r.source === "user_added") ? { ...r, manual: signature(r) } : r);

const contentWords = (s: string) => new Set(s.toLowerCase().match(/[\p{L}\p{M}]{4,}/gu) ?? []);
/**
 * A reply only adds text, so a new reading must not quietly change what the old text already settled. Points that
 * were clear keep their wording and stay clear, unless the reply itself is about them.
 */
export function steady(before: Requirement[], next: Requirement[], oldLength: number, text: string): Requirement[] {
  const old = before.filter(p => p.status === "Confirmed" && p.manual === undefined && p.start !== undefined && p.end! <= oldLength && text.slice(p.start, p.end) === p.evidence);
  if (oldLength >= text.length || !old.length) return next;
  const isNew = (r: Requirement) => r.start !== undefined && r.start >= oldLength, said = contentWords(text.slice(oldLength));
  const settledAgain = (p: Requirement) => !!p.weightKey && next.some(r => r.weightKey === p.weightKey && (isNew(r) || isConflict(r)));
  const mentioned = (p: Requirement) => [...contentWords(p.text.replace(/^[^:]{3,40}:/, ""))].some(w => said.has(w));
  const used = new Set<Requirement>();
  const out = next.flatMap(r => {
    if (r.start === undefined || isNew(r) || isConflict(r) || r.manual !== undefined) return [r];
    const p = old.find(x => (r.weightKey ? x.weightKey === r.weightKey : !x.weightKey && x.category === r.category) && overlaps(x, r));
    if (!p || settledAgain(p) || (r.status !== "Confirmed" && mentioned(p))) return [r];
    if (used.has(p)) return [];
    used.add(p); return [{ ...p, id: r.id }];
  });
  // The AI sometimes leaves out a point it found the first time.
  const lost = old.filter(p => p.ai && !used.has(p) && !settledAgain(p) && !mentioned(p) && !out.some(r => overlaps(r, p) || (!!p.weightKey && r.weightKey === p.weightKey && r.status === "Confirmed")));
  const back = new Set(lost.map(p => p.weightKey).filter(Boolean));
  return [...out.filter(r => !(r.status === "Missing" && r.weightKey && back.has(r.weightKey))), ...lost].sort((a, b) => (a.start ?? 1e9) - (b.start ?? 1e9));
}

export interface Correction { kind: "clear" | "resolved" | "add"; before?: Requirement; after?: Requirement }
/**
 * What an older saved analysis gets wrong or leaves out, compared with today's rules. It only suggests:
 * nothing the user decided, removed or already has as clear is ever part of it.
 */
export function corrections(saved: Requirement[], rules: Requirement[], removed: string[] = []): Correction[] {
  const out: Correction[] = [];
  const confirmed = (k?: string) => rules.find(r => k && r.weightKey === k && r.status === "Confirmed");
  for (const s of saved.map(accepted)) {
    if (s.manual !== undefined || s.status !== "Unclear" || !s.evidence) continue;
    const goal = s.category === "objective" ? rules.find(r => r.category === "objective" && r.status === "Confirmed" && s.evidence!.toLowerCase().includes((r.evidence ?? "").toLowerCase())) : undefined;
    if (goal) { out.push({ kind: "clear", before: s, after: { ...s, status: "Confirmed", why: goal.why } }); continue; }
    const r = s.weightKey === "design" ? undefined : confirmed(s.weightKey);
    if (!r) continue;
    out.push(saved.some(x => x !== s && x.weightKey === s.weightKey && x.status === "Confirmed") ? { kind: "resolved", before: s } : { kind: "clear", before: s, after: { ...r, id: s.id } });
  }
  const have = new Set(saved.map(r => r.weightKey).filter(Boolean));
  const ids = new Set(saved.map(r => r.id));
  for (const r of rules) {
    if (!r.weightKey || have.has(r.weightKey) || removed.includes(signature(r))) continue;
    // Already listed in other words ("Clean and friendly style" covers "clean").
    if (r.status === "Unclear" && saved.some(x => x.status === "Unclear" && x.category !== "objective" && overlaps(x, r))) continue;
    out.push({ kind: "add", after: ids.has(r.id) ? { ...r, id: "N-" + r.weightKey + "-" + r.id } : r });
  }
  return out;
}
export function applyCorrections(saved: Requirement[], cs: Correction[]): Requirement[] {
  const by = new Map(cs.filter(c => c.before).map(c => [c.before!.id, c]));
  return [...saved.flatMap(r => { const c = by.get(r.id); return !c ? [r] : c.after ? [c.after] : []; }), ...cs.filter(c => c.kind === "add").map(c => c.after!)];
}

export interface StatusChange { label: string; from: Status; to: Status; before?: string }
const RANK: Record<Status, number> = { Missing: 0, Confirmed: 1, Unclear: 2 };
/** One entry per decision. An unresolved conflict outranks a value, so a decision never counts as both. */
function byDecision(reqs: Requirement[]) {
  const m = new Map<string, Requirement>();
  for (const r of reqs) {
    const k = r.weightKey && r.weightKey !== "design" ? "k:" + r.weightKey : "t:" + r.text.toLowerCase();
    const p = m.get(k);
    if (!p || RANK[r.status] > RANK[p.status]) m.set(k, r);
  }
  return m;
}
/** What a reply changed, always worked out from the current state so it cannot disagree with it. */
export function diffReqs(before: Requirement[], after: Requirement[]): StatusChange[] {
  const a = byDecision(before), out: StatusChange[] = [];
  for (const [k, r] of byDecision(after)) {
    const p = a.get(k), from: Status = p?.status ?? "Missing";
    // An old point that was only put into other words is not something the reply changed.
    if (!p && k.startsWith("t:") && r.source === "original_request" && r.manual === undefined) continue;
    if (from !== r.status) out.push({ label: fullText(r), from, to: r.status });
    else if (p && r.status === "Confirmed" && !sameValue(p, r) && k.startsWith("k:")) out.push({ label: fullText(r), from, to: r.status, before: fullText(p) });
  }
  return out;
}
