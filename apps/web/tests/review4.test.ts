import { describe, expect, it } from "vitest";
import { analyze } from "../src/analyze";
import { parseChat } from "../src/chat";
import { newBook, paySum, type Book, type Deal } from "../src/deal/book";
import { moneyStop } from "../src/deal/plan";
import { offerStop, propose, unmet } from "../src/deal/orders";
import { sortRequest } from "../src/deal/work";
import { typed } from "../src/deal/money";

const read = (t: string) => analyze(t, t.length).reqs;
const has = (t: string, s: string) => read(t).filter(r => r.status === "Confirmed").map(r => r.text).some(x => x.includes(s));
const base = read("I need a website with a blog. Budget ₹40,000. Delivery by 20 January 2027.");
const ask = (m: string) => sortRequest(base, m, "website");
const deal: Deal = { price: { kind: "fixed", minor: 4000000, cur: "INR" }, pays: [], costs: [], added: [] };
const bookWith = (d: Deal): Book => ({ ...newBook(), deal: d, versions: [{ id: "a", n: 1, at: "", ts: 1, method: "told", reqs: base, deal: d, what: "First" }] });
const offer = (d: Deal, m: string, cost: number, days?: number) => { const b = bookWith(d), fs = ask(m); return { b, fs, o: propose(b, fs, m, { cost: cost || undefined, free: !cost, days, working: false }, { from: "Me", who: "Client", project: "P" }) }; };

describe("money the client still owes is not the budget", () => {
  it.each(["I paid ₹5,000 yesterday, only ₹15,000 remains.", "We already paid ₹12,000, ₹3,000 is still pending.", "Only ₹20,000 remains.", "The balance is ₹20,000.", "₹8,000 is due from my side.", "₹15,000 baaki hai.", "Need a logo. I have paid 5000 and 7000 is remaining."])("%s", m => expect(read(m).some(r => r.weightKey === "budget" && r.status === "Confirmed")).toBe(false));
  it("still reads a budget next to it", () => expect(has("Budget is ₹40,000. I paid ₹5,000, so ₹35,000 remains.", "₹40,000")).toBe(true));
  it("a remaining budget is a budget", () => expect(has("I need a website. My budget is ₹15,000.", "₹15,000")).toBe(true));
});
describe("budget and advance in one sentence", () => {
  it.each(["Our budget is ₹60,000 including ₹20,000 upfront.", "₹20,000 advance is included in the ₹60,000 total budget.", "Total budget ₹60,000, ₹20,000 advance."])("%s", m => { expect(has(m, "₹60,000")).toBe(true); expect(has(m, "Budget: ₹20,000")).toBe(false); });
});
describe("price limits", () => {
  it.each(["Add a gallery only if the new price is below ₹42,000.", "Add a gallery only if the revised price stays under ₹42,000.", "Add a gallery only if the final amount is less than ₹42,000.", "Add a gallery only if the price is ₹2,000 or less.", "Add a gallery only if it is ₹2,000 maximum.", "Add a gallery only if it costs ₹2,000 at the most.", "Add a gallery only if you keep it to ₹2,000.", "Add a gallery only if ₹2,000 is the limit."])("%s", m => {
    const { b, fs, o } = offer(deal, m, 300000); void b;
    expect(fs.some(f => f.cond)).toBe(true); expect(unmet(fs, { cost: 300000, later: false, total: 4300000, date: o.next!.agreement.date })).toHaveLength(1);
  });
  it("is quiet when the price fits", () => { expect(unmet(ask("Add a gallery only if the price is ₹2,000 or less."), { cost: 200000, later: false, total: 4200000 })).toEqual([]); expect(unmet(ask("Add a gallery only if the new price is below ₹42,000."), { cost: 100000, later: false, total: 4100000 })).toEqual([]); });
  it("does not compare dollars with rupees", () => expect(unmet(ask("Add a gallery only if it costs under $100."), { cost: 5000, later: false, total: 4005000, cur: "INR" })).toHaveLength(1));
});
describe("a credit has to fit the price", () => {
  const with1 = (price: Deal["price"]): Deal => ({ ...deal, price });
  it("range", () => { const { b, o } = offer(with1({ kind: "range", minor: 4000000, max: 5000000, cur: "INR" }), "Remove the blog.", -6000000); expect(offerStop(b, o)).toMatch(/more than/); });
  it("rate without hours, and no price", () => { for (const p of [{ kind: "hour", minor: 50000, cur: "INR" } as const, undefined]) { const { b, o } = offer(with1(p), "Remove the blog.", -6000000); expect(offerStop(b, o)).not.toBe(""); } });
  it("a small credit on a range is fine", () => { const { b, o } = offer(with1({ kind: "range", minor: 4000000, max: 5000000, cur: "INR" }), "Remove the blog.", -500000); expect(offerStop(b, o)).toBe(""); });
  it("fixed price still works", () => { const { b, o } = offer(deal, "Remove the blog.", -500000); expect(offerStop(b, o)).toBe(""); });
});
describe("two currencies in one box", () => {
  it.each([["₹10,000 USD", "INR"], ["$500 INR", "USD"], ["₹500 dollars", "INR"], ["₹500 USD", ""]])("%s", (s, c) => expect(typed(s, c)).toBeNull());
  it.each([["₹10,000 INR", "INR", 1000000], ["$500 USD", "USD", 50000], ["Rs 500 rupees", "INR", 50000], ["1.5 lakh", "INR", 15000000]] as const)("%s", (s, c, v) => expect(typed(s, c)).toBe(v));
});
describe("every part of a condition counts", () => {
  const open = (o: ReturnType<typeof offer>["o"]) => JSON.stringify(o.next!.agreement.open);
  it("partner approves the price", () => expect(open(offer(deal, "Add a wishlist only if my partner approves the price.", 100000).o)).toContain("partner"));
  it("free and partner agrees", () => { const { fs, o } = offer(deal, "Add a gallery only if it is free and my partner agrees.", 0); expect(open(o)).toContain("partner"); expect(unmet(fs, { cost: 0, later: false })).toEqual([]); });
  it("saving and the same date", () => { const { fs } = offer(deal, "Remove the blog only if we can save ₹4,000 and keep the same date.", -400000, 5); expect(unmet(fs, { cost: -400000, later: true })).toHaveLength(1); expect(unmet(fs, { cost: -400000, later: false })).toEqual([]); });
  it("a price that fits leaves nothing open", () => expect(open(offer(deal, "Add a gallery only if the price is ₹2,000 or less.", 150000).o)).not.toContain("condition"));
});
describe("a message that ends with left", () => {
  const chat = (last: string) => parseChat(`Client: Build my shop\nMe: How much is left?\nClient: ${last}`).map(m => m.text);
  it.each(["I have ₹25,000 left", "Place the logo on the left"])("%s", m => expect(chat(m)).toContain(m));
  it("still skips the notice", () => expect(parseChat("12/12/2026, 10:00 - Ravi: Hello there\n12/12/2026, 10:01 - Ravi: Ravi left\n12/12/2026, 10:02 - Me: Hi").map(m => m.text)).not.toContain("Ravi left"));
});
describe("Telugu removal", () => {
  it("మాత్రం", () => { const rs = read("బ్లాగ్ తీసేయకండి. గ్యాలరీ మాత్రం తీసేయండి."); expect(rs.some(r => r.status === "Confirmed" && r.text === "Blog")).toBe(true); expect(rs.some(r => r.status === "Confirmed" && r.text === "Gallery")).toBe(false); expect(rs.some(r => /Excluded:.*gallery/i.test(r.text))).toBe(true); });
});
describe("rounding", () => {
  it("no payment goes below zero", () => { const s = paySum({ ...deal, price: { kind: "fixed", minor: 2, cur: "INR" }, pays: [1, 2, 3, 4].map(i => ({ id: "" + i, title: "P" + i, pct: 25, state: "unpaid" })) }); expect(s.rows.every(r => r.minor! >= 0)).toBe(true); expect(s.planned).toBe(2); });
  it("moneyStop is quiet", () => expect(moneyStop(deal)).toBe(""));
});
describe("what is built", () => {
  it.each([["I need an online store for my shop. I will send the logo and photos.", "online store"], ["I need a logo for my shop.", "logo"], ["Need an app. We have a logo.", "app"]])("%s", (m, o) => expect(read(m).find(r => r.category === "objective")!.text).toBe("Project objective: " + o));
});
