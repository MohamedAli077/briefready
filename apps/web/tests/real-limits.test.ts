import { describe, expect, it } from "vitest";
import { analyze } from "../src/analyze";
import { agreementOf } from "../src/approval/agreement";
import { clientText, parseChat } from "../src/chat";
import { NO_DEAL } from "../src/deal/book";
import { amounts } from "../src/deal/money";
import { readMoney } from "../src/deal/talk";
import { mergeAi } from "../src/merge";
import { askFor } from "../src/questions";
import type { Requirement } from "../src/types";
import { UNSEEN } from "../src/watchouts";
import { clockIn, contextOf } from "../src/when";

const said = (t: string) => analyze(t).reqs.filter(r => r.status !== "Missing");
const budget = (t: string) => said("I need a website. " + t).find(r => r.weightKey === "budget");

describe("amounts with their scale", () => {
  it.each([["My budget is ₹2 lakh", 200000], ["budget 2 crore", 20000000], ["Budget is Rs 1.5 lakhs", 150000], ["budget ₹40 thousand", 40000], ["Budget 5L", 500000], ["40 velu lopala budget", 40000], ["budget 40 hajar", 40000], ["Budget 2 lakh 50 thousand", 250000], ["₹25k budget", 25000], ["Budget ₹25,000", 25000], ["बजट 2 लाख", 200000], ["బడ్జెట్ 40 వేలు", 40000]])("%s", (t, n) => { const r = budget(t)!; expect(r.status).toBe("Confirmed"); expect(amounts("budget " + r.text)[0].minor).toBe(n * 100); expect(("I need a website. " + t).includes(r.evidence!)).toBe(true); });
  it("two different scales are two amounts", () => expect(budget("Budget ₹2 lakh. Budget ₹2 crore.")?.text).toBe("Conflicting budget amounts"));
  it("a range stays a range", () => { const a = amounts("budget between 2 lakh and 3 lakh"); expect(a).toHaveLength(1); expect([a[0].min, a[0].minor]).toEqual([20000000, 30000000]); });
  it("2 lakh and then 50 thousand for something else", () => expect(amounts("price 2 lakh, 50 thousand advance").map(a => a.minor)).toEqual([20000000, 5000000]));
});

describe("issue 18: hours and time zones", () => {
  it.each([["Website. Deliver by Friday 5 PM IST.", "5 PM IST", "IST"], ["The deadline is 10 AM New York time on 15 January 2027", "10 AM New York time", "New York time"], ["Please send it before midnight Dubai time", "midnight Dubai time", "Dubai time"], ["by 5 March 2027 by 5:30 pm GMT+4", "5:30 pm GMT+4", "GMT+4"], ["15 January 2027 shaam 6 baje tak", "shaam 6 baje", ""], ["15 जनवरी शाम 5 बजे तक", "शाम 5 बजे", ""], ["జనవరి 15 సాయంత్రం 5 గంటలకు లోపు", "సాయంత్రం 5 గంటలకు", ""]])("%s", (t, words, zone) => expect(clockIn(t)).toMatchObject({ words, zone }));
  it.each(["I need a website by 15 January 2027", "We are open from 10 AM to 9 PM", "Call me at 5 PM before you start", "Booking slots before 5 PM", "Deliver 5 pages by 3 March", "Budget 10:1 ratio"])("no hour in: %s", t => expect(clockIn(t)).toBeUndefined());
  it("the day and the hour are two points, and the place is kept", () => { const r = said("Website please. The deadline is 10 AM New York time on 15 January 2027."); expect(r.find(x => x.weightKey === "deadline")?.text).toBe("Delivery date: 15 January 2027"); expect(r.find(x => /^Delivery time/.test(x.text))).toMatchObject({ status: "Confirmed", text: "Delivery time: 10 AM New York time" }); });
  it("a zone nobody named is asked, not assumed", () => { const r = said("Website by 15 January 2027, 5 PM.").find(x => /^Delivery time/.test(x.text))!; expect(r).toMatchObject({ status: "Unclear", text: "Delivery time: 5 PM" }); expect(askFor(r)).toBe("You wrote “5 PM”. In which city or time zone is that?"); expect(said("Logo by 5 PM my time, 3 March 2027").find(x => /^Delivery time/.test(x.text))?.status).toBe("Unclear"); });
  it("a new date after the hour opens the hour again", () => expect(said("Website by 5 March 2027 5 PM IST.\n\nSorry, make it 9 March 2027").find(x => /^Delivery time/.test(x.text))?.status).toBe("Unclear"));
  it("a named hour is in the agreement", () => expect(agreementOf(said("Website by 15 January 2027 5 PM IST"), "Ali", "Ramesh", "Shop", NO_DEAL, {}).confirmed.join()).toContain("5 PM IST"));
  it("“tomorrow” in an old chat means the day after that message", () => { const msgs = parseChat("12/01/2027, 10:15 am - Ali: Hi\n12/01/2027, 11:50 pm - Ramesh: I need a logo. Send it by tomorrow morning please"), ct = clientText(msgs, "Ali"); expect(analyze(ct.text, undefined, undefined, contextOf(msgs, ct.spans, ct.doubts)).reqs.find(r => r.weightKey === "deadline")).toMatchObject({ status: "Unclear", text: "Deadline wording: “tomorrow” (likely 13 January 2027)" }); });
});

describe("issue 20: pictures and links nobody has read", () => {
  it.each(["Build exactly like this screenshot.", "I need the same design as the attached image.", "See the reference I sent yesterday.", "Website like https://example.com please", "Jaisa photo mein hai waisa banao", "Ee photo lo unnattu design kavali", "इस फोटो जैसी वेबसाइट चाहिए", "ఈ ఫోటో లాంటి వెబ్‌సైట్ కావాలి"])("%s stays open", t => { const r = said("I need a website. " + t).find(x => x.text === UNSEEN)!; expect(r.status).toBe("Unclear"); expect(askFor(r)).toMatch(/write what I should copy/); });
  it.each(["I need a gallery with images. Admin can upload images.", "I will send the photos", "Customers can see the photos of the food", "Add an image slider"])("no picture meant: %s", t => expect(said("I need a website. " + t).some(x => x.text === UNSEEN)).toBe(false));
  it("the AI cannot settle it, and other points stay", () => {
    const t = "I need a website. Use the same design as the attached image. Add a blog.", rules = analyze(t).reqs, q = "same design as the attached image", at = t.indexOf(q);
    const ai = [{ id: "A1", category: "design", text: "Design matches the attached image", status: "Confirmed", evidence: q, start: at, end: at + q.length, why: "", source: "original_request" }, { id: "A2", category: "feature", text: "Blog", status: "Confirmed", evidence: "Add a blog", start: t.indexOf("Add a blog"), end: t.indexOf("Add a blog") + 10, why: "", source: "original_request" }] as Requirement[];
    const m = mergeAi(rules, ai, new Set()); expect(m.some(r => /matches the attached/.test(r.text))).toBe(false); expect(m.find(r => r.text === UNSEEN)?.status).toBe("Unclear"); expect(m.some(r => r.text === "Blog" && r.status === "Confirmed")).toBe(true);
  });
  it("the AI cannot make a named hour disappear", () => { const t = "Website by 15 January 2027 5 PM IST", q = "by 15 January 2027 5 PM IST", ai = [{ id: "A1", category: "date", text: "Delivery date: 15 January 2027", status: "Confirmed", evidence: q, start: 8, end: 8 + q.length, why: "", source: "original_request", weightKey: "deadline" }] as Requirement[]; expect(mergeAi(analyze(t).reqs, ai, new Set(["deadline"])).some(r => r.text === "Delivery time: 5 PM IST")).toBe(true); });
});
it("a page count that does not fit the list is not confirmed either way", () => expect(said("I want exactly 5 pages: Home, About, Services, Gallery, Team, Blog and Contact.").filter(r => /page/i.test(r.text)).every(r => r.status === "Unclear")).toBe(true));

describe("several people in one pasted text", () => {
  const T = "Owner: No online payment is required.\nManager: Add Razorpay.\nAccountant: The maximum budget is ₹15,000.\nDesigner: Use the premium layout.";
  it("the owner's no and the manager's yes stay open, with both names", () => { const r = said(T), c = r.find(x => /^Conflicting wishes/.test(x.text))!; expect(c).toMatchObject({ status: "Unclear", text: "Conflicting wishes: online payments" }); expect(c.why).toMatch(/Owner wrote .*Manager wrote/); expect(r.some(x => x.status === "Confirmed" && /payment|razorpay/i.test(x.text))).toBe(false); expect(r.find(x => /premium/.test(x.text))?.status).toBe("Unclear"); });
  it("field names are not people", () => expect(said("Pages: 5\nBudget: ₹15,000\nPayment: no online payment\nExtras: blog").some(x => /^Conflicting wishes/.test(x.text))).toBe(false));
  it("one person who changes their mind is not a conflict, and the quote is the later one", () => { const r = said("I need a website. No online payment is required.\n\nOk, add online payments after all."); expect(r.some(x => /^Conflicting wishes/.test(x.text))).toBe(false); const p = r.find(x => x.text === "Online payments")!; expect(p.start).toBeGreaterThan(50); });
});
it("an advance the client says they sent is read once, as their word, and is no budget or price", () => { const m = readMoney([{ who: "client", text: "Budget 20k tak hai.\nAdvance ₹5,000 already bhej diya.\nLogin vaddu." }]); expect(m.paid.map(x => x.minor)).toEqual([500000]); expect(m.budget?.max).toBe(2000000); expect(m.quote).toBeUndefined(); });
