import { describe, expect, it } from "vitest";
import { analyze } from "../src/analyze";
import { agreementOf, linesOf } from "../src/approval/agreement";
import { buildBrief, checklistFrom, reminders, signoffText } from "../src/brief";
import { active, addVersion, baseTotal, bookOf, handList, newBook, paySum, priceText, termsOf, totalOf, withOldApproval, type Book, type Deal, type Pay } from "../src/deal/book";
import { afterChange, creep, dayOf, missing, plusDays, propose, settle, type Draft } from "../src/deal/orders";
import { compareRows } from "../src/deal/Compare";
import { tight } from "../src/colors";
import { askKey, sortRequest, workReply } from "../src/deal/work";
import { known } from "../src/lang";
import type { Requirement } from "../src/types";

const rs = (n: number) => n * 100;
const deal = (more: Partial<Deal> = {}): Deal => ({ pays: [], costs: [], added: [], price: { kind: "fixed", minor: rs(20000), cur: "INR" }, ...more });
const pay = (title: string, more: Partial<Pay>): Pay => ({ id: title, title, state: "unpaid", ...more });
const req = (text: string, more: Partial<Requirement> = {}): Requirement => ({ id: text, category: "feature", text, status: "Confirmed", why: "", source: "original_request", ...more });
const SHOP = "I need an e-commerce website with five pages. Customers should pay online with Razorpay. My budget is ₹25,000. Delivery by 20 January 2027. I will provide the logo and images. I don't need a login.";
const shop = () => analyze(SHOP).reqs;
const who = { from: "Asha", who: "Ramesh", project: "Clothing shop" };
function approved(d = deal(), reqs = shop()): Book {
  return addVersion({ ...newBook(), deal: d }, { id: "a-1", at: "1 Jan 2027", ts: 1, by: "Ramesh", method: "link", reqs, deal: d, agreement: agreementOf(reqs, who.from, who.who, who.project, d), what: "First approved scope" });
}
const draft = (d: Partial<Draft>): Draft => ({ free: false, working: false, ...d });

describe("the price in the agreement", () => {
  it("is never the client's budget", () => {
    const a = agreementOf(shop(), "Asha", "Ramesh", "Shop");
    expect([a.price, a.budget]).toEqual(["", "₹25,000"]);
    expect(signoffText(a)).toContain("Price: to be agreed");
    const b = agreementOf(shop(), "Asha", "Ramesh", "Shop", deal({ price: { kind: "fixed", minor: rs(18000), cur: "INR" } }));
    expect([b.price, b.budget]).toEqual(["₹18,000", "₹25,000"]);
  });
  it("says what kind of price it is and only totals what can be totalled", () => {
    expect(priceText({ kind: "month", minor: rs(10000), cur: "INR", count: 3 })).toBe("₹10,000 per month × 3 = ₹30,000");
    expect(priceText({ kind: "unit", unit: "reel", minor: rs(500), cur: "INR", count: 10 })).toBe("₹500 per reel × 10 = ₹5,000");
    expect(priceText({ kind: "hour", minor: rs(800), cur: "INR" })).toBe("₹800 per hour");
    expect(baseTotal({ kind: "hour", minor: rs(800), cur: "INR" }).minor).toBeUndefined();
    expect(baseTotal({ kind: "range", minor: rs(20000), max: rs(25000), cur: "INR" }).minor).toBeUndefined();
    expect(priceText({ kind: "free", minor: 0, cur: "INR" })).toBe("No charge");
  });
});

describe("payments", () => {
  it("adds up, and shows what has come and what is left", () => {
    const s = paySum(deal({ pays: [pay("Advance", { minor: rs(5000), state: "paid" }), pay("Design", { minor: rs(5000) }), pay("Delivery", { minor: rs(10000) })] }));
    expect([s.planned, s.diff, s.received, s.left]).toEqual([rs(20000), 0, rs(5000), rs(15000)]);
  });
  it("notices a plan that does not match the price", () => expect(paySum(deal({ pays: [pay("Advance", { minor: rs(5000) }), pay("Rest", { minor: rs(12000) })] })).diff).toBe(-rs(3000)));
  it("percentages of 100 make exactly the price", () => {
    const s = paySum(deal({ price: { kind: "fixed", minor: 1_000_001, cur: "INR" }, pays: [pay("a", { pct: 33.33 }), pay("b", { pct: 33.33 }), pay("c", { pct: 33.34 })] }));
    expect(s.planned).toBe(1_000_001); expect(s.diff).toBe(0);
  });
  it("part payments, waived and late ones", () => {
    const s = paySum(deal({ pays: [pay("a", { minor: rs(10000), state: "partial", got: rs(4000), due: "2027-01-05" }), pay("b", { minor: rs(5000), state: "waived" }), pay("c", { minor: rs(5000), due: "2027-02-01" })] }), new Date(2027, 0, 10));
    expect([s.received, s.left, s.rows[0].left]).toEqual([rs(4000), rs(11000), rs(6000)]);
    expect(s.rows.map(r => r.late)).toEqual([true, false, false]);
  });
  it("ticking a payment does not change what was agreed", () => {
    const a = deal({ pays: [pay("a", { minor: rs(5000) })] }), b = deal({ pays: [pay("a", { minor: rs(5000), state: "paid", got: rs(5000), on: "2027-01-02", ref: "UTR1" })] });
    expect(termsOf(a)).toBe(termsOf(b)); expect(termsOf(a)).not.toBe(termsOf(deal({ pays: [pay("a", { minor: rs(6000) })] })));
  });
});

describe("nothing agreed gets lost", () => {
  const reqs = [req("Project objective: website", { category: "objective" }), req("Ad spend: ad budget ₹50,000", { category: "constraint", weightKey: "adbudget" }), req("Duration: 3 months", { category: "constraint", weightKey: "duration" }), req("Excluded: login"), req("Later: Android app", { status: "Unclear", category: "decision" }),
    req("Client responsibility: provide the logo", { category: "responsibility", weightKey: "content" }), req("Usage rights: full rights", { category: "decision", weightKey: "usage" }), req("Online payments", { weightKey: "pay" }), req("Budget: ₹25,000", { category: "constraint", weightKey: "budget" })];
  const d = deal({ pays: [pay("Advance", { minor: rs(5000), when: "Before work starts" }), pay("Delivery", { minor: rs(15000) })], costs: [{ id: "h", what: "Hosting", minor: rs(3000), cur: "INR", every: "year", by: "client", included: false, sure: "confirmed" }], rounds: { n: 2, means: "one list of changes" }, support: "30 days" });
  const a = agreementOf(reqs, "", "Ramesh", "Shop", d);
  const everywhere = ["Ad spend", "Duration: 3 months", "Usage rights", "Online payments", "₹20,000", "Advance", "₹15,000", "Hosting", "₹3,000", "Rounds of changes included: 2", "30 days"];
  it.each([["the brief and PDF", buildBrief(reqs, "Website", undefined, { deal: d })], ["the message", signoffText(a)], ["the saved snapshot", JSON.stringify(a)]])("%s", (_, text) => { for (const x of everywhere) expect(text).toContain(x); });
  it("keeps exclusions and later wishes in their own place", () => {
    expect(a.excluded).toEqual(["Login"]); expect(a.later).toEqual(["Android app"]);
    expect([...a.confirmed, ...a.provides].join()).not.toMatch(/login|android/i);
    expect(a.open.map(o => o.text).join()).not.toMatch(/android/i);
    expect(checklistFrom(reqs).map(c => c.text).join()).not.toMatch(/login|android/i);
    expect(reminders(a)).toEqual(expect.arrayContaining(["Not included: Login", "Later, not now: Android app", "Duration: 3 months"]));
  });
  it("does not say anything twice", () => { const l = [...a.confirmed, ...a.limits!, ...a.provides, ...a.excluded!]; expect(new Set(l).size).toBe(l.length); });
  it("can translate every line it shows", () => expect(linesOf(a)).toEqual(expect.arrayContaining(["Login", "Android app", "Hosting", "Before work starts"])));
  it("an assumption that costs somebody money is a question, not a fact", () => {
    const missingReqs = analyze("I need a website for my cafe.").reqs, x = agreementOf(missingReqs, "", "", "");
    expect(x.assumed.map(y => y.text).join()).not.toContain("5 pages"); expect(x.open.map(y => y.note).join()).toContain("up to 5 pages");
    const mine = agreementOf(missingReqs, "", "", "", undefined, { pages: { ok: true }, hosting: { off: true } });
    expect(mine.assumed.map(y => y.text)).toContain("The site has up to 5 pages."); expect(JSON.stringify(mine)).not.toContain("You provide hosting");
  });
});

describe("bug, revision or extra work", () => {
  const kinds = (msg: string, n?: number, used = 0) => sortRequest(shop(), msg, "ecommerce", { n, used }).map(f => f.kind);
  it.each([["The payment button is not working.", ["defect"]], ["Change the payment button from blue to green.", ["revision"]], ["Add another payment gateway.", ["new"]], ["The hosting expired yesterday.", ["external"]], ["I want the entire checkout redesigned.", ["changed"]],
    ["The logo you uploaded is incorrect.", ["wrong"]], ["Can you make the website faster?", ["unclear"]], ["Payment nahi chal raha", ["defect"]], ["पेमेंट बटन काम नहीं कर रहा", ["defect"]], ["Bhai bas ek chhota sa change hai", ["unclear"]], ["Thanks, looks good!", []], ["Please take a backup every month", ["maintenance"]],
    ["Maybe add a blog later", ["later"]]] as const)("%s", (m, want) => expect(kinds(m)).toEqual(want));
  it("a speed complaint is a possible bug only when speed was agreed", () => expect(sortRequest([...shop(), req("Pages load in 3 seconds")], "The website is slow", "ecommerce").map(f => f.kind)).toEqual(["defect"]));
  it("uses the agreed number of revision rounds", () => { expect(kinds("Change the heading colour to red", 2, 1)).toEqual(["revision"]); expect(kinds("Change the heading colour to red", 2, 2)).toEqual(["over"]); });
  it("names the agreed line and never says who is at fault", () => { const [f] = sortRequest(shop(), "The payment button is not working.", "ecommerce"); expect(f.about).toMatch(/payment|Razorpay/i); expect(workReply([f])).not.toMatch(/free|my fault|sorry/i); });
  it("sorts each sentence by itself", () => expect(sortRequest(shop(), "The payment button is not working. Also add a wishlist. Change the logo size to bigger.", "ecommerce", { n: 2, used: 0 }).map(f => f.kind)).toEqual(["defect", "new", "revision"]));
  it("flags “same budget” and rush wishes for a decision", () => {
    const f = sortRequest(shop(), "Add an admin dashboard also. Same budget mein ho jayega na?", "ecommerce"); expect(f[0].kind).toBe("new"); expect(f.some(x => /same price/.test(x.label + x.why))).toBe(true);
    expect(kinds("Need the blog tonight, urgent")).toContain("urgent");
  });
  it("can be corrected by hand", () => { const [f] = sortRequest(shop(), "The payment button is not working.", "ecommerce", { used: 0 }, { [askKey("The payment button is not working.")]: "external" }); expect([f.kind, f.mine]).toEqual(["external", true]); });
});

describe("a change with a price", () => {
  const b = approved(), msg = "Please add an admin dashboard", fs = sortRequest(active(b)!.reqs, msg, "ecommerce");
  const o = propose(b, fs, msg, draft({ cost: rs(8000), days: 5 }), who, {}, "o1");
  it("shows the new total and the new date", () => {
    expect(o.next!.agreement.change).toMatchObject({ from: 1, to: 2, cost: "₹8,000", oldTotal: "₹20,000", newTotal: "₹28,000", days: 5, oldDate: "20 January 2027", newDate: "25 January 2027" });
    expect(o.next!.agreement.confirmed.join()).toMatch(/dashboard/i);
  });
  it("needs both a price and a time", () => {
    expect(missing(draft({}), "20 January 2027")).toMatch(/cost/); expect(missing(draft({ cost: rs(8000) }), "20 January 2027")).toMatch(/time/); expect(missing(draft({ free: true, days: 0 }), "")).toBe("");
    expect(missing(draft({ cost: 1, days: 3 }), "January")).toMatch(/choose the new date/);
  });
  it("changes nothing until the client says yes", () => { const open = { ...b, orders: [o] }; expect(active(open)!.n).toBe(1); expect(totalOf(open.deal).minor).toBe(rs(20000)); });
  it("makes version 2 on a yes, and only once", () => {
    const one = settle({ ...b, orders: [o] }, "o1", { status: "yes", by: "Ramesh", at: "2 Jan", how: "link" });
    expect(one.result).toBe("active"); expect(active(one.book)).toMatchObject({ n: 2, by: "Ramesh", method: "link" }); expect(totalOf(one.book.deal).minor).toBe(rs(28000));
    expect(one.book.versions[0]).toEqual(b.versions[0]); // the first approval is untouched
    const two = settle(one.book, "o1", { status: "yes", at: "3 Jan", how: "link" }); expect(two.result).toBe("same"); expect(two.book.versions).toHaveLength(2);
  });
  it("a no keeps the original plan", () => { const r = settle({ ...b, orders: [o] }, "o1", { status: "no", by: "Ramesh", at: "2 Jan", how: "link" }); expect([r.result, r.book.versions.length, totalOf(r.book.deal).minor]).toEqual(["declined", 1, rs(20000)]); });
  it("a yes to an old offer cannot replace a newer version", () => {
    const other = { ...propose(b, sortRequest(active(b)!.reqs, "Also add a blog", "ecommerce"), "Also add a blog", draft({ cost: rs(2000), days: 1 }), who, {}, "o2") };
    const one = settle({ ...b, orders: [o, other] }, "o1", { status: "yes", at: "2 Jan", how: "link" }).book, two = settle(one, "o2", { status: "yes", at: "3 Jan", how: "link" });
    expect(two.result).toBe("old"); expect(two.book.versions).toHaveLength(2); expect(totalOf(two.book.deal).minor).toBe(rs(28000));
  });
  it("the next request is compared with version 2", () => { const b2 = settle({ ...b, orders: [o] }, "o1", { status: "yes", at: "2 Jan", how: "link" }).book; expect(sortRequest(active(b2)!.reqs, "Please add an admin dashboard", "ecommerce").map(f => f.kind)).toEqual(["within"]); });
  it("keeps the payment plan in step and the ticks in place", () => {
    const p = approved(deal({ pays: [pay("Advance", { minor: rs(5000) }), pay("Rest", { minor: rs(15000) })] })), q = propose(p, fs, msg, draft({ cost: rs(8000), days: 5 }), who, {}, "o3");
    const ticked = { ...p, deal: { ...p.deal, pays: p.deal.pays.map((x, i) => (i ? x : { ...x, state: "paid" as const })) }, orders: [q] }, r = settle(ticked, "o3", { status: "yes", at: "2 Jan", how: "link" });
    expect(paySum(r.book.deal)).toMatchObject({ diff: 0, received: rs(5000), left: rs(23000) });
  });
  it("free changes and credits are said openly", () => {
    expect(propose(b, fs, msg, draft({ free: true, days: 0 }), who).next!.agreement.change).toMatchObject({ cost: "", newTotal: "₹20,000", newDate: "20 January 2027" });
    expect(propose(b, fs, msg, draft({ cost: -rs(3000), days: 0 }), who).next!.agreement.change).toMatchObject({ cost: "₹3,000", less: true, newTotal: "₹17,000" });
  });
  it("removing something that was agreed", () => { const f = sortRequest(shop(), "Actually we don't need online payments for now", "ecommerce"), after = afterChange(shop(), f, "x"); expect(after.some(r => r.text === "Online payments")).toBe(false); expect(after.some(r => /^Excluded: online payments/.test(r.text))).toBe(true); });
  it("counts each change once in the running total", () => {
    const all: Book = { ...b, rate: rs(800), orders: [{ ...o, id: "1", state: "approved", hours: 6 }, { ...o, id: "2", state: "approved", cost: 0, hours: 3 }, { ...o, id: "3", state: "declined", hours: 5 }, { ...o, id: "4", state: "sent", hours: 2 }] };
    expect(creep(all)).toMatchObject({ hours: 9, hoursOpen: 2, hoursFree: 3, billed: rs(8000), worth: rs(7200) });
    expect(creep({ ...all, rate: undefined }).worth).toBeUndefined();
  });
});

describe("dates and older projects", () => {
  it("counts days and working days", () => { expect(plusDays("2027-01-20", 5)).toBe("2027-01-25"); expect(plusDays("2027-01-22", 1, true)).toBe("2027-01-25"); expect(plusDays("2027-02-27", 2)).toBe("2027-03-01"); });
  it("does not guess a year", () => { expect(dayOf("20 January 2027")).toBe("2027-01-20"); expect(dayOf("20 January")).toBeUndefined(); expect(dayOf("03/04/2027")).toBeUndefined(); expect(dayOf("31 February 2027")).toBeUndefined(); });
  it("an approval from before versions becomes V1 and invents nothing", () => {
    const b = withOldApproval(bookOf(undefined), { at: "3 Dec 2026", reqs: shop() });
    expect(b.versions).toHaveLength(1); expect(b.versions[0]).toMatchObject({ n: 1, method: "old", at: "3 Dec 2026" }); expect(b.versions[0].agreement).toBeUndefined(); expect(b.versions[0].deal).toBeUndefined();
    expect(withOldApproval(b, { at: "x", reqs: [] })).toBe(b);
  });
  it("survives a damaged save", () => { const b = bookOf({ deal: { pays: "no" } as never, versions: null as never }); expect([b.deal.pays, b.versions]).toEqual([[], []]); });
});

describe("money and changes in the client's language", () => {
  it("prices, times and fixed titles need no AI", () => {
    for (const l of ["₹18,000", "₹10,000 per month × 3 = ₹30,000", "₹500 per reel", "About ₹18,000 (estimate)", "₹20,000 to ₹25,000", "Rounds of changes included: 2", "Support after delivery: 30 days", "Advance", "On delivery", "Hosting", "No charge", "Suggestion, please confirm: The site has up to 5 pages."])
      for (const g of ["hi", "te"] as const) { const t = known(l, g); expect(t, l + " " + g).toBeDefined(); expect((t!.match(/\d+/g) ?? []).sort()).toEqual((l.match(/\d+/g) ?? []).sort()); }
  });
});

describe("handing over", () => {
  it("only lists what fits the kind of work", () => {
    const none = () => false;
    for (const t of ["logo", "video", "content", "marketing"]) expect(handList(t, none).join(" ")).not.toMatch(/hosting|source code|backup/i);
    expect(handList("website", none)).toContain("Domain and hosting in the client’s name"); expect(handList("something new", none)).toEqual(handList("website", none));
    expect(handList("logo", k => k === "Backup")).toContain("Backup");
  });
});

describe("the table with original, revised and change", () => {
  const b = approved(), msg = "Please add an admin dashboard.", fs = sortRequest(active(b)!.reqs, msg, "ecommerce"), was = active(b)!.agreement!;
  it("shows exactly what the client's offer says", () => {
    const next = propose(b, fs, msg, draft({ cost: rs(8000), days: 5 }), who).next!.agreement, [price, date, work] = compareRows(was, next);
    expect(price).toEqual(["Price", "₹20,000", "₹28,000", "+₹8,000", "more"]);
    expect(date).toEqual(["Delivery", "20 January 2027", "25 January 2027", "+5 days", "more"]);
    expect(work.slice(0, 3)).toEqual(["Agreed work", `${was.confirmed.length + was.provides.length + (was.limits?.length ?? 0)} points`, `${next.confirmed.length + next.provides.length + (next.limits?.length ?? 0)} points`]);
    expect(work[3]).toBe("+ " + next.change!.added[0]);
  });
  it("leaves the new values empty while the price is missing, and shows a lower price as less", () => {
    const open = compareRows(was, propose(b, fs, msg, draft({}), who).next!.agreement, "Enter the extra cost");
    expect([open[0][2], open[0][3], open[1][2]]).toEqual(["", "", ""]);
    expect(compareRows(was, propose(b, fs, msg, draft({ cost: -rs(3000), days: 0 }), who).next!.agreement)[0]).toEqual(["Price", "₹20,000", "₹17,000", "−₹3,000", "less"]);
    expect(compareRows(was, propose(b, fs, msg, draft({ free: true, days: 0 }), who).next!.agreement).slice(0, 2).map(r => r[3])).toEqual(["No extra charge", "Same date"]);
  });
});
describe("a marked phrase", () => {
  it("never starts or ends with a space", () => { const t = "with  five pages\n. Next"; const [s, e] = tight(t, 4, 17); expect(t.slice(s, e)).toBe("five pages"); expect(tight("a   b", 1, 4)).toEqual([4, 4]); });
});
