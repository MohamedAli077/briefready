import { describe, expect, it } from "vitest";
import { analyze, pointQuestions, questionsFor } from "../src/analyze";
import { agreementOf, linesOf } from "../src/approval/agreement";
import { checklistFrom, signoffText } from "../src/brief";
import type { Deal } from "../src/deal/book";
import { guessLang } from "../src/lang";
import { afterCheck, claimKey } from "../src/meaning";
import { mergeAi } from "../src/merge";
import type { Requirement } from "../src/types";

// What an outside review of e2bc79a found on 27 December 2026.
const read = (t: string) => { const { reqs, projectType } = analyze(t, t.length); return { reqs, live: reqs.filter(r => r.status !== "Missing"), asks: [...questionsFor(reqs, projectType), ...pointQuestions(reqs, projectType)], a: agreementOf(reqs, "Ali", "Ram", "Site") }; };
const DEAL = { price: { minor: 2600000, cur: "₹" }, pays: [], costs: [], added: [] } as unknown as Deal, KEYS = new Set(["budget", "deadline", "pages", "content", "gateway", "design", "hosting"]);

describe("a wish that waits for somebody's yes", () => {
  it.each([
    ["वेबसाइट पर बुकिंग सिर्फ मैडम की मंजूरी मिलने पर ही रखना।", "booking"], ["Website ki booking option boss green signal isthe ne add chey.", "booking"],
    ["Booking chahiye. Madam ki manzoori milne par hi.", "booking"], ["Add a blog after my partner gives his nod.", "blog"], ["సర్ అనుమతి వచ్చాక బ్లాగ్ పెట్టండి", "blog"],
    ["Blog chahiye lekin boss se puchna padega", "blog"], ["Contact form chahiye. Gallery sir ke approval ke baad.", "gallery"],
  ])("%s", (t, what) => {
    const { live, asks, a } = read(t), hit = live.filter(r => r.text.toLowerCase().includes(what));
    expect(hit.length).toBeGreaterThan(0); expect(hit.every(r => r.status === "Unclear")).toBe(true);
    expect(asks.some(q => hit.some(r => q.reqId === r.id || q.id === "X-" + r.id || q.id === "Q-" + r.weightKey))).toBe(true);
    expect(a.confirmed.join().toLowerCase()).not.toContain(what); expect(signoffText(a)).not.toMatch(new RegExp(`✓ .*${what}`, "i"));
  });
  it.each([["Order aane par notification chahiye. Gallery bhi.", "Gallery"], ["Need online booking. After admin approval the review should be shown.", "Online booking"], ["Gallery chahiye. Photos milne ke baad main bhej dunga.", "Gallery"], ["Need booking. Payment after completion.", "Online booking"], ["Users need permission to upload photos to the gallery. Gallery is a must.", "Gallery"]])("how the site works is no condition: %s", (t, what) => { expect(read(t).a.confirmed).toContain(what); });
});

describe("an old amount is never the agreed one", () => {
  it.each([["Budget 30k bola tha, ab 24k", "24k"], ["Website. Budget 30k bola tha, ab 24k hai.", "24k"], ["30k bola tha, ab 24k", "24k"], ["Website ka budget 65 nahi bhai 45 hazaar hai.", "45 hazaar"], ["Our budget was 30k earlier, now 24k", "24k"], ["బడ్జెట్ 30 వేలు అన్నాను, ఇప్పుడు 24 వేలు", "24 వేలు"], ["Budget 30k. 10k advance dunga.", "30k"], ["Bhai budget 30k socha tha, par 24k hi ho payega", "24k"]])("%s", (t, want) => { const b = read(t).live.filter(r => r.weightKey === "budget"); expect(b.map(r => [r.status, r.text])).toEqual([["Confirmed", "Budget: " + want]]); });
  it.each(["Website. Budget 30k bola tha 24k hai"])("two amounts and no clear choice: %s", t => { const b = read(t).live.filter(r => r.weightKey === "budget"); expect(b.length).toBe(1); expect(b[0].status).toBe("Unclear"); });
});

describe("the client's limit in other words", () => {
  const T = "Need a website with a gallery. Budget ₹28,000. We run ads for ₹6,000 a month.", rules = analyze(T, T.length).reqs;
  const ai = (text: string, q: string, category: Requirement["category"] = "decision"): Requirement => ({ id: "A1", category, text, status: "Confirmed", why: "", source: "original_request", ai: true, evidence: q, start: T.indexOf(q), end: T.indexOf(q) + q.length });
  it.each(["Can stretch to ₹28,000", "Budget for social media website ₹28,000", "Client can go up to 28k", "28,000 rupees is all they have", "Maximum of ₹30,000 the client can spend"])("%s", text => {
    const reqs = [...rules, ai(text, "Budget ₹28,000")], a = agreementOf(reqs, "Ali", "Tara", "Site", DEAL), payload = JSON.stringify({ ...a, budget: "" });
    expect(payload).not.toMatch(/28[,.]?000|28k|30,000/); expect(linesOf({ ...a, budget: "" }).join()).not.toMatch(/28|stretch/i); expect(signoffText(a)).not.toMatch(/28[,.]?000|28k|30,000/); expect(checklistFrom(reqs).map(x => x.text).join()).not.toMatch(/28|30,000/);
  });
  it.each(["Ad spend of ₹6,000 a month", "Free delivery above ₹500", "Hosting costs ₹3,000 a year"])("stays: %s", text => { expect(JSON.stringify(agreementOf([...rules, ai(text, "ads for ₹6,000 a month", "feature")], "", "", "", DEAL))).toContain(text); });
  it("an amount only the AI calls the budget is asked first", () => {
    const t = "Need a site. My friend paid 80,000 for his.", q = "paid 80,000", out = mergeAi(analyze(t, t.length).reqs, [{ ...ai("Budget: ₹80,000", ""), evidence: q, start: t.indexOf(q), end: t.indexOf(q) + q.length, weightKey: "budget" }], KEYS);
    expect(out.some(r => r.weightKey === "budget" && r.status === "Confirmed")).toBe(false);
  });
});

it("what is wanted now, later, or not", () => {
  const has = (t: string) => read(t).live.map(r => (r.status === "Confirmed" ? "+" : "?") + r.text);
  expect(has("Build a website, gallery now and a blog in phase two.")).toEqual(expect.arrayContaining(["+Gallery", "+Later: Blog"]));
  expect(has("A website for my cycle shop. Need a gallery but leave the cart out.")).toEqual(expect.arrayContaining(["+Gallery", "+Excluded: cart"]));
  expect(has("Website chahiye yaar. Online payments ka abhi kuch pakka nahi hai.")).toContain("?Online payments");
  expect(has("వెబ్‌సైట్ కావాలి. రంగులు నీలం తెలుపు.")).toContain("+Colours: blue and white");
  expect(has("Website for my gym. Photos and copy are on me. I own the domain and will handle hosting.")).toEqual(expect.arrayContaining(["+Client responsibility: hosting and domain", "+Client responsibility: Photos and copy"]));
});
it("the language to offer first, for short and mixed messages", () => {
  for (const [t, l] of [["Website ki booking option boss green signal isthe ne add chey.", "te"], ["Website chahiye. Budget 40k max.", "hi"], ["Website kavali. Contact form chaalu anna.", "te"], ["Website me contact form चाहिए, gallery వద్దు please.", "hi"], ["We need a site. 28k final.", "en"], ["Chat with Priya about the site", "en"]]) expect(guessLang(t), t).toBe(l);
});
it("doubt about the wording of a point the rules found does not reopen it, doubt about money or a clear no does", () => {
  const r = (x: Partial<Requirement>): Requirement => ({ id: "R", category: "feature", text: "Online booking", status: "Confirmed", why: "", source: "original_request", evidence: "table booking", start: 0, end: 13, ...x }), v = (says: "yes" | "partly" | "no") => ({ id: "R", says, reason: "not exactly said" });
  const run = (q: Requirement, says: "yes" | "partly" | "no") => afterCheck([q], new Map([[claimKey(q), v(says)]]))[0].status;
  expect(run(r({}), "partly")).toBe("Confirmed"); expect(run(r({}), "no")).toBe("Unclear"); expect(run(r({ ai: true }), "partly")).toBe("Unclear"); expect(run(r({ weightKey: "budget", category: "constraint", text: "Budget: 20k" }), "partly")).toBe("Unclear");
});
it("the AI's second line about the same colours is dropped", () => {
  const t = "Need a website. Use blue and white.", out = mergeAi(analyze(t, t.length).reqs, [{ id: "A1", category: "design", text: "Colours are blue and white", status: "Confirmed", why: "", source: "original_request", ai: true, evidence: "Use blue and white", start: 16, end: 34 }], KEYS);
  expect(out.filter(r => /blue/i.test(r.text))).toHaveLength(1);
});
it("long runs of spaces and words stay fast", () => {
  for (const t of ["Website. Opening" + " ".repeat(8000) + "2 November", "Booking madam " + "ki ".repeat(2500) + "manzoori", "budget " + "30k bola tha par ".repeat(500), "if my partner " + "a ".repeat(4000) + "agrees gallery", "domain " + " ".repeat(8000) + "hosting mera"]) { const s = performance.now(); analyze(t, t.length); expect(performance.now() - s, t.slice(0, 30)).toBeLessThan(3000); }
});
