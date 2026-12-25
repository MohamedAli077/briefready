import { describe, expect, it } from "vitest";
import { analyze } from "../src/analyze";
import { clientText, parseChat } from "../src/chat";
import { sortRequest } from "../src/deal/work";
import { mergeAi } from "../src/merge";
import { contextOf } from "../src/when";
import type { Requirement } from "../src/types";

/** Kinds of mistakes found with 40 new chats on 25 December 2026. The wordings here are others than in that test. */
const all = (t: string) => analyze(t).reqs.filter(r => r.status !== "Missing" && r.category !== "objective").map(r => `${r.status}: ${r.text}`);
const asked = (q: string, a: string) => { const c = parseChat(`15/01/2027, 10:00 am - Ramesh: need a website\n15/01/2027, 10:01 am - Ali: ${q}\n15/01/2027, 10:02 am - Ramesh: ${a}`), ct = clientText(c, { me: "Ali" }); return analyze(ct.text, ct.text.length, undefined, contextOf(c, ct.spans, ct.doubts)).reqs; };

describe("money that is not the budget", () => {
  it.each([
    ["Website for my clinic. Once it is live we will give 1,500 per month to maintain it.", undefined],
    ["My friend spent 50,000 on his website. I can go up to 20,000.", "Confirmed: Budget: 20,000"],
    ["Rs 5000 I will send today, remaining 15000 when finished.", undefined],
    ["Our old developer took 40,000. This time 25,000 maximum.", "Confirmed: Budget: 25,000"],
    ["Budget is ₹20,000.\n\nOk I can go to ₹28,000 if you add a gallery.", "Confirmed: Budget: ₹28,000"],
    ["60k, though my boss has not approved it.", "Unclear: Budget: 60k"],
    ["Budget is 30k but I need to discuss with my wife.", "Unclear: Budget: 30k"],
    ["Budget abhi pakka nahi hai, shayad 30k.", "Unclear: Budget: 30k"],
    ["Share the draft with me by 2 April 2027, final by 20 April 2027.", undefined],
    ["Our budget is ₹10,000 per month for Instagram posts.", "Confirmed: Budget: ₹10,000 per month"],
  ])("%s", (t, want) => expect(all(t).find(x => /budget/i.test(x))).toBe(want));
});
describe("a date for one step is not the delivery date", () => {
  it.each([
    ["Send me the wireframes by 3 March 2027. The website must be live by 30 March 2027.", "30 March 2027"],
    ["I will visit your office on 4 March 2027. Finish the site by 31 March 2027.", "31 March 2027"],
    ["15 April 2027 tak site live chahiye, content 1 April 2027 tak de dungi.", "15 April 2027"],
    ["The text will come from our office by 20 May 2027. We open on 15 June 2027.", undefined],
    ["Please deliver the first version by 5 March 2027.", "5 March 2027"],
  ])("%s", (t, want) => { const got = all(t); expect(got.find(x => /Delivery date/.test(x))).toBe(want && "Confirmed: Delivery date: " + want); expect(got.some(x => /Two different/.test(x))).toBe(false); });
});
describe("left out, not decided, or somebody else's", () => {
  it.each([
    ["Gym website with a blog.\n\nTake the blog out, nobody will write.", "Confirmed: Excluded: blog"],
    ["Website with a blog. Don't leave the blog out.", "Confirmed: Blog"],
    ["Customers can order without creating an account.", "Confirmed: Excluded: user accounts"],
    ["Blog? No thanks.", "Confirmed: Excluded: blog"],
    ["Meeru blog pettakandi.", "Confirmed: Excluded: blog"],
    ["Is a blog useful for a clinic?", "Unclear: Blog"],
    ["Not sure about online payments yet.", "Unclear: Online payments"],
    ["If my partner agrees, add online booking.", "Unclear: Only if: Online booking"],
    ["If the customer agrees to the terms, he can pay online.", "Confirmed: Online payments"],
    ["Look at this other shop. They have a blog and more.", "Unclear: Blog"],
    ["My competitor's site has a blog. Add a blog for us too.", "Confirmed: Blog"],
    ["My friend has a website with online booking. I want the same.", "Confirmed: Online booking"],
  ])("%s", (t, want) => expect(all(t)).toContain(want));
});
describe("pages", () => {
  it("asks when the count and the names differ", () => expect(all("We want 3 pages. Pages are Home, Shop, News, Contact.")).toEqual(["Unclear: 4 named pages", "Unclear: Page count does not match the pages listed"]));
  it("reads names of two words", () => expect(all("Four pages: Home, About, Our Work, Contact.")).toEqual(["Confirmed: 4 named pages"]));
  it.each([["How many pages?", "5", "Page count: 5"], ["Kitne page chahiye?", "7 kaafi hai", "Page count: 7"], ["What is your budget?", "25000", "Budget: 25000"]])("%s %s", (q, a, want) => {
    const r = asked(q, a).find(x => x.text === want)!; expect(r.status).toBe("Confirmed"); expect(r.evidence).toContain(a); });
  it.each([["How many pages do you want? And when?", "5"], ["How many products?", "8"], ["How many pages?", "10 days"], ["How many pages?", "4 or 5"]])("does not guess: %s %s", (q, a) => expect(asked(q, a).some(r => r.weightKey === "pages" && r.status === "Confirmed")).toBe(false));
});
describe("later requests", () => {
  const base = analyze("I need a website with 6 pages, a blog and a contact form. Online payments with Razorpay. Budget ₹50,000. Deliver by 15 April 2027.");
  it.each([
    ["Keep the contact form and get rid of the blog.", ["within: Contact form", "removed: Blog"]],
    ["Remove online payments and the blog.", ["removed: Online payments", "removed: Blog"]],
    ["I don't see the contact form on mobile.", ["defect: I don't see the contact form on mobile"]],
    ["Nothing happens when I click pay.", ["defect: Nothing happens when I click pay"]],
    ["Font is too small, make it bigger.", ["revision: Font is too small, make it bigger"]],
    ["Ek video section daal do.", ["new: Extra request: video section"]],
    ["Please don't take out the blog.", ["within: Blog"]],
  ])("%s", (m, want) => expect(sortRequest(base.reqs, m, base.projectType).map(f => `${f.kind}: ${f.label}`)).toEqual(want));
});
describe("joined with the AI", () => {
  const ai = (t: string, text: string, quote: string, weightKey?: string, category: Requirement["category"] = "decision"): Requirement => ({ id: "A1", category, text, status: "Confirmed", evidence: quote, start: t.indexOf(quote), end: t.indexOf(quote) + quote.length, source: "original_request", weightKey, why: "" });
  const keys = new Set(["budget", "deadline", "pages"]);
  it("an advance is kept, but not as the budget", () => { const t = "Website please. I'll transfer 20,000 before you begin.", out = mergeAi(analyze(t).reqs, [ai(t, "Advance payment of 20,000 before work begins", "I'll transfer 20,000 before you begin", "budget")], keys); expect(out.find(r => /^Advance/.test(r.text))).toMatchObject({ weightKey: undefined }); expect(out.some(r => r.weightKey === "budget" && r.status === "Confirmed")).toBe(false); });
  it("“not fixed” stays open", () => { const t = "Website please. The cost is not fixed yet."; expect(mergeAi(analyze(t).reqs, [ai(t, "Total cost is not fixed", "The cost is not fixed yet")], keys).find(r => /not fixed/.test(r.text))!.status).toBe("Unclear"); });
  it("an older mention does not bring a dropped blog back", () => { const t = "Gym site with a blog.\n\nLeave the blog out.", out = mergeAi(analyze(t).reqs, [ai(t, "Blog section", "a blog", undefined, "feature")], keys); expect(out.filter(r => /blog/i.test(r.text)).map(r => r.text)).toEqual(["Excluded: blog"]); });
  it("a long goal does not swallow the contact form", () => { const t = "We need a site with a contact form."; expect(mergeAi(analyze(t).reqs, [ai(t, "Website with contact form", t, undefined, "objective")], keys).some(r => r.text === "Contact form")).toBe(true); });
});
