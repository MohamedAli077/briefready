import { describe, expect, it } from "vitest";
import { analyze } from "../src/analyze";
import { checkChange } from "../src/change";
import { agreementOf } from "../src/approval/agreement";
import { propose, unmet, type Draft } from "../src/deal/orders";
import { sortRequest, type Finding } from "../src/deal/work";
import type { Book } from "../src/deal/book";

const base = analyze("I need a website with 5 pages. I need a blog and a contact form. Budget ₹40,000. Deliver by 20 January 2027.");
const ask = (m: string) => sortRequest(base.reqs, m, base.projectType) as Finding[];
const book = (): Book => { const deal = { cur: "₹", price: 4000000, pays: [], costs: [], added: [] } as unknown as Book["deal"]; return { deal, versions: [{ id: "v1", n: 1, at: "", reqs: base.reqs, deal, agreement: agreementOf(base.reqs, "Me", "Ramesh", "Shop", deal) }], orders: [], active: "v1" } as unknown as Book; };
const offer = (m: string, d: Partial<Draft>) => propose(book(), ask(m), m, { free: false, working: false, ...d }, { from: "Me", who: "Ramesh", project: "Shop" }).next!.agreement;
const has = (m: string) => analyze(m).reqs.filter(r => r.status !== "Missing").map(r => r.status + " " + r.text).join(" | ");

describe("a condition never becomes the agreement", () => {
  it("keeps the removal and the wanted saving, and leaves the budget alone", () => {
    const f = ask("Remove the blog only if we can save ₹4,000.");
    expect(f.map(x => [x.kind, x.label])).toEqual([["removed", "Blog"]]); expect(f[0].cond).toContain("₹4,000");
    expect(unmet(f, { cost: 0, later: false })).toHaveLength(1); expect(unmet(f, { cost: -300000, later: false })).toHaveLength(1); expect(unmet(f, { cost: -400000, later: false })).toEqual([]);
  });
  it("keeps the gallery when it depends on a date", () => {
    const f = ask("Add a gallery only if you can deliver by 15 January 2027.");
    expect(f.map(x => x.kind)).toEqual(["new"]); expect(f[0].label).toMatch(/gallery/i); expect(f[0].cond).toContain("15 January 2027");
    expect(unmet(f, { cost: 0, later: false, date: "20 January 2027" })).toHaveLength(1); expect(unmet(f, { cost: 0, later: false, date: "15 January 2027" })).toEqual([]);
  });
  it("shows a partner's approval in the new agreement as not confirmed", () => {
    const a = offer("Add a wishlist only if my partner approves.", { cost: 300000, days: 2 });
    expect(a.change!.added.join()).toMatch(/wishlist.*partner approves/i); expect(a.open.some(o => /partner approves/.test(o.note))).toBe(true);
    expect(offer("Add a gallery only if the total stays under ₹45,000.", { cost: 300000, days: 2 }).open.some(o => /condition/.test(o.note))).toBe(false);
  });
  it("still sees a plain new budget and a plain new date", () => {
    expect(checkChange(base.reqs, "The budget is now ₹45,000.", base.projectType).map(c => c.label)).toEqual(["Budget: ₹45,000"]);
    expect(checkChange(base.reqs, "Please deliver by 15 January 2027.", base.projectType)[0].label).toBe("Delivery date: 15 January 2027");
  });
  it.each([["Add a gallery only if the total is cheaper than ₹45,000.", 1], ["Add a gallery only if the price doesn't go up.", 1], ["Add a gallery only if the price stays the same.", 1]])("%s", (m, n) => expect(unmet(ask(m), { cost: 500000, later: false, total: 4500000 })).toHaveLength(n));
});
describe("being paid is not a feature, and not a delivery date", () => {
  it.each(["Your final payment is due by 5 September.", "The payment is due on 12 March.", "The payment is due on 12/03/2027.", "I will release your payment by 5 September."])("%s", m => expect(has(m)).not.toMatch(/Online payments|Delivery date/));
  it.each(["Customers should pay online.", "Integrate Razorpay for payments.", "I need online payments. Your final payment is due by 5 September.", "Payments are made by customers with UPI."])("%s", m => expect(has(m)).toMatch(/Online payments/));
});
describe("a day that is a question or a guess is not confirmed", () => {
  it.each(["Is 8 July possible for launch?", "We might launch on 3 May, waiting for approval.", "Could we launch on 23/01/2027?", "Can you share designs by 18/07/2027?"])("%s", m => { expect(has(m)).not.toMatch(/Confirmed Delivery date/); expect(has(m)).toMatch(/Unclear Delivery date/); });
  it.each(["Deliver by 18/07/2027.", "We need it live by 3 May.", "Launch on 12 May 2027.", "It may need a blog. Deliver by 3 May 2027.", "Could we get it by 1 April 2027?"])("%s", m => expect(has(m)).toMatch(/Confirmed Delivery date/));
});
describe("a difference is not the whole budget", () => {
  it.each(["It will save ₹4,000.", "Please give a discount of ₹4,000.", "Give me ₹5,000 off.", "Reduce the price by ₹3,000."])("%s", m => expect(has(m)).not.toMatch(/Budget: /));
  it("removing something to save money keeps the agreed budget", () => expect(checkChange(base.reqs, "Remove the blog, it will save ₹4,000.", base.projectType).map(c => c.kind)).toEqual(["removed"]));
  it.each(["Please reduce the budget to ₹35,000.", "Raise the budget to ₹55,000."])("%s", m => expect(checkChange(base.reqs, m, base.projectType).map(c => c.kind)).toEqual(["changed"]));
  it("paying after the launch is not a feature for later", () => expect(has("I'll make the payment after launch on 9 March.")).not.toMatch(/Online payments/));
});
