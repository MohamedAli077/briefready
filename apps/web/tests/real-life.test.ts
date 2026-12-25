import { describe, expect, it } from "vitest";
import { analyze, pointQuestions, questionsFor } from "../src/analyze";
import { clientText, parseChat } from "../src/chat";
import { linesOf, readMoney } from "../src/deal/talk";
import { sortRequest, workReply } from "../src/deal/work";
import { veil } from "../src/privacy";
import { contextOf } from "../src/when";

/** The 30 situations in docs/round3/REAL_WORLD_SCENARIOS.md. The wording there and here is made up. */
const agreed = analyze("I need a website with 5 pages, a contact form and online payments with Razorpay. Budget is ₹30,000. Deliver by 20 February 2027. I will send the photos.");
const sort = (m: string, r?: { n?: number; used: number }) => sortRequest(agreed.reqs, m, agreed.projectType, r);
const kinds = (m: string, r?: { n?: number; used: number }) => sort(m, r).map(f => f.kind);
const read = (m: string) => { const a = analyze(m); return { a, sure: a.reqs.filter(r => r.status === "Confirmed").map(r => r.text), open: a.reqs.filter(r => r.status === "Unclear").map(r => r.text), asks: [...pointQuestions(a.reqs, a.projectType), ...questionsFor(a.reqs, a.projectType)].map(q => q.text).join(" ") }; };
const chat = (...l: string[]) => { const ms = parseChat(l.map((x, i) => `15/01/2027, 10:${String(i).padStart(2, "0")} am - ${x}`).join("\n")), ct = clientText(ms, { me: "Ali" }); return { reqs: analyze(ct.text, ct.text.length, undefined, contextOf(ms, ct.spans, ct.doubts)).reqs, money: readMoney(linesOf({ msgs: ms, me: "Ali" }, [])) }; };

describe("Real-life situations", () => {
  it("2. cancelling points to the closing step and drops nothing by itself", () => { const f = sort("Cancel the project. We have done 70% already."); expect(f[0]).toMatchObject({ kind: "unclear", label: "Wants to stop the project" }); expect(workReply(f)).toMatch(/what is done and what is paid/); });
  it("3. changes without a limit", () => { expect(sort("Please keep changing the design until I like it.")[0].label).toBe("No limit on changes"); expect(read("Need a logo with unlimited revisions.").asks).toMatch(/fixed number of rounds/); });
  it("4. source files after delivery are not silently included", () => expect(sort("Please send me the editable source files, Figma and PSD.")).toMatchObject([{ kind: "new", label: "Editable source files" }]));
  it("5. lifetime support", () => expect(kinds("If anything breaks you will fix it free, lifetime support na?")).toEqual(["maintenance"]));
  it("6. overnight delivery is a rush request", () => expect(kinds("I need this by tomorrow morning, urgent.")).toEqual(["urgent"]));
  it("7. a number that changes during the work", () => expect(sort("Instead of 5 pages make it 8 pages.")).toMatchObject([{ kind: "changed", label: "Page count: 8" }]));
  it("9. a promised result is asked about, never agreed", () => { const r = read("Need a website. You must guarantee 100 sales per month."); expect(r.open).toContain("To settle: a promised result"); expect(r.sure.join()).not.toMatch(/sales/); expect(r.asks).toMatch(/not the sales/); });
  it("10. images from the internet", () => { expect(read("Need a logo and use any images from Google.").open).toContain("To settle: who owns the images and text"); expect(sort("Use any images from Google.")[0].label).toBe("Who owns the images and text"); });
  it("11. a pasted password is hidden and is not a login feature", () => { expect(veil("Admin login is admin@shop.com password: Shop@123")).not.toContain("Shop@123"); expect(read("Need a website. Admin login is admin@shop.com password: Shop@123").sure).not.toContain("User accounts"); });
  it("12. same as last project", () => { const r = read("I need a website, same as last project."); expect(r.open).toContain("To settle: same as something earlier"); expect(r.asks).toMatch(/Which earlier project/); });
  it("13. 05/02/2027 can be two dates", () => { const r = read("Need a website by 05/02/2027."); expect(r.sure.join()).not.toMatch(/Delivery date/); expect(r.asks).toMatch(/5 February.*2 May|2 May.*5 February/); });
  it("14. a yes to a part is not a yes to everything", () => expect(sort("Pages and price are okay, but not the delivery date.")).toMatchObject([{ kind: "unclear", label: "Does not agree yet: the delivery date" }]));
  it("15. languages are one clear point", () => expect(read("Website in English, Hindi and Telugu.").sure).toContain("Languages: English, Hindi, Telugu"));
  it("16. three small wishes are three extras", () => expect(kinds("Add a small banner. Also a small popup. Also a small gallery.")).toEqual(["new", "new", "new"]));
  it("17. removing something agreed", () => expect(kinds("Remove the contact form, we don't need it now.")).toEqual(["removed"]));
  it("18. five pages stay five when one of them is a dashboard", () => expect(read("Need a website with 5 pages. One page is a dashboard with live sales charts.").sure).toContain("Page count: 5"));
  it("19. in 2 weeks is counted from the day of the message, and still asked", () => expect(chat("Ramesh: Need a website in 2 weeks").reqs.find(r => r.weightKey === "deadline")).toMatchObject({ status: "Unclear", text: expect.stringContaining("29 January 2027") }));
  it("20. liking the design does not change the agreement", () => expect(kinds("The design looks good, approved.")).toEqual([]));
  it("21. two people disagree", () => expect(chat("Owner: Need a website. No blog.", "Ali: ok", "Priya: Add a blog").reqs.some(r => r.text === "Conflicting wishes: blog")).toBe(true));
  it("22. “I sent the advance” is not a budget and not a checked payment", () => { const c = chat("Ramesh: Need a website with 5 pages. I sent the advance ₹5,000 yesterday."); expect(c.reqs.some(r => r.weightKey === "budget" && r.status === "Confirmed")).toBe(false); expect(c.money.agreed).toBeUndefined(); });
  it("23. the most they can spend is not your price", () => { const c = chat("Ramesh: Need a website. Max budget 25k", "Ali: I can do it for ₹22,000", "Ramesh: ok let me think"); expect(c.money.quote!.minor).toBe(22000_00); expect(c.money.agreed).toBeUndefined(); });
  it("24. only if the budget allows", () => expect(read("Need a website. If the budget allows, add a blog.").open).toContain("Only if: Blog"));
  it("25. something for phase 2", () => { const r = read("Need a website. Android app in phase 2."); expect(r.sure).toContain("Later: Android app"); });
  it("26. around 20k, maybe 25k", () => expect(read("Need a website. Budget is around 20k, maybe 25k.").sure.join()).not.toMatch(/Budget/));
  it("27. waiting for somebody else's approval", () => expect(read("Need an app. Release depends on Play Store approval.").open).toContain("To settle: depends on somebody else"));
  it("28. a later message that says the opposite is a change", () => expect(kinds("Actually only 3 pages, not 5.")).toEqual(["changed"]));
  it("29. new wishes after delivery", () => { const f = sort("The site is live. Now make the home page different and add a booking system."); expect(f.some(x => x.kind === "new" && /booking/i.test(x.label))).toBe(true); });
  it("30. “no extra money” is noticed, but is not a request of its own", () => { const f = sort("Add a chat feature, but no extra money."); expect(f).toHaveLength(1); expect(f[0]).toMatchObject({ kind: "new" }); expect(f[0].why).toMatch(/same price/); });
  it("ordinary sentences raise no warning", () => { for (const t of ["Please ensure customers can pay online.", "I will send my own photos.", "Need a Google login.", "The page should always load fast.", "Add a stop button to the video."]) expect(read("Need a website. " + t).open.filter(x => /^To settle/.test(x)), t).toEqual([]); });
});
