import { describe, expect, it } from "vitest";
import { active, paySum } from "../src/deal/book";
import { finances } from "../src/deal/finance";
import { moneyStop } from "../src/deal/plan";
import { offerStop } from "../src/deal/orders";
import { demoProjects, isWork } from "../src/workspace";

const TODAY = new Date(2026, 11, 28, 15), ps = demoProjects(TODAY), items = ps.map(p => ({ p, client: p.name.split(" · ")[0], project: p.name }));
describe("the demo workspace", () => {
  it("has nine clients with their own ids", () => { expect(ps).toHaveLength(9); expect(new Set(ps.map(p => p.id)).size).toBe(9); expect(ps.every(p => isWork(p.id) && p.reqs!.length > 3)).toBe(true); });
  it.each(ps.map(p => [p.name, p] as const))("%s fits together", (_, p) => {
    expect(moneyStop(p.book!.deal)).toBe(""); expect(p.book!.orders.length).toBe(p.book!.orders.filter(o => o.items.length && o.title !== "Change").length);
    for (const o of p.book!.orders.filter(o => o.state === "draft")) expect(offerStop(p.book!, o)).toBe("");
    if (p.signed) { expect(p.signed.n).toBe(active(p.book!)!.n); expect(paySum(p.book!.deal, TODAY).diff).toBe(0); }
  });
  it("adds up to what can be worked out by hand", () => {
    const [inr, usd] = finances(items, TODAY).purses;
    // Agreed: 48,000 + 87,000 + 12,000 + 30,000 + 18,000 + 22,000. Received: 23,000 + 50,000 + 12,000 + 10,000 + 9,000 + 11,000. Late: 20,000 + 3,000.
    expect(inr).toMatchObject({ cur: "INR", agreed: 21700000, deals: 6, received: 11500000, late: 2300000 });
    expect(inr.agreed).toBe(inr.received + inr.left); expect(inr.quotes.map(x => x.minor)).toEqual([3500000, 2500000]);
    expect(usd).toMatchObject({ cur: "USD", agreed: 60000, received: 30000, left: 30000 });
  });
  it("shows every stage: questions to ask, ready for the yes, approved", () => {
    const stage = (k: string) => ps.find(p => p.id.endsWith(k))!; expect(stage("priya").signed).toBeUndefined(); expect(stage("priya").score).toBeLessThan(75);
    expect(stage("meera").signed).toBeUndefined(); expect(stage("meera").score).toBeGreaterThanOrEqual(90);
    for (const p of ps.filter(p => p.signed)) { expect(p.score).toBeGreaterThanOrEqual(85); expect(p.reqs!.filter(r => r.status !== "Confirmed").length).toBeLessThanOrEqual(1); }
  });
  it("shows every kind of extra work", () => { const f = finances(items, TODAY); expect(f.free).toHaveLength(2); expect(f.hoursFree).toBe(8); expect(f.declined).toBe(1); expect(f.purses[0].extra.approved).toHaveLength(2); expect(f.purses[0].extra.waiting).toHaveLength(0); expect(f.purses[0].extra.unsent).toHaveLength(1); });
});
