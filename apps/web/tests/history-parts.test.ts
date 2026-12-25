import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { agreementOf, rebuilt, type Agreement } from "../src/approval/agreement";
import Paper from "../src/approval/Paper";
import { pointsOf, split } from "../src/approval/parts";
import { active, addVersion, bookOf, newBook, withOldApproval, type Deal, type Version } from "../src/deal/book";
import { propose, settle } from "../src/deal/orders";
import { buildBrief } from "../src/brief";
import type { Requirement } from "../src/types";

const req = (text: string, m: Partial<Requirement> = {}): Requirement => ({ id: text, category: "feature", text, status: "Confirmed", why: "", source: "user_added", ...m }) as Requirement;
const reqs = [req("Five pages"), req("Admin dashboard"), req("Delivery date: 20 January 2027", { category: "date", weightKey: "deadline" })];
const deal: Deal = { price: { kind: "fixed", minor: 2000000, cur: "INR" }, pays: [{ id: "a", title: "Advance", minor: 1000000, state: "unpaid" }, { id: "b", title: "Final", minor: 1000000, state: "unpaid", when: "After design approval", due: "2027-01-15" }], costs: [{ id: "h", what: "Hosting", minor: 300000, cur: "INR", every: "year", by: "client", included: false, sure: "confirmed" }], added: [], support: "30 days" };
const first: Agreement = { ...agreementOf(reqs, "Asha", "Ramesh", "Bakery website", deal), kind: "Website", lang: "te" };
const html = (v: Version) => renderToStaticMarkup(createElement(Paper, { a: v.agreement ?? rebuilt(v.reqs, "", "", "", v.deal), at: v.at, by: v.by, how: v.method, n: v.n }));

describe("issue 9: an old version prints the same for ever", () => {
  const b1 = addVersion({ ...newBook(), deal }, { id: "v1", at: "2 Jan 2027, 10:00 am", ts: 1, by: "Ramesh", method: "link", reqs, deal, agreement: first, what: "First approved scope" });
  const before = html(b1.versions[0]);
  it("shows what was approved, by whom, how and when", () => { for (const x of ["Bakery website", "Website", "Ramesh", "Asha", "Five pages", "₹20,000", "20 January 2027", "After design approval", "Due: 15 January 2027", "Approved through the link", "2 Jan 2027, 10:00 am", "Telugu"]) expect(before).toContain(x); });
  it("stays when names, type, price, payments and version 2 come later", () => {
    const paid = { ...b1, deal: { ...b1.deal, pays: b1.deal.pays.map((p, i) => (i ? p : { ...p, state: "paid" as const, got: 1000000 })) } };
    const o = propose(paid, [], "", { free: false, working: false, days: 5, cost: -500000 }, { from: "New Name", who: "Suresh", project: "Renamed", kind: "Mobile app" }, {}, "o1");
    const b2 = settle({ ...paid, orders: [{ ...o, state: "sent" }] }, "o1", { status: "yes", by: "Suresh", at: "9 Jan 2027", how: "message" }).book;
    expect(active(b2)!.n).toBe(2); expect(html(b2.versions[0])).toBe(before);
    const now = html(b2.versions[1]); for (const x of ["Renamed", "New Name", "Mobile app", "₹15,000", "version 2"]) expect(now).toContain(x);
    const again = bookOf(JSON.parse(JSON.stringify(b2))); expect(html(again.versions[0])).toBe(before);
  });
  it("invents nothing for an approval that kept no copy", () => {
    const v = withOldApproval(newBook(), { at: "1 Dec 2026", reqs }).versions[0], t = html(v);
    expect(t).toContain("before BriefReady kept an exact copy"); expect(t).toContain("Five pages"); expect(t).toContain("The freelancer"); expect(t).not.toContain("Assumed"); expect(t).not.toContain("Still open"); expect(t).toContain("To be agreed");
  });
  it("the full brief names the type that was approved", () => expect(buildBrief(reqs, "Mobile app", "2 Jan 2027", { agreement: first })).toContain("Project type: Website"));
});

describe("issue 10: a part of the agreement", () => {
  it("every important line can be agreed to alone", () => expect(pointsOf(first).map(p => p.key)).toEqual(expect.arrayContaining(["confirmed:0", "confirmed:1", "price", "pays:1", "costs:0", "date", "terms:0"])));
  it("five pages and the price are agreed, hosting, dashboard and support stay open", () => {
    const { yes, no } = split(first, ["confirmed:0", "price"]);
    expect(yes.map(p => p.text)).toEqual(["Five pages", "₹20,000"]); for (const x of ["Admin dashboard", "Hosting", "Support after delivery: 30 days"]) expect(no.map(p => p.text)).toContain(x);
  });
  it("nothing ticked is nothing agreed, and every point is on exactly one side", () => { expect(split(first, []).yes).toEqual([]); for (const ks of [["price"], ["confirmed:1", "date"], ["confirmed:99"]]) { const s = split(first, ks); expect(s.yes.length + s.no.length).toBe(pointsOf(first).length); } });
  it("answers from before still read right", () => { const s = split(first, ["scope", "date"]); expect(s.yes.map(p => p.key)).toEqual(["confirmed:0", "confirmed:1", "date"]); expect(s.no.map(p => p.key)).toContain("price"); });
});
