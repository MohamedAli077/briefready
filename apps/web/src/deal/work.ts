import { analyze, ownPay } from "../analyze";
import { isTurned } from "../refused";
import { checkChange, clauses, covers, name, type Change } from "../change";
import { amounts, showSaid } from "./money";
import { spelled, western } from "../lang";
import type { Requirement } from "../types";
import { WATCHOUTS, watchoutsIn } from "../watchouts";

/** What a later request really is. The first five were there before. The rest are not automatically paid work. */
export type WorkKind = Change["kind"] | "defect" | "wrong" | "revision" | "over" | "maintenance" | "external" | "urgent" | "unclear" | "later";
export interface Finding extends Omit<Change, "kind"> {
  kind: WorkKind;
  /** The agreed line this is about, when one was found. */
  about?: string;
  /** The price or the date may have to change, so the freelancer should decide before saying yes. */
  review: boolean;
  /** Set when the freelancer chose the kind themselves. */
  mine?: boolean;
}
export const WORK: Record<WorkKind, { label: string; tone: "c-m" | "c-v" | "c-c" }> = {
  new: { label: "Extra work", tone: "c-m" }, changed: { label: "Changed", tone: "c-v" }, removed: { label: "Removed", tone: "c-v" }, within: { label: "Already agreed", tone: "c-c" }, settled: { label: "Now answered", tone: "c-c" },
  defect: { label: "Possible bug", tone: "c-v" }, wrong: { label: "Possible mistake", tone: "c-v" }, revision: { label: "Small revision", tone: "c-c" }, over: { label: "Over the revision limit", tone: "c-m" },
  maintenance: { label: "Upkeep", tone: "c-v" }, external: { label: "Outside service", tone: "c-v" }, urgent: { label: "Rush request", tone: "c-m" }, unclear: { label: "Ask first", tone: "c-v" }, later: { label: "For later", tone: "c-c" },
};
/** These change what was agreed, so they can go into a priced change. */
export const PRICED: WorkKind[] = ["new", "changed", "removed", "settled", "over", "urgent", "maintenance"];

const SERVICE = /\b(?:hosting|domain|ssl|certificate|server|sms (?:pack|balance|credits?)|api (?:key|limit|quota)|(?:razorpay|stripe|paytm|gateway|google|play store|app store|developer|cloud) account|subscription|licen[cs]e|plugin licen[cs]e)\b|होस्टिंग|डोमेन|सर्वर|హోస్టింగ్|డొమైన్|సర్వర్/i;
const LAPSED = /\b(?:expir\w*|down|suspend\w*|renew\w*|blocked|deactivated|over ?due|ran out|run out|khatam|band ho|not renewed|limit (?:over|reached|exceeded)|aipoyindi|ayipoyindi)\b|खत्म|बंद|అయిపోయింది|ముగిసింది/i;
const BROKEN = /\b(?:pani ?chey?yatl?a?l?edu|pani ?cheyadam ?ledu|pani ?cheyatledu|panicheyatledu|open avv?atl?edu|raavatl?edu|kaam na?hi kar|chal na?hi raha|na?hi chal rah)\w*|\b(?:not|isn'?t|aren'?t|doesn'?t|don'?t|won'?t|can'?t|cannot|stopped|never)\s+(?:\w+\s+){0,2}?(?:work\w*|open\w*|load\w*|show(?:ing|s)?|appear\w*|respond\w*|go(?:ing)? through|click\w*|submit\w*|send(?:ing)?|receiv\w*|sav(?:e|ing))\b|\b(?:does|do|did|is doing) nothing\b|\bnothing happens\b|\b(?:going|goes?|landing) (?:to|in) spam\b|\b(?:don['’]?t|do not|can['’]?t|cannot|can not) (?:see|find)\b|\bnot visible\b|\bkuch (?:na?hi+n?|nai) (?:hota|ho raha|hua)\b|\bem(?:i|ee)? (?:avv?atl?edu|kaavatl?edu)\b|\b(?:broken|crash\w*|error|bug|glitch\w*|fail(?:s|ed|ing)?|hangs?|hanging|stuck|blank (?:page|screen)|404|white screen)\b|\b(?:kaam|work)\s+(?:\w+\s+)?(?:na?hi+n?|nai)\s+(?:kar|ho)|\b(?:na?hi+n?|nai)\s+(?:chal|khul|dikh|kaam)|\b(?:chal|khul|dikh)\s+(?:na?hi+n?|nai)\b|\b(?:pani ?chey?a\w*|open av\w*|work av\w*|kanipinch\w*)\s*(?:ledh?u|atledu)?\b(?=.*(?:led|tled))|काम नहीं|नहीं चल|नहीं खुल|खुल नहीं|चल नहीं|పని ?చే(?:య|స్త)\w*\s*(?:లేదు)?|ఓపెన్ (?:అవ్వ|కా)\w*|రావట్లేదు|రావడం లేదు/iu;
const WRONG = /\b(?:logo|image|photo|picture|text|file|colou?r|price|content|spelling|name|number|address|version|banner|menu|link)s?\b[^.?!\n]{0,60}\b(?:is|are|was|were)?\s*(?:incorrect|wrong|not correct|not right|galat|tappu|stretched|blurr?y|pixelated|cut off|upside down)\b|\b(?:wrong|incorrect|galat|tappu)\s+(?:\w+\s+)?(?:logo|image|photo|picture|text|file|colou?r|price|content|spelling|name|number|address|version|banner|menu|link)\b|\b(?:spelling mistake|typo)\b|गलत (?:लोगो|फोटो|नाम|नंबर)|తప్పు/i;
const REDO = /\b(?:re-?design\w*|re-?build\w*|re-?do|start over|from scratch|completely (?:change|different|new))\b|\b(?:entire|whole|full|poora|pura)\b[^.?!\n]{0,40}\b(?:change\w*|re-?design\w*|badal\w*|new)\b/i;
const RUSH = /\b(?:urgent\w*|asap|tonight|overnight|today itself|immediately|right now|by tomorrow|aaj hi|aaj raat|kal tak|jaldi|turant|within (?:\d+|a few) hours?|repatiki|ivvale|ivala|tondaraga)\b|तुरंत|जल्दी|आज ही|कल तक|అర్జెంట్|త్వరగా|రేపటికి|ఈరోజే/i;
const FUZZY = /\b(?:faster|speed(?: up)?|slow|optimi[sz]e|performance|better|improve\w*|nicer|pop\b|modern|attractive|premium|professional|user[- ]friendly|smooth\w*|wow|good look\w*|something (?:is )?missing|don'?t like|not happy|(?:look|page|site|design|make it|section)\b[^.?!\n]{0,15}\bdifferent)\b|\b(?:(?:ek\s+)?chh?ota? sa|(?:a|one) (?:small|little|tiny|minor|quick)|kuch|konni|chinna)\s+(?:change|changes|update|thing|kaam|marpu\w*)\b|तेज़|अच्छा|छोटा सा (?:बदलाव|चेंज)|వేగంగా|బాగా|చిన్న మార్పు/i;
const LOOK = "colou?rs?|blue|green|red|black|white|yellow|orange|pink|purple|grey|gray|fonts?|sizes?|bigger|smaller|larger|bold|headings?|titles?|text|buttons?|spacing|margin|padding|position|align\\w*|left|right|center|centre|icons?|backgrounds?|banner|header|footer|image|photo|caption|music|thumbnail|rang";
const TWEAK = new RegExp(`\\b(?:${LOOK})\\b[^.?!\\n]*\\btoo (?:dark|light|bright|dull|big|small|large|thin|thick|bold|close|far|loud|heavy)\\b|\\b(?:${LOOK})\\b[^.?!\\n]*\\b(?:bada|badi|bade|chh?ota|chh?oti|halka|gehra|pedda|chinna)\\s+(?:kar|chey)\\w*|\\bmake (?:it|them|this|that) (?:a (?:bit|little) )?(?:lighter|darker|brighter|bolder|thinner|thicker|bigger|smaller|larger)\\b|\\b(?:change|make|move|increase|decrease|reduce|replace|swap|adjust|align|shift|use|turn|badal\\w*|kar do|marchandi|marchu)\\b[^.?!\\n]*\\b(?:${LOOK})\\b|\\b(?:${LOOK})\\b[^.?!\\n]*\\b(?:change|badal\\w*|bigger|smaller|marchandi|marchu)\\b|(?:रंग|फॉन्ट|साइज)[^.?!\\n]*बदल|(?:రంగు|ఫాంట్|సైజు)[^.?!\\n]*మార్చ`, "iu");
/** "Pages are fine, but not the date": agrees to a part. */
const HALF_YES = /\b(?:ok(?:ay)?|fine|good|agreed?|theek|sahi)\b[^.?!\n]{0,20}\b(?:but|except|lekin|par|kaani)\b\s*(?:not\s+)?([^.?!\n]{3,60}?)(?:\s+(?:is|are)\s+(?:not|too)[^.?!\n]*|\s+(?:na?hi|theek na?hi)[^.?!\n]*)?(?=[.?!\n]|$)/i;
const STOP = /\b(?:cancel|stop|end|drop|close|band)\b[^.?!\n]{0,20}\b(?:project|work|deal|order|everything|kaam)\b|\b(?:project|kaam|deal)\s+(?:cancel|band|stop)\b/i;
const FILES = /\b(?:source files?|editable (?:source )?files?|(?:psd|figma|ai|raw|original|project) files?|figma|psd)\b/i;
const ADDS = /\b(?:add|include|also need|another|one more|extra|new|plus|integrat\w*|jod\w*|cheyali|ka+[vw]a+li+|cha(?:hiye|hie|iye|hye|ie))\b|जोड़|चाहिए|కావాలి|జోడించ/i;
const UPKEEP = /\b(?:back ?ups?|maintenance|maintain|security updates?|(?:update|upgrade) (?:the )?(?:plugins?|wordpress|theme|software|app version)|monthly (?:updates?|report)|renew|upload (?:\w+\s+){0,3}(?:products?|posts?|photos?|images?)|(?:add|update|change) (?:\w+\s+){0,2}(?:prices?|stock)(?: every| daily| weekly| monthly)?|keep (?:it|the site) (?:updated|running))\b/i;
const LATER = /\b(?:later|in (?:the )?future|eventually|some ?day|next (?:phase|version|year)|phase (?:2|two)|version (?:2|two)|after (?:the )?(?:launch|first \w+ months?|\w+ months)|baad mein|baad me|tarvata|taruvata|tarwata|only (?:after|once|when))\b|बाद में|తర్వాత|తరువాత/i;
const SAMEPRICE = /\b(?:same|usi|ade|current|existing) (?:budget|price|rate|amount|cost|paise)\b|\b(?:for free|free (?:mein|me|lo)|no extra (?:charge|cost|money)|without extra|at no (?:extra )?cost|(?:should|must|has to|have to) be (?:free|included)|extra (?:charge|paise|paisa|money) (?:na?hi|mat|kyu\w*))\b|(?:इसी|उसी|सेम) (?:बजट|दाम)|అదే (?:బడ్జెట్|ధర)/i;
/** "These are small things", "should be free": talk about a request, not a request. */
const ASIDE = /^(?:(?:these|those|this|that|it|they|all)\s+(?:is|are|'s)\s+(?:all\s+|just\s+|only\s+|very\s+)*(?:a\s+)?(?:small|simple|easy|minor|little|quick|tiny|basic)\b.*|(?:(?:it|this|that|these|they|all)\s+)?(?:should|must|has to|have to)\s+be\s+(?:free|included)\b.*)$/i;
const TALK = /^\W*(?:hi|hello|hey|thanks?|thank you|thankyou|good (?:morning|evening|night|work|job)|nice|great|super|perfect|awesome|looks? (?:good|great|nice)|ok(?:ay)?|namaste|waiting|sure|yes|no)\b[^?]{0,40}$/i;
const DOES = /\b(?:change|add|remove|make|need|want|update|fix|send|give|kar|karo|cha(?:hiye|hie|iye|hye|ie)|ka+[vw]a+li+|cheyyandi|more|instead|not|na?hi|ledh?u)\b/i;
const MORE = /\b(?:another|second|one more|additional|ek aur|inko|inkoka)\s+(\S.{2,60})/i;
/** One request, however it was punctuated, so a correction by hand is found again. */
const moreOf = (quote: string, more: string) => { const m = quote.match(/\badd\s+(.+)$/i)?.[1].replace(/[?!.\s]+$/, ""); return m && m.toLowerCase().includes(more.toLowerCase().trim()) && m.length > more.trim().length ? cap(m) : short(more); };
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
export const askKey = (quote: string) => quote.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

const THING: [RegExp, RegExp][] = [
  [/\b(?:pay\w*|razorpay|stripe|paytm|upi|checkout|gateway|transaction)\b|पेमेंट|పేమెంట్/i, /pay|gateway|razorpay|stripe|upi/i], [/\blog ?in|sign ?(?:in|up)|account|otp|password\b/i, /log ?in|account|otp/i], [/\bbook\w*|reserv\w*/i, /book|reserv/i],
  [/\b(?:logo|image|photo|picture|content|text)s?\b/i, /content|logo|image|photo|provide/i], [/\bblog\b/i, /blog/i], [/\bcontact\b|\bform\b/i, /form|contact/i], [/\bproducts?\b|\bcart\b|\bcheckout\b/i, /product|cart|commerce/i], [/\badmin\b|\bdashboard\b/i, /admin|dashboard/i],
  [/\bhosting|domain|server\b/i, /host|domain/i], [/\bdesign|colou?r|theme|layout|look\b/i, /design|colou?r/i], [/\bpages?\b/i, /page/i], [/\bmobile|phone|responsive\b/i, /mobile|responsive/i], [/\bmusic|song\b/i, /music/i],
];
function about(ok: Requirement[], t: string): string | undefined {
  const real = ok.filter(r => !/^Excluded/.test(r.text) && r.weightKey !== "budget" && r.weightKey !== "deadline");
  for (const [said, agreed] of THING) if (said.test(t)) { const r = real.find(x => x.category !== "objective" && agreed.test(x.text)); if (r) return r.text; }
  return real.find(r => r.category !== "objective" && covers(t, r.text))?.text;
}
/** Sentences with their place in the message. */
function sentences(msg: string): { text: string; start: number; end: number }[] {
  const out: { text: string; start: number; end: number }[] = [];
  for (const m of msg.matchAll(/[^.?!\n।]+(?:\.(?=\d)[^.?!\n।]+)*[?!]?/g)) { const lead = m[0].length - m[0].trimStart().length, text = m[0].trim(); if (/[\p{L}\d]/u.test(text)) out.push({ text, start: m.index! + lead, end: m.index! + lead + text.length }); }
  return out;
}
/** "Should we remove the blog?" is a question. "Can you remove it?" is a request. */
const MAYBE = /\b(?:can|could) we\b[^.!\n]*\?|\b(?:do|does) (?:we|i|it) (?:\w+ )?(?:need|have) to\b|\bis it (?:ok(?:ay)?|necessary|better|possible)\b|\b(?:should (?:we|i)|shall (?:we|i)|do you think|what if|maybe|perhaps|might|may want|not sure|thinking (?:of|about)|confused|shayad|kya hum)\b/i;
export interface RoundsNow { n?: number; used: number }
const short = (t: string) => { const s = t.replace(/[?!.\s]+$/, "").replace(/^(?:and|also|but|please|bhai|sir|hi|hello)[\s,]+/i, ""); return s.charAt(0).toUpperCase() + s.slice(1); };

/**
 * Sorts a later message. Bugs, small revisions, outside services and unclear wishes are kept apart from extra work.
 * It never decides who is at fault and never promises a free fix: it says what to look at and what to ask.
 */
export function sortRequest(signed: Requirement[], msg: string, type: string, rounds: RoundsNow = { used: 0 }, mine: Record<string, string> = {}): Finding[] {
  if (!msg.trim()) return [];
  const ok = signed.filter(r => r.status === "Confirmed"), plain = spelled(western(clauses(msg)));
  let out: Omit<Finding, "id">[] = checkChange(signed, msg, type).map(({ id: _, ...c }) => ({ ...c, about: c.signed, review: c.kind !== "within" && c.kind !== "settled" })).filter(c => !(c.kind === "new" && ASIDE.test(c.label.replace(/^Extra request:\s*/i, "").trim())));
  out = out.map(o => { const s = o.kind === "removed" && sentences(plain).find(x => x.start < o.end && o.start < x.end); return s && MAYBE.test(s.text) ? { ...o, kind: "unclear" as const, label: "Not decided: " + o.label, why: "The client is asking or thinking about this. It is not a decision to remove it.", review: false } : o; });
  const left = rounds.n === undefined ? undefined : rounds.n - rounds.used;
  for (const s of sentences(plain)) {
    const quote = msg.slice(s.start, s.end), t = s.text, a = about(ok, t);
    const inside = (o: { start: number; end: number }) => o.start < s.end && s.start < o.end;
    const instead = (kind: WorkKind, why: string, review = false, label = short(quote)) => { out = out.filter(o => !inside(o)); out.push({ kind, label, quote, start: s.start, end: s.end, signed: a, about: a, why, review }); };
    const agreedSpeed = /\b(?:faster|speed|slow|performance|optimi[sz]e)\b/i.test(t) && ok.some(r => /\b(?:seconds?|speed|load(?:s|ing)? (?:in|time)|performance)\b/i.test(r.text));
    const wishes = LATER.test(t) && !BROKEN.test(t) && !/\b(?:by|before) (?:tomorrow|\d)/i.test(t);
    if (TALK.test(t) && !DOES.test(t) && !out.some(inside)) continue;
    // "Another payment gateway" is one more of something agreed, so it is not covered by the first one.
    const more = t.match(MORE);
    if (more && out.some(inside) && !out.some(o => inside(o) && o.kind === "new")) instead("new", "One more of something that was agreed once. The second one is extra work.", true, moreOf(quote, more[0]));
    const watch = watchoutsIn(t)[0], half = t.match(HALF_YES);
    if (STOP.test(t)) instead("unclear", "The client may want to stop. Ask what they decided, then use Checklist, “Handover and closing” to record it with what is done and paid so far.", true, "Wants to stop the project");
    else if (half) instead("unclear", "This is a yes to one part only. Nothing is approved as a whole until this part is settled.", true, "Does not agree yet: " + half[1].trim());
    else if (watch) {
      // "Add a blog, and be available 24/7": the blog is still extra work.
      const from = s.start + watch.index, to = from + watch.len, keep = out.filter(o => inside(o) && ["new", "removed", "changed"].includes(o.kind) && (o.end <= from || to <= o.start));
      instead(watch.label === "Free help for ever" ? "maintenance" : "unclear", watch.why, true, watch.label);
      out.push(...keep);
    }
    else if (FILES.test(t) && !out.some(o => inside(o) && o.kind === "within")) instead(ok.some(r => /source|editable|figma|psd/i.test(r.text)) ? "within" : "new", ok.some(r => /source|editable|figma|psd/i.test(r.text)) ? "Files like these were agreed." : "The agreement does not mention source files. Decide if they are included or cost extra.", true, "Editable source files");
    else if (SERVICE.test(t) && LAPSED.test(t)) { const r = ok.find(x => /host|domain|maint/i.test(x.text) && x.weightKey !== "budget"); instead("external", `A service outside your work has stopped or needs renewing. ${r ? `The agreement says: “${r.text}”.` : "The agreement does not say who looks after it, so settle that first."}`, !r); }
    else if (WRONG.test(t)) instead("wrong", "Something delivered may not match what was agreed or sent. Compare it with the file or text the client gave you before deciding who fixes it.");
    else if (agreedSpeed) instead("defect", "Speed was part of the agreement. Measure it against the agreed figure first.");
    // "5 June won't work, make it 12 June" is about the day, not about a fault.
    else if (BROKEN.test(t) && !out.some(o => inside(o) && o.kind === "changed" && /^(?:Budget|Delivery date)/.test(o.label))) instead("defect", a ? `This is about something you agreed: “${a}”. Check it first. The cause can be your work, their account, or an outside service.` : "The client reports a fault. Nothing agreed was found that matches it, so ask what exactly fails and where.", !a);
    else if (wishes) instead("later", "The client puts this in the future. Keep it out of the current price.");
    else if (REDO.test(t)) instead("changed", a ? `“${a}” was already agreed. Redoing it is a change of scope, not a small revision.` : "Redoing finished work is a change of scope, not a small revision.", true, "Redo: " + short(quote));
    else if (TWEAK.test(t) && !(ADDS.test(t) && out.some(o => inside(o) && o.kind === "new")) && !/\bpages?\b/i.test(t) && !out.some(o => inside(o) && o.kind === "changed" && /budget|date/i.test(o.label))) {
      if (left !== undefined && left <= 0) instead("over", `A small change to finished work, but all ${rounds.n} agreed rounds of changes are used. Get a yes before you do it as extra work.`, true);
      else instead("revision", left === undefined ? "A small change to the look, not a new feature. The agreement does not say how many rounds of changes are included, so decide that with the client." : `A small change to the look. ${left} of ${rounds.n} agreed rounds of changes ${left === 1 ? "is" : "are"} left. Collect the whole list of feedback before you count a round.`, left === undefined);
      // Files the client sends are not what a change of colour is compared with.
      const last = out[out.length - 1]; if (/^Client responsibility/.test(last.signed ?? "")) last.signed = last.about = undefined;
    } else if (UPKEEP.test(t)) instead("maintenance", ok.some(r => /mainten|support/i.test(r.text)) ? "Regular upkeep. Compare it with the support you agreed." : "Regular upkeep after delivery. No support period was agreed, so agree on one before you do it.", true);
    else if (FUZZY.test(t) && !out.some(o => inside(o) && o.kind !== "within" && !(o.kind === "new" && FUZZY.test(o.quote) && !ADDS.test(t)))) instead("unclear", "Too general to price or promise. Ask what exactly should be different and how you will both know it is done.");
    // "I already sent ₹8,000": nothing about the work, but something to look at and to answer.
    if (ownPay(t) && !BROKEN.test(t) && !out.some(inside)) { out.push({ kind: "unclear", label: PAY_NOTE + short(quote), quote, start: s.start, end: s.end, why: "The client writes about paying you. Check your account, then note it under Payments. It does not change the work.", review: false }); continue; }
    if (SAMEPRICE.test(t)) { const hit = out.filter(inside); if (hit.length) hit.forEach(h => { h.why += " The client expects it inside the same price. That is your decision."; h.review = true; }); else { const all = out.filter(o => o.kind === "new" || o.kind === "changed"); out.push({ kind: "unclear", label: "Asks for the same price", quote, start: s.start, end: s.end, why: all.length ? "The client hopes the request fits the agreed price. Decide, then say it clearly." : "The client asks to keep the price. Ask what the request is before you answer.", review: true }); } }
    if (RUSH.test(t) && !out.some(o => inside(o) && o.kind === "urgent")) out.push({ kind: "urgent", label: "Needed fast: " + short(quote).slice(0, 80), quote, start: s.start, end: s.end, why: "A faster date changes your plan. Agree on a new date, a smaller first part or a rush price before you say yes.", review: true });
    else if (!out.some(inside) && !(TALK.test(t) && !DOES.test(t)) && amounts(t).length === 0 && /\b(?:can|could|please|need|want|change|update|kar do|cha(?:hiye|hie|iye|hye|ie)|ka+[vw]a+li+)\b/i.test(t) && t.split(/\s+/).length > 2) out.push({ kind: "unclear", label: short(quote), quote, start: s.start, end: s.end, why: "BriefReady cannot tell what this changes. Read it yourself, or ask the client.", review: false });
  }
  // "₹30,000 is too high", "do not launch on 11 May": no change yet, but something the freelancer has to answer.
  if (/\d/.test(msg)) for (const r of analyze(msg, msg.length, type).reqs) if (isTurned(r) && r.start !== undefined && !out.some(o => o.start < r.end! && r.start! < o.end && !["unclear", "defect"].includes(o.kind))) {
    for (let i = out.length - 1; i >= 0; i--) if (["unclear", "defect"].includes(out[i].kind) && out[i].start < r.end! && r.start! < out[i].end) out.splice(i, 1);
    // "24 May instead of 10 May, if the photos arrive": one open point, not a change as well.
    out = out.filter(o => !(/^Change of decision: instead of/i.test(o.label) && o.start >= r.end! && o.start - r.end! < 4));
    out.push({ kind: "unclear", label: r.text, quote: r.evidence!, start: r.start!, end: r.end!, why: r.why, review: false });
  }
  return out.sort((x, y) => x.start - y.start).map((f, i) => {
    const chosen = mine[askKey(f.quote)] as WorkKind | undefined, id = "C" + String(i + 1).padStart(2, "0");
    return chosen && WORK[chosen] ? { ...f, id, kind: chosen, mine: chosen !== f.kind, why: chosen === f.kind ? f.why : "You sorted this yourself.", review: PRICED.includes(chosen) } : { ...f, id };
  });
}

const PAY_NOTE = "About a payment: ";
/** The client asks for another delivery date. */
export const isDay = (f: Pick<Finding, "kind" | "label">) => (f.kind === "changed" || f.kind === "settled") && /^Delivery date:/i.test(f.label);
/** A reply for every kind. It asks, explains and proposes. It never blames, promises a free fix or names a price nobody set. */
export function workReply(fs: Finding[], price?: { cost: string; days: string; /** The date in this offer, when the client asked for another one. */ stays?: string }): string {
  const g = (...k: WorkKind[]) => fs.filter(f => k.includes(f.kind)), list = (xs: Finding[], f: (x: Finding) => string = x => name(x as Change)) => xs.map(x => `• ${f(x)}`);
  const L = ["Thanks for the message! I checked it against what we agreed.", ""], put = (title: string, xs: string[]) => { if (xs.length) L.push(title, ...xs, ""); };
  const day = price?.stays ? fs.find(isDay) : undefined; if (day) fs = fs.filter(f => f !== day);
  const real = g("changed", "new", "removed", "over", "urgent", "maintenance");
  put("I will look into this first and tell you what I find:", list(g("defect", "wrong"), x => x.label));
  put("This depends on an outside service, so let us check the account together:", list(g("external"), x => x.label));
  put("A small revision of the work so far. Please send all your changes in one list:", list(g("revision"), x => x.label));
  put("Changes to something we agreed:", list(g("changed"), c => `${c.label.trim()}${c.signed && c.signed !== c.label ? ` (we agreed: ${c.signed})` : ""}`));
  put("New work, not in the agreed scope:", list(g("new"), x => name(x as Change) + (x.cond ? ` (you said: ${x.cond})` : "")));
  if (day) put("About the date:", [`• You asked for ${day.label.replace(/^Delivery date:\s*/i, "")}. In this offer the delivery date is ${price!.stays}.`]);
  put("Beyond the rounds of changes we agreed:", list(g("over"), x => x.label));
  put("Regular upkeep, which we have not agreed yet:", list(g("maintenance"), x => x.label));
  put("Needed faster than planned:", list(g("urgent"), x => x.label.replace(/^Needed fast: /, "")));
  put("Removed from the scope:", list(g("removed"), c => c.label));
  put("Noted, this answers something that was open:", list(g("settled"), c => c.label));
  put("Noted for later, not part of the current price:", list(g("later"), x => x.label));
  if (g("within").length && real.length) put("Already included, no change:", list(g("within")));
  put("About your payment:", g("unclear").some(x => x.label.startsWith(PAY_NOTE)) ? ["• Thank you. I will check my account and confirm it to you."] : []);
  const vague = g("unclear").filter(x => !x.label.startsWith(PAY_NOTE)), ask1 = (x: Finding) => /^Not decided: /.test(x.label) ? `${x.label.replace(/^Not decided: /, "")}: should I keep it or remove it?` : WATCHOUTS.find(w => w.label === x.label)?.ask ?? (x.label === "Wants to stop the project" ? "Do you want to stop the project? Let us first look at what is done and what is paid." : /^Does not agree yet: /.test(x.label) ? `You do not agree yet about ${x.label.replace(/^Does not agree yet: /, "")}. What should I change there?` : `${x.label}: what exactly should be different?`);
  put("Could you tell me a bit more, so I can answer properly?", vague.filter(x => x.label !== "Asks for the same price").map(x => "• " + ask1(x)));
  if (vague.some(x => x.label === "Asks for the same price")) put("About the price:", ["• You asked if this fits the same price. I will answer that together with the details here."]);
  if (real.length) L.push(price ? `${/ less$/.test(price.cost) ? `The price goes down by ${price.cost.slice(0, -5)}` : `Extra cost: ${price.cost}`}. Extra time: ${price.days}. I will send a link where you can say yes or keep the original plan.` : "These can affect the price and the delivery date. I will send you both before I start. Until you say yes, we keep the original plan.");
  else if (fs.length && fs.every(f => f.kind === "within")) L.push("Everything here is already in the agreed scope, so no change is needed.");
  else if (g("settled").length && fs.every(f => f.kind === "settled" || f.kind === "within")) L.push("This does not change what we agreed.");
  return L.join("\n").trim();
}
/** Money the client named in the request, to show next to the price box. It is never filled in by itself. */
export const namedMoney = (msg: string) => amounts(msg).map(a => showSaid(a));
