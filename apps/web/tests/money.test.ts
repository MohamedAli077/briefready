import { describe, expect, it } from "vitest";
import { amounts, share, show, showSaid, typed } from "../src/deal/money";
import { readMoney, type Line } from "../src/deal/talk";

const one = (t: string) => amounts(t).map(a => [a.min === undefined ? null : a.min / 100, a.minor / 100, a.cur]);
const client = (...t: string[]): Line[] => t.map(text => ({ who: "client", text }));
const talk = (...t: string[]): Line[] => t.map(x => ({ who: x.startsWith("me:") ? "me" : "client", text: x.replace(/^\w+:\s*/, "") }));
const rs = (n: number) => n * 100;

describe("reading amounts", () => {
  it.each([
    ["₹20,000", [[null, 20000, "INR"]]], ["Rs 20k", [[null, 20000, "INR"]]], ["20 hazaar", [[null, 20000, ""]]], ["1.5 lakh", [[null, 150000, ""]]], ["Budget is 2L", [[null, 200000, ""]]],
    ["25 thousand", [[null, 25000, ""]]], ["20 to 25k", [[20000, 25000, ""]]], ["Maximum 30k", [[null, 30000, ""]]], ["15k per month", [[null, 15000, ""]]], ["₹20,000 - ₹25,000", [[20000, 25000, "INR"]]],
    ["$1,200.50 total", [[null, 1200.5, "USD"]]], ["€900", [[null, 900, "EUR"]]], ["between 20k and 25k", [[20000, 25000, ""]]], ["budget 25000", [[null, 25000, ""]]], ["500 rupees", [[null, 500, "INR"]]],
    ["बजट २० हजार रुपये", [[null, 20000, "INR"]]], ["బడ్జెట్ 25 వేలు", [[null, 25000, ""]]], ["₹1,20,000", [[null, 120000, "INR"]]], ["5000/-", [[null, 5000, "INR"]]],
  ])("%s", (t, want) => expect(one(t)).toEqual(want));
  it.each(["10k followers", "5 pages by 20 January 2027", "call me on 9876543210", "around 500 words", "2 to 3 weeks", "10:30 am", "30 products", "deliver in 2027", "5000 images"])("is not money: %s", t => expect(amounts(t)).toEqual([]));
  it("keeps up to, about, periods and counts", () => {
    expect(amounts("Maximum 30k")[0].cap).toBe(true);
    expect(amounts("Budget 20k tak hai")[0].cap).toBe(true);
    expect(amounts("around ₹20,000")[0].approx).toBe(true);
    expect(amounts("₹10,000 per month for three months")[0]).toMatchObject({ every: "month", count: 3 });
    expect(amounts("₹500 per reel for ten reels")[0]).toMatchObject({ unit: "reel", count: 10 });
    expect(showSaid(amounts("₹10,000 per month for three months")[0])).toBe("₹10,000 per month for 3 months");
  });
  it("is exact", () => {
    expect(amounts("₹0.10 per word")[0].minor + amounts("₹0.20 per word")[0].minor).toBe(30);
    expect(amounts("1.15 lakh")[0].minor).toBe(rs(115000));
    expect(show(rs(120000))).toBe("₹1,20,000"); expect(show(150, "USD")).toBe("$1.50"); expect(show(rs(500), "")).toBe("500");
    expect(typed("18k")).toBe(rs(18000)); expect(typed("₹ 18,000")).toBe(rs(18000)); expect(typed("1.5 lakh")).toBe(rs(150000)); expect(typed("soon")).toBeNull(); expect(typed("-5")).toBeNull();
    expect(share(rs(20000), 33.33)).toBe(666600);
  });
});

describe("who said which amount", () => {
  it("1. a budget that can stretch", () => expect(readMoney(client("My budget is 20k but I can stretch to 25k.")).budget).toMatchObject({ min: rs(20000), max: rs(25000) }));
  it("2. their quote and the counter offer", () => {
    const c = readMoney(client("Your 25k quote is too expensive. Can you do 18k?"));
    expect([c.quote?.minor, c.counter?.minor, c.budget, c.agreed]).toEqual([rs(25000), rs(18000), undefined, undefined]);
  });
  it("3. money already paid is not a budget", () => {
    const c = readMoney(client("I already paid 5k out of 20k."));
    expect(c.paid.map(x => x.minor)).toEqual([rs(5000)]); expect(c.all.find(x => x.role === "total")?.minor).toBe(rs(20000)); expect(c.budget).toBeUndefined();
  });
  it("4. a total that includes hosting", () => expect(readMoney(client("The entire project is 30k including hosting.")).all[0]).toMatchObject({ role: "total", minor: rs(30000), included: ["Hosting"] }));
  it("5. the fee and the yearly hosting stay apart", () => {
    const c = readMoney(talk("me: Development is 25k and hosting is 3k per year."));
    expect(c.quote).toMatchObject({ minor: rs(25000), every: undefined }); expect(c.expenses[0]).toMatchObject({ minor: rs(3000), every: "year", what: "Hosting" });
  });
  it("6. budget and quote in one sentence", () => {
    const c = readMoney(client("My budget is ₹50,000, but your quote is ₹35,000."));
    expect([c.budget?.max, c.quote?.minor, c.agreed]).toEqual([rs(50000), rs(35000), undefined]);
  });
  it("7 and 8. rates keep their unit", () => {
    expect(readMoney(talk("me: ₹10,000 per month for three months.")).quote).toMatchObject({ minor: rs(10000), every: "month", count: 3 });
    expect(readMoney(talk("me: ₹500 per reel for ten reels.")).quote).toMatchObject({ minor: rs(500), unit: "reel", count: 10 });
  });
  it("9. an old estimate does not count", () => {
    const c = readMoney(talk("me: The old estimate was 40k. Final quotation is 32k."));
    expect([c.quote?.minor, c.old[0].minor]).toEqual([rs(32000), rs(40000)]);
  });
  it("10. advertising money is not the fee", () => {
    const c = readMoney(client("Our advertising spend is 50k and your management fee is 10k."));
    expect([c.adspend?.minor, c.quote?.minor, c.budget]).toEqual([rs(50000), rs(10000), undefined]);
  });
});

describe("when a price is agreed", () => {
  const start = ["client: My maximum budget is ₹25,000.", "me: I can complete this for ₹18,000."];
  it("needs a clear go-ahead to one open offer", () => {
    const c = readMoney(talk(...start, "client: Okay, let's proceed."));
    expect(c.budget).toMatchObject({ max: rs(25000), cap: true }); expect(c.agreed?.money.minor).toBe(rs(18000));
  });
  it.each(["👍", "ok", "haan"])("is only a maybe after “%s”", y => { const c = readMoney(talk(...start, "client: " + y)); expect(c.agreed).toBeUndefined(); expect(c.maybe?.money.minor).toBe(rs(18000)); });
  it.each(["Okay, let's proceed but reduce the price", "Let's start if you add a blog", "Can we start?", "Not now, go ahead later"])("is not agreed after “%s”", y => expect(readMoney(talk(...start, "client: " + y)).agreed).toBeUndefined());
  it("is not agreed when two prices are open", () => expect(readMoney(talk("me: Basic is 18k. With the app my price is 25k.", "client: Okay, let's proceed.")).agreed).toBeUndefined());
  it("a counter offer that the freelancer accepts", () => expect(readMoney(talk(...start, "client: Can you do 15k?", "me: Okay, let's start.")).agreed?.money.minor).toBe(rs(15000)));
  it("the freelancer cannot accept their own price", () => expect(readMoney(talk(...start, "me: Okay, let's proceed.")).agreed).toBeUndefined());
  it("“advance kal bhej dunga” is not a payment", () => expect(readMoney(client("Advance 5k kal bhej dunga")).paid).toEqual([]));
});
