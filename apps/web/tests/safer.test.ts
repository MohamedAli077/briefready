import { describe, expect, it } from "vitest";
import { analyze } from "../src/analyze";
import { clientText, parseChat } from "../src/chat";
import { unmet } from "../src/deal/orders";
import { sortRequest } from "../src/deal/work";
import { afterCheck, toCheck } from "../src/meaning";
import { mergeAi } from "../src/merge";
import type { Requirement } from "../src/types";
import { contextOf } from "../src/when";

/** One rule: when the message does not say what an amount, a number or a day is for, nothing is confirmed. */
const reqs = (t: string) => analyze(t).reqs.filter(r => r.status !== "Missing");
const sure = (rs: Requirement[], key: string) => rs.filter(r => r.weightKey === key && r.status === "Confirmed").map(r => r.text.replace(/\.$/, ""));
const asked = (q: string, a: string) => { const c = parseChat(`15/01/2027, 10:00 am - Ramesh: need a website\n15/01/2027, 10:01 am - Ali: ${q}\n15/01/2027, 10:02 am - Ramesh: ${a}`), ct = clientText(c, { me: "Ali" }); return analyze(ct.text, ct.text.length, undefined, contextOf(c, ct.spans, ct.doubts)).reqs; };

describe("short answers", () => {
  it.each([["What is the monthly ad budget?", "35000"], ["What is your hosting budget?", "12000"], ["What is the budget for photography?", "6000"], ["What was the old budget?", "30000"], ["What budget did your last developer quote?", "15000"], ["How many products per page?", "20"], ["How many pages and revisions do you need?", "5"], ["How many landing pages did your old site have?", "8"]])("%s %s confirms nothing", (q, a) => {
    const r = asked(q, a); expect([...sure(r, "budget"), ...sure(r, "pages")]).toEqual([]); });
  it.each([["What is your budget?", "25000", "budget"], ["What is the budget for the whole website?", "45000", "budget"], ["Aapka budget kitna hai?", "30000", "budget"], ["Kitne pages chahiye?", "6", "pages"]])("%s %s is an answer", (q, a, key) => expect(sure(asked(q, a), key)).toHaveLength(1));
});
describe("amounts", () => {
  it.each(["We can go up to 450 seats.", "Our hall can take a maximum of 300 guests.", "I can pay ₹8,000 upfront.", "I will send ₹9,000 as a deposit.", "I can pay an advance of ₹15,000.", "We will pay 50% advance, that is ₹20,000.", "My monthly maintenance budget is ₹3,000.", "Could we fit a booking calendar into ₹18,500? I need your quote first.", "We'll pay ₹12,000 upfront and ₹28,000 after sign-off.", "विज्ञापन का बजट ₹8,000 है।"])("%s is not the budget", t => expect(sure(reqs(t), "budget")).toEqual([]));
  it.each([["We can go up to 60000 for everything.", "Budget: 60000"], ["Our budget is ₹40,000 and I can pay ₹10,000 upfront.", "Budget: ₹40,000"], ["Our ceiling for the redesign is ₹72,000. The photographer gets ₹9,000 separately.", "Budget: ₹72,000"], ["वेबसाइट का बजट ₹60,000 है। विज्ञापन के ₹8,000 अलग हैं।", "Budget: ₹60,000"]])("%s", (t, want) => expect(sure(reqs(t), "budget")).toEqual([want]));
});
describe("days", () => {
  it.each(["I need the first draft by 2 May.", "I need you to send me a mockup by 15 July.", "I will send you the final photos on 12 May.", "I will pay the final invoice on 16 May.", "The printer needs the artwork by 14 July. I haven't picked a launch date.", "मैं 4 जून तक फोटो भेज दूँगा।", "మే 5 లోపు ఫోటోలు పంపిస్తాను."])("%s is not the delivery", t => expect(sure(reqs(t), "deadline")).toEqual([]));
  it.each([["We need the finished site by 12 May for a visit on 18 May.", "Delivery date: 12 May"], ["The prototype is due on 7 August, final handover on 22 August.", "Delivery date: 22 August"], ["First version by 5 May, final site by 25 May.", "Delivery date: 25 May"], ["वेबसाइट 21 जून तक तैयार चाहिए। मैं 4 जून तक फोटो भेज दूँगा।", "Delivery date: 21 June"]])("%s", (t, want) => expect(sure(reqs(t), "deadline")).toEqual([want]));
});
describe("conditions", () => {
  it.each(["Extra charge lekapothe booking option pettandi.", "अगर दाम नहीं बढ़ेगा तो ही ऑनलाइन पेमेंट जोड़िए।", "ధర పెరగకపోతే బుకింగ్ పెట్టండి."])("%s", t => { const r = reqs(t); expect(r.filter(x => x.status === "Confirmed")).toEqual([]); expect(r.some(x => /^Only if: Online/.test(x.text))).toBe(true); });
  const base = analyze("I need a website with 5 pages. I need a blog and a contact form. Budget ₹40,000. Deliver by 20 January 2027.");
  const sort = (m: string) => sortRequest(base.reqs, m, base.projectType), said = (m: string) => sort(m).map(f => `${f.kind}: ${f.label}`);
  it.each([["Please don't remove the blog or the contact form.", ["within: Blog", "within: Contact form"]], ["Don't drop the blog but remove the contact form.", ["within: Blog", "removed: Contact form"]], ["Do we really need to remove the blog?", ["unclear: Not decided: Blog"]], ["Can we remove the blog?", ["unclear: Not decided: Blog"]]])("%s", (m, want) => expect(said(m)).toEqual(want));
  it("a limit for the total is not a new budget", () => { const f = sort("Add a gallery only if the total stays under ₹45,000."); expect(f.map(x => x.kind)).toEqual(["new"]); expect(f[0].label).toMatch(/gallery/); expect(f[0].cond).toMatch(/45,000/); });
  it.each([["Add a gallery only if it costs less than ₹5,000.", 1], ["Add a gallery if it costs at most ₹5,000.", 0], ["Add a gallery if there's no extra fee.", 1], ["Extra charge lekapothe booking option pettandi.", 1], ["अगर दाम नहीं बढ़ेगा तो ही ऑनलाइन बुकिंग जोड़िए।", 1]])("₹5,000 for: %s", (m, n) => expect(unmet(sort(m), { cost: 500000, later: false, total: 4500000 })).toHaveLength(n));
});
describe("the AI", () => {
  const point = (t: string, id: string, text: string, quote: string, status: Requirement["status"] = "Confirmed"): Requirement => ({ id, category: "feature", text, status, evidence: quote, start: t.indexOf(quote), end: t.indexOf(quote) + quote.length, source: "original_request", why: "" });
  it("a point without an answer is asked again", () => { const t = "A blog and a gallery.", a = point(t, "A", "Blog", "A blog"), b = point(t, "B", "Gallery", "a gallery"), first = toCheck([a, b], t, new Map());
    expect(first).toHaveLength(2); const seen = new Map([[`${a.start}|${a.evidence}|${a.text}`, { id: "A", says: "yes" as const, reason: "" }]]); expect(toCheck([a, b], t, seen).map(r => r.id)).toEqual(["B"]); expect(afterCheck([a, b], seen)).toEqual([a, b]); });
  it.each([["I need the first draft by 2 May 2027.", "First draft deadline is 2 May 2027", 0], ["Please deliver the mockups by 2 May 2027.", "Mockups due 2 May 2027", 0], ["Everything has to be ready by 2 May 2027.", "Deadline 2 May 2027", 1]])("a day the AI calls a deadline: %s", (t, text, n) => {
    const full = t + " I will send you the final photos on 12 April 2027.", out = mergeAi(analyze(full).reqs, [{ ...point(full, "A1", text, t), category: "date", weightKey: "deadline" }], new Set(["deadline"])); expect(sure(out, "deadline")).toHaveLength(n); });
  it("the same point is listed once", () => { const t = "I only want 3 pages and a contact form.", q = "I only want 3 pages and a contact form", out = mergeAi(analyze(t).reqs, [point(t, "A1", "The website should include a contact form", q)], new Set(["pages"])); expect(out.filter(r => /contact form/i.test(r.text)).map(r => r.text)).toEqual(["Contact form"]); });
});
