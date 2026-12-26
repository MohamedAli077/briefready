import { describe, expect, test } from "vitest";
import { analyze } from "../src/analyze";
import type { Verdict } from "../src/api";
import { afterCheck } from "../src/meaning";
import type { Requirement } from "../src/types";

/** Mistakes found on 27 December 2026 with 30 chats that the app had never seen (eval/meaning). */
const sure = (t: string, type?: string) => analyze(t, t.length, type).reqs.filter(r => r.status === "Confirmed").map(r => r.text);
const budget = (t: string) => sure(t).filter(x => x.startsWith("Budget"));

describe("money that is not for this work", () => {
  test.each([
    ["Need a website for my clinic. My receptionist costs me 15,000 a month.", []],
    ["We need a website with a donation page. Our total yearly budget is 6 lakh, for the website we kept 50,000.", ["Budget: 50,000"]],
    ["Logo chahiye bakery ke liye.\n\n3 hazaar. Board banane wala 7 hazaar le raha hai, isliye zyada nahi hai.", ["Budget: 3 hazaar"]],
    ["Rent is 40,000 a month. I can pay 20,000 for the site.", ["Budget: 20,000"]],
    ["Our yearly budget for the website is 50,000.", ["Budget: 50,000"]],
    ["Website for my rent collection app, budget 40,000", ["Budget: 40,000"]],
  ])("%s", (t, want) => expect(budget(t)).toEqual(want));
  test("what a cousin paid, in Telugu", () => expect(budget("Pickles online lo ammali. Ma cousin shop ki 1 lakh ayyindi antta.")).toEqual([]));
});

describe("where, when and how", () => {
  test("payment at the salon is a no to online payment", () => {
    const r = sure("Salon ki website chahiye.\n\nNahi, payment salon mein hi lenge.");
    expect(r).toContain("Excluded: online payments"); expect(r).not.toContain("Online payments");
  });
  test("both ways to pay stay possible", () => expect(sure("Website for my shop. Customers pay at the counter but online payment also.")).toContain("Online payments"));
  test("the phone that is wanted now", () => {
    expect(sure("App banani hai. iPhone baad mein dekhenge, abhi Android.", "app")).toContain("Platforms: Android");
    expect(sure("Need an app for my gym. Android and iOS both.", "app")).toContain("Platforms: Android and iOS");
  });
});

describe("a true fact under the wrong decision", () => {
  const point = (text: string, more: Partial<Requirement> = {}): Requirement => ({ id: "A01", category: "constraint", text, status: "Confirmed", evidence: "8,000", start: 0, end: 5, weightKey: "budget", why: "", ai: true, ...more } as Requirement);
  const after = (r: Requirement, v: Partial<Verdict>) => afterCheck([r], { get: () => ({ id: "A01", says: "yes", reason: "It is for ads.", ...v }) })[0];
  test("stays a fact, and the decision is open again", () => { const r = after(point("8,000 for boosting is separate"), { fits: false }); expect([r.status, r.weightKey]).toEqual(["Confirmed", undefined]); });
  test("a point that names the decision itself is asked", () => { const r = after(point("Budget: 8,000"), { fits: false }); expect([r.status, r.doubt]).toEqual(["Unclear", true]); });
  test("an older server without this answer changes nothing", () => expect(after(point("Budget: 8,000"), {})).toEqual(point("Budget: 8,000")));
});
