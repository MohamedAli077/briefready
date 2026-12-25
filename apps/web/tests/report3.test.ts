import { describe, expect, it } from "vitest";
import { analyze } from "../src/analyze";
import { sortRequest } from "../src/deal/work";
import { WORDS } from "../src/lang/words";
import { mergeAi } from "../src/merge";
import type { Requirement } from "../src/types";
import { WATCHOUTS } from "../src/watchouts";

const has = (t: string) => analyze(t).reqs.filter(r => r.status !== "Missing").map(r => `${r.status}: ${r.text}`).join("\n");
const later = (base: string, msg: string) => { const a = analyze(base); return sortRequest(a.reqs, msg, a.projectType).map(f => `${f.kind}: ${f.label}`); };
const SITE = "Website with 5 pages. Budget ₹40,000.";

describe("more than was agreed is extra work", () => {
  it("other page templates and SEO", () => expect(later("Redesign our homepage. Budget $2,000.", "Please also do the other 10 page templates and SEO.")).toEqual(["new: Extra request: other 10 page templates", "new: Extra request: SEO"]));
  it("more articles", () => expect(later("Write 5 articles. Budget $600.", "Write 3 more articles too.")).toEqual(["new: Extra request: 3 more articles"]));
  it.each(["It needs 5 pages.", "Also, the site needs 5 pages."])("an open page count can still be answered: %s", m => expect(later("I need a website. Budget ₹40,000.", m)).toEqual(["settled: Page count: 5"]));
  it("a warning does not hide the extra work next to it", () => expect(later(SITE, "Add a blog and please be available 24/7.").sort()).toEqual(["new: Blog", "unclear: Always available"]));
});
describe("a rate keeps its words", () => {
  it.each([["We agreed $50 per hour for the 3D animation.", "$50 per hour"], ["Website. Budget is 500 rupees/hr.", "₹500 per hour"], ["Manage our Instagram, 4 posts a week, monthly ₹12,000.", "₹12,000 per month"], ["Pay ₹2,000 each article, 5 articles.", "₹2,000 per article"]])("%s", (t, b) => expect(has(t)).toContain("Budget: " + b));
  it.each(["Budget is ₹30,000 a website for my shop.", "Budget ₹30,000. Add a blog a month later."])("a whole price stays one: %s", t => expect(has(t)).toMatch(/Budget: ₹30,000$/m));
});
it.each([["Write 5 travel articles, 3,000 words each.", "5 travel articles"], ["Write 4 long blog posts in 2 weeks.", "4 long blog posts"]])("counts pieces: %s", (t, p) => expect(has(t)).toContain("Pieces: " + p));
describe("new warnings", () => {
  it.each([
    ["Send the AI source files first for a quick review.", "files before the payment"], ["Can you transfer the Git repo to us before the last payment?", "files before the payment"], ["We pay after we get the source code.", "files before the payment"], ["pehle source code bhej do, payment baad mein", "files before the payment"],
    ["Reply to us any time, 24/7.", "always available"], ["You must be available round the clock.", "always available"],
    ["We will use the same logo artwork in our new nationwide campaign too.", "used again for something new"],
    ["The logo should be either minimal or very bold.", "two choices, none picked"], ["I'll know it when I see it.", "no way to tell when it is right"],
  ])("%s", (t, w) => expect(has(t)).toContain("Unclear: To settle: " + w));
  it.each(["Our shop is open 24/7.", "The website should be available 24/7.", "You can call me any time.", "Users can pay with either UPI or card.", "Either blue or green is fine.", "I will send the source files first.", "Full payment first, then you send the source code.", "Give us the source code after the final payment.", "Use the same design for all other pages."])("no false warning: %s", t => expect(has(t)).not.toContain("To settle"));
  it("each new question is ready in Hindi and Telugu", () => { for (const l of ["Files before the payment", "Always available", "Used again for something new", "Two choices, none picked", "No way to tell when it is right"]) expect(WORDS[WATCHOUTS.find(w => w.label === l)!.ask]).toHaveLength(2); });
  it("paying the freelancer later is not a feature", () => expect(has("pehle source code bhej do, payment baad mein")).not.toContain("Online payments"));
});
it("articles for a blog do not ask for a blog page", () => { expect(has("Write 5 travel articles for my blog.")).not.toMatch(/: Blog$/m); expect(has("Website with a blog and a gallery.")).toMatch(/: Blog$/m); });
describe("the AI may not call a warned point agreed", () => {
  const merged = (t: string, points: [string, string][]) => mergeAi(analyze(t).reqs, points.map(([text, q], i): Requirement => ({ id: "X" + i, category: "decision", text, status: "Confirmed", evidence: q, start: t.indexOf(q), end: t.indexOf(q) + q.length, why: "", source: "original_request" })), new Set()).filter(r => r.status !== "Missing").map(r => `${r.status}: ${r.text}`);
  it("24/7", () => { const m = merged("Manage our Instagram, 4 posts a week. Reply to us any time, 24/7.", [["Reply to us any time, 24/7 availability", "Reply to us any time, 24/7"]]); expect(m).toContain("Unclear: To settle: always available"); expect(m.join()).not.toMatch(/Confirmed: Reply/); });
  it("source files first", () => { const q = "Send the AI source files first for a quick review, then we pay the rest"; expect(merged("Packaging design, ₹30,000. " + q + ".", [["AI source files", "AI source files"], ["Send AI source files first for review before final payment", q]]).join()).not.toMatch(/Confirmed: (?:AI|Send)/); });
  it("another wish in the same sentence stays", () => { const q = "Add a wishlist and reply to us 24/7"; expect(merged("Online shop. " + q + ".", [["Wishlist", q]])).toContain("Confirmed: Wishlist"); });
});
it.each([["We agreed $50 per hour for the 3D animation of my product.", "video"], ["Packaging design for my tea brand, ₹30,000.", "logo"], ["I need a poster for our summer campaign.", "logo"], ["Make 10 Instagram posts and a poster every month.", "marketing"], ["Website for my shop with a poster section.", "website"]])("kind of project: %s", (t, k) => expect(analyze(t).projectType).toBe(k));
