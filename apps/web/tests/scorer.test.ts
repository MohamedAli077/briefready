import { describe, expect, it } from "vitest";
import type { Case } from "../scripts/chat80";
import { backed, dayRoleOf, daysIn, roleOf, sameDay, score, wrongValue } from "../scripts/score2";
import type { Requirement } from "../src/types";

const R = (text: string, evidence?: string, m: Partial<Requirement> = {}): Requirement => ({ id: text, category: "constraint", text, status: "Confirmed", evidence, start: evidence ? 0 : undefined, end: evidence?.length, why: "", source: "original_request", ...m }) as Requirement;
const run = (want: Case["want"], ...rs: Requirement[]) => score({ id: "x", group: "", lang: "", type: "", want }, rs, rs[0]?.evidence ?? "");

describe("issue 12: days are compared with their year", () => {
  it.each([["15 January 2027", "15 January 2028", "different"], ["2027-01-15", "15 January 2027", "same"], ["29 February 2027", "29 February 2028", "impossible"], ["29 February 2028", "29 February 2028", "same"], ["15 January", "15 January 2027", "no year"], ["03/04/2027", "3 April 2027", "two ways"], ["25/04/2027", "25 April 2027", "same"], ["31 April 2027", "1 May 2027", "impossible"], ["१५ जनवरी 2027", "15 January 2027", "same"], ["15 జనవరి 2027", "15 January 2027", "same"], ["15 दिसंबर 2027", "15 December 2027", "same"], ["Jan 15, 2027", "15 January 2027", "same"], ["soon", "15 January 2027", "none"], ["10 February 2027 or 25 February 2027", "25 February 2027", "different"]])("%s and %s: %s", (a, b, r) => expect(sameDay(a, b)).toBe(r));
  it("does not read a page count as a day", () => expect(daysIn("5 pages, 3 maybe")).toEqual([]));
});

describe("issue 13: a right quote never hides a wrong value", () => {
  const q = "My original budget was ₹25,000, but my budget is ₹18,000.";
  it("wrong amount, right quote", () => { const n = run({ budget: "18000" }, R("Budget: ₹25,000", q, { weightKey: "budget" })); expect(n).toMatchObject({ tp: 0, fp: 1, fpValue: 1, fn: 1, words: 1, place: 1 }); });
  it("right amount", () => expect(run({ budget: "18000" }, R("Budget: ₹18,000", q, { weightKey: "budget" }))).toMatchObject({ tp: 1, fp: 0, fn: 0 }));
  it("both amounts in one point are no answer", () => expect(run({ budget: "18000" }, R("Budget: ₹25,000, then ₹18,000", q, { weightKey: "budget" }))).toMatchObject({ tp: 0, fp: 1 }));
  it("wrong year, wrong count, wrong name", () => {
    expect(run({ deadline: "15 January 2027" }, R("Delivery date: 15 January 2028", "15 January 2027", { weightKey: "deadline" })).tp).toBe(0);
    expect(run({ pages: "7" }, R("Page count: 5", "five pages no wait seven pages", { weightKey: "pages" })).tp).toBe(0);
    expect(run({ gateway: "razorpay" }, R("Payment gateway: Stripe", "not Stripe, use Razorpay", { weightKey: "gateway" })).tp).toBe(0);
  });
  it("a right and a wrong claim are one right and one wrong", () => expect(run({ budget: "18000" }, R("Budget: ₹18,000", q, { weightKey: "budget" }), R("Budget: ₹25,000", q, { weightKey: "budget" }))).toMatchObject({ tp: 1, fp: 1 }));
  it("an amount for something else is not the budget", () => { expect(wrongValue("budget", "15000", "Final price: ₹15,000")).not.toBe(""); expect(roleOf("Advance received: ₹5,000")).toBe("paid"); expect(roleOf("Balance ₹5,000")).toBe("left"); expect(roleOf("Ad spend: Ad budget is ₹15,000")).toBe("outside"); expect(roleOf("Maximum budget: ₹9,000")).toBe("budget"); });
  it("a payment or photo date is not the deadline", () => { expect(dayRoleOf("Photos by 5 January 2027")).toBe("content"); expect(wrongValue("deadline", "5 January 2027", "Advance due 5 January 2027")).toContain("payment"); });
  it("a refused thing that is confirmed is a wrong status", () => expect(run({ blog: "no" }, R("Blog", "no blog please"))).toMatchObject({ fp: 1, fpState: 1, trapFell: 1, noFound: 0 }));
  it("a claim its own quote does not carry", () => { expect(backed("budget", R("Budget: ₹18,000", "a website please"))).toBe(false); expect(backed("pages", R("Page count: 5", "five pages"))).toBe(true); expect(backed("pages", R("Page count: 5", "पाँच पेज"))).toBe(true); expect(backed("pages", R("Page count: 5", "రెండు పేజీలు"))).toBe(false); });
  it("made-up words, a wrong place and no quote", () => { const t = "five pages please"; expect(score({ id: "x", group: "", lang: "", type: "" }, [R("Page count: 5", "six pages"), { ...R("Page count: 5", "five pages"), start: 3, end: 13 }, R("Page count: 5")], t)).toMatchObject({ claims: 3, quoted: 2, words: 1, place: 0 }); });
});

describe("issue 14: nothing is left out silently", () => {
  it("a point without a label is counted and named", () => { const n = run({}, R("Wedding theme music", "music")); expect(n.outside).toBe(1); expect(n.unjudged).toEqual(["Wedding theme music"]); expect(n.fp).toBe(0); });
  it("a confirmed decision nobody asked for is wrong", () => expect(run({}, R("Blog", "blog"))).toMatchObject({ fp: 1, fpExtra: 1 }));
  it("an open contradiction is not a found contradiction", () => { expect(run({ budget: "!" }, R("Budget: ₹20,000", "x", { weightKey: "budget", status: "Unclear" }))).toMatchObject({ clash: 1, clashFound: 0 }); });
  it("an empty result finds nothing", () => expect(run({ pages: "5", blog: "no", budget: "?" })).toMatchObject({ tp: 0, fn: 1, want: 1, seen: 0, noFound: 0, open: 1, openShown: 0 }));
  it("the same thing twice is not two right answers", () => expect(run({ admin: "yes" }, R("Admin dashboard", "a"), R("Admin panel", "a"))).toMatchObject({ tp: 1, again: 1 }));
});
