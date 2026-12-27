import { describe, expect, it } from "vitest";
import { analyze, questionsFor } from "../src/analyze";
import { guessLang } from "../src/lang";
import { mask } from "../src/privacy";
import { mergeAi } from "../src/merge";
import type { Requirement } from "../src/types";

const read = (t: string) => { const a = analyze(t, t.length); return { ...a, lines: a.reqs.map(r => `${r.status}: ${r.text}`), asks: questionsFor(a.reqs, a.projectType).map(q => q.id) }; };

describe("what the client already said is not asked again", () => {
  const t = read("I am Tara. I need a website for my bakery. I will provide photos, text, domain and hosting. Use blue and white. Budget Rs 26,000.");
  it("content and hosting from one sentence are two answers", () => { expect(t.lines).toContain("Confirmed: Client responsibility: provide photos and text"); expect(t.lines).toContain("Confirmed: Client responsibility: provide domain and hosting"); });
  it("no question about them, or about the colours", () => { for (const id of ["Q-content", "Q-hosting", "Q-design", "Q-budget"]) expect(t.asks).not.toContain(id); });
  it("only hosting still leaves the content open", () => expect(read("Website for my shop. I will provide domain and hosting.").asks).toContain("Q-content"));
  it("a colour of something else is no design", () => expect(read("Website for my shop. We use white paper and blue ink in our store.").lines.join()).not.toMatch(/Colours/));
});

describe("a date for one step ends where the next thing starts", () => {
  const t = read("Website needed. I'll send pics by 9 August, site must be ready by 23 August.");
  it("the client's own part has only its own day", () => { const own = t.lines.filter(x => /Client responsibility|Date along the way/.test(x)); expect(own.length).toBeGreaterThan(0); for (const x of own) expect(x).not.toMatch(/23 August/); });
  it("the work is due on the later day", () => expect(t.lines.join("\n")).toMatch(/^Confirmed: Delivery date: 23 August\.?$/m));
});

describe("the language that is offered first", () => {
  it.each(["Website mein gallery aur contact form dono chahiye pls.", "Website bana do. Gallery pakki hai, blog ka dekhte hain.", "Clinic website chahiye. Booking doctor haan bole toh add karna.", "Website ka budget 33k hai, rent 12k hai mera."])("Hindi: %s", t => expect(guessLang(t)).toBe("hi"));
  it.each(["Website kavali boss. Login avasaram ledhu asalu.", "Website lo online payment tarvatha, ippudu gallery pettu.", "Website kavali. Budget 18k nunchi 23k varaku."])("Telugu: %s", t => expect(guessLang(t)).toBe("te"));
  it.each(["Hi, I need a website for my bakery with a gallery. Budget 20k.", "Please use the logo we sent. Anna will call you, and Ki Studio pays.", "Website for my restaurant Kavali Kitchen, 5 pages, online booking and a blog for our chef.", "Need a site for Bhai Bhai Stores. Contact form and gallery please, that is all."])("English: %s", t => expect(guessLang(t)).toBe("en"));
});

describe("addresses without a word for the building", () => {
  it.each(["Flat 402, Silver Fern, Pune", "Flat No. 8, Palm Court, Delhi"])("%s is hidden", a => expect(mask(`We are at ${a}. Need a site.`)).toBe("We are at [address hidden]. Need a site."));
  it.each(["Flat 500, Budget Fixed, Monday", "Website with 3 pages, Gallery, Blog", "Flat 2000, Price Final, Pune"])("%s stays", a => expect(mask(a)).toBe(a));
});

describe("the AI alone cannot turn a doubt into a yes", () => {
  const t = "Website for our salon. Add booking once the owner gives the green light.", rules = analyze(t, t.length).reqs, at = t.indexOf("Add booking");
  const ai: Requirement = { id: "R01", category: "feature", text: "Online booking", status: "Confirmed", evidence: "Add booking", start: at, end: at + 11, why: "x", source: "original_request" };
  it("the rules ask", () => expect(rules.find(r => /booking/i.test(r.text))?.status).toBe("Unclear"));
  it("the merged list still asks", () => expect(mergeAi(rules, [ai], new Set(["budget", "deadline", "content"])).filter(r => /booking/i.test(r.text)).every(r => r.status === "Unclear")).toBe(true));
});
