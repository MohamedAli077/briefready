import { describe, expect, test } from "vitest";
import { analyze } from "../src/analyze";
import { agreementOf } from "../src/approval/agreement";
import { addVersion, newBook, NO_DEAL, type Book, type Deal } from "../src/deal/book";
import { missing, offerStop, propose, unmet, type Draft } from "../src/deal/orders";
import { isDay, sortRequest, workReply } from "../src/deal/work";
import { afterCheck } from "../src/meaning";
import type { Requirement } from "../src/types";

/** Sentences an outside review of 25 December 2026 typed into the live site, and more of the same kind. */
const BRIEF = "I need a website with 5 pages. I need a blog and a contact form. Online payments with Razorpay. Budget ₹40,000. Deliver by 20 January 2027.";
const a = analyze(BRIEF), sort = (m: string) => sortRequest(a.reqs, m, a.projectType), kinds = (m: string) => sort(m).map(f => `${f.kind}: ${f.label.replace(/^Extra request:\s*/, "")}`);
const deal: Deal = { ...NO_DEAL, price: { kind: "fixed", minor: 4000000, cur: "INR" } } as Deal;
const book = (reqs: Requirement[] = a.reqs): Book => addVersion({ ...newBook(), deal }, { id: "v1", at: "1 January 2027", ts: 1, method: "message", reqs, deal, agreement: agreementOf(reqs, "Ali", "Ramesh", "Shop", deal, {}), what: "First" } as never);
const offer = (m: string, d: Partial<Draft>) => propose(book(), sort(m), m, { free: false, working: false, ...d }, { from: "Ali", who: "Ramesh", project: "Shop" });

describe("keeping something is not removing it", () => {
  test.each(["Don't remove the blog.", "Don’t remove the blog.", "Do not remove the blog.", "Please don't delete the blog", "Never mind, don't remove the blog.", "I didn't ask you to remove the blog.", "We don't want to drop the blog.", "You should not remove the blog", "Please keep the blog.", "Blog mat hatao.", "Blog ko mat hatao", "Blog hatana mat", "Blog remove mat karo", "Blog teeseyakandi", "ब्लॉग मत हटाओ", "బ్లాగ్ తీసేయకండి", "We can't launch without the blog.", "Remove the blog. Sorry, keep it."])("%s", m => {
    expect(kinds(m).filter(k => /^removed|^new/.test(k))).toEqual([]); expect(sort(m).some(f => f.kind === "within" && f.label === "Blog")).toBe(true);
  });
  test.each(["Remove the blog.", "Please drop the blog", "Can you remove the blog?", "We don't need the blog anymore", "Blog hata do", "Blog nahi chahiye", "ब्लॉग हटा दो", "బ్లాగ్ తీసేయండి"])("still removed: %s", m => expect(kinds(m)).toContain("removed: Blog"));
  test("one stays and one goes", () => { const k = kinds("Don't remove the blog but remove the contact form."); expect(k).toContain("removed: Contact form"); expect(k).not.toContain("removed: Blog"); });
  test("the same in the first message", () => { const r = analyze("I need a website with a blog. My partner is unsure but don't remove the blog.").reqs.map(x => x.text); expect(r).toContain("Blog"); expect(r).not.toContain("Excluded: blog"); });
  test("a question is not a decision", () => { const f = sort("Should we remove the blog?"); expect(f.map(x => x.kind)).toEqual(["unclear"]); expect(workReply(f)).toContain("should I keep it or remove it?"); });
});

describe("two requests in one sentence", () => {
  test.each([
    ["Remove the blog and add a wishlist instead.", ["removed: Blog", "new: wishlist"]], ["Remove the blog. Please add a wishlist.", ["removed: Blog", "new: wishlist"]], ["Remove the blog and add a chatbot instead.", ["removed: Blog", "new: chatbot"]],
    ["Remove the blog, add a wishlist", ["removed: Blog", "new: wishlist"]], ["Blog hata do aur wishlist add karo", ["removed: Blog", "new: wishlist"]],
  ])("%s", (m, want) => expect(kinds(m)).toEqual(want));
  test.each(["The checkout is broken and please add a wishlist.", "The checkout is not working, also add a wishlist", "Add a wishlist and fix the broken checkout"])("a fault and new work: %s", m => { const f = sort(m); expect(f.map(x => x.kind).sort()).toEqual(["defect", "new"]); expect(f.find(x => x.kind === "new")!.label).toMatch(/wishlist/); });
  test("every quote is the client's own words", () => { const m = "Remove the blog and add a wishlist instead."; for (const f of sort(m)) expect(m).toContain(f.quote.trim()); });
  test("an everyday \"add and remove\" is one feature, and keeping the price is not work", () => {
    expect(kinds("Add an option to add and remove products")).toHaveLength(1); expect(kinds("Add a wishlist and keep the same price").filter(k => /^new/.test(k))).toEqual(["new: wishlist"]);
  });
  test("one request stays one", () => expect(kinds("Add a page for customers and admins")).toHaveLength(1));
});

describe("details stay in the name of the work", () => {
  test.each([["Please add an admin dashboard with analytics.", /analytics/], ["Please add a login page with OTP.", /OTP/], ["Keep Razorpay and add Stripe as a second gateway.", /Stripe/], ["Please add an admin dashboard with sales reports and charts", /reports/]])("%s", (m, re) => {
    const f = sort(m).filter(x => x.kind === "new"); expect(f.some(x => re.test(x.label))).toBe(true); expect(workReply(sort(m))).toMatch(re);
    expect(offer(m, { cost: 100000, days: 0 }).next!.agreement.confirmed.join(" ")).toMatch(re);
  });
  test("a second gateway does not replace the first", () => {
    const f = sort("Please add UPI and integrate Stripe."); expect(f.map(x => x.kind)).toEqual(["new", "new"]);
    expect(offer("Please add UPI and integrate Stripe.", { cost: 1, days: 0 }).next!.reqs.some(r => /Razorpay/.test(r.text))).toBe(true);
  });
  test("more than what was agreed", () => { expect(kinds("Add a blog with comments")).toEqual(["new: blog with comments"]); expect(kinds("Add the blog")).toEqual(["within: Blog"]); });
  test("a switch still replaces it", () => expect(sort("Use Stripe instead of Razorpay").some(x => x.kind === "changed")).toBe(true));
  test("nothing to add, nothing changed", () => expect(kinds("Please add an admin dashboard")).toEqual(["new: Admin dashboard"]));
});

describe("one delivery date everywhere", () => {
  const m = "Can you deliver by 10 Jan 2027 for the same price?", asked = "10 Jan 2027";
  const dates = (d: Partial<Draft>) => { const x = offer(m, { free: true, ...d }).next!.agreement; return [x.date, x.change!.newDate]; };
  test("the date the freelancer keeps", () => { expect(dates({ days: 0 })).toEqual(["20 January 2027", "20 January 2027"]); expect(dates({ date: "2027-01-20" })).toEqual(["20 January 2027", "20 January 2027"]); });
  test("the date the client asked for", () => { const o = offer(m, { free: true, date: "2027-01-10" }); expect(dates({ date: "2027-01-10" })).toEqual(["10 January 2027", "10 January 2027"]); expect(o.next!.agreement.change!.days).toBe(-10); expect(offerStop(book(), o)).toBe(""); });
  test("it has to be chosen", () => { expect(sort(m).some(isDay)).toBe(true); expect(missing({ free: true, working: false, days: 0 }, "20 January 2027", asked)).toContain("Choose the delivery date"); expect(missing({ free: true, working: false, date: "2027-01-10" }, "20 January 2027", asked)).toBe(""); });
  test("an older offer with two dates is stopped", () => { const o = offer(m, { free: true, days: 0 }); o.next!.agreement.date = "10 January 2027"; expect(offerStop(book(), o)).toContain("two different delivery dates"); });
  test("the reply says which date stands", () => expect(workReply(sort(m), { cost: "none", days: "none", stays: "20 January 2027" })).toContain("In this offer the delivery date is 20 January 2027"));
});

test.each(["Remove the blog. Remove the contact form.", "Add a gallery. Remove the blog.", "Remove the blog, remove the contact form and add a gallery"])("no two points share an id: %s", m => {
  const ids = offer(m, { cost: 100, days: 1 }).next!.reqs.map(r => r.id); expect(new Set(ids).size).toBe(ids.length);
});

describe("conditions", () => {
  test.each([["Add a wishlist if it's free.", "wishlist", "if it's free"], ["Add a gallery only if it doesn't delay delivery.", "gallery", "only if it doesn't delay delivery"], ["Include the admin panel if the total stays under ₹50,000.", "Admin", "if the total stays under ₹50,000"], ["Add three more pages, provided there is no extra charge.", "three more pages", "provided there is no extra charge"], ["If it's free, add a wishlist", "wishlist", "If it's free"]])("%s", (m, what, cond) => {
    const f = sort(m).filter(x => x.kind === "new"); expect(f).toHaveLength(1); expect(f[0].label.toLowerCase()).toContain(what.toLowerCase()); expect(f[0].label).not.toMatch(/free|delay|charge|under/); expect(f[0].cond).toBe(cond);
  });
  test("a price or date that does not fit is noticed", () => {
    const free = sort("Add a wishlist if it's free."), late = sort("Add a gallery only if it doesn't delay delivery."), cap = sort("Include the admin panel if the total stays under ₹50,000.");
    expect(unmet(free, { cost: 500, later: false })).toHaveLength(1); expect(unmet(free, { cost: 0, later: true })).toEqual([]);
    expect(unmet(late, { cost: 500, later: true })).toHaveLength(1); expect(unmet(late, { cost: 500, later: false })).toEqual([]);
    expect(unmet(cap, { cost: 1500000, later: false, total: 5500000 })).toHaveLength(1); expect(unmet(cap, { cost: 500000, later: false, total: 4500000 })).toEqual([]);
  });
  test("being polite is not a condition", () => expect(sort("Add a wishlist if possible")[0].cond).toBeUndefined());
  test("work that waits for something is for later", () => expect(sort("We will proceed with the mobile app only after the website is profitable.").map(f => f.kind)).toEqual(["later"]));
});

describe("a date for one step is not the delivery date", () => {
  const due = (t: string) => analyze(t).reqs.filter(r => r.weightKey === "deadline").map(r => `${r.status}: ${r.text}`);
  test.each(["I need a website. By March 10, I will send you the product photographs.", "I need a website. Before April 1, please show me the first design draft.", "I need a website. Until January 20, we are only collecting requirements."])("%s", t => { expect(due(t).join()).toMatch(/^Missing/); expect(analyze(t).reqs.some(r => r.text.startsWith("Date along the way: "))).toBe(true); });
  test.each([["I need a website by 1 April 2027. I will send the photos by 10 March 2027.", "1 April 2027"], ["I need a website. I will send photos by 10 March 2027 and need the site ready by 1 April 2027.", "1 April 2027"], ["I need a website before April 1", "April 1"], ["We will need it by 5 March 2027", "5 March 2027"]])("%s", (t, d) => expect(due(t)).toEqual(["Confirmed: Delivery date: " + d]));
  test("the AI check may still doubt what the date is for", () => {
    const r = analyze("I need an Android app before 1 April 2027.").reqs.filter(x => x.weightKey === "deadline"), say = (reason: string) => afterCheck(r, { get: () => ({ id: "x", says: "partly", reason }) })[0].status;
    expect(say("Client said before 1 April 2027, not exactly on that date.")).toBe("Confirmed"); expect(say("This is the date for the first draft, not the delivery.")).toBe("Unclear"); expect(say("")).toBe("Unclear");
  });
});
