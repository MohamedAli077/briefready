import { describe, expect, it } from "vitest";
import { analyze, pointQuestions, questionsFor } from "../src/analyze";
import { agreementOf } from "../src/approval/agreement";
import { clientText, parseChat } from "../src/chat";
import { NO_DEAL, type Deal } from "../src/deal/book";
import { linesOf, readMoney } from "../src/deal/talk";
import { mergeAi } from "../src/merge";
import { risksOf, standing } from "../src/risk";
import { contextOf } from "../src/when";
import type { Requirement } from "../src/types";

function chat(...lines: [string, string][]) {
  const raw = lines.map(([w, t], i) => `15/01/2027, 10:${String(i).padStart(2, "0")} am - ${w}: ${t}`).join("\n");
  const msgs = parseChat(raw), ct = clientText(msgs, { me: "Ali" });
  return { ...analyze(ct.text, ct.text.length, undefined, contextOf(msgs, ct.spans, ct.doubts)), lines: linesOf({ msgs, me: "Ali" }, []) };
}
const GROUP: [string, string][] = [["Owner", "Website for our school please, no online payments."], ["Ali", "Noted."], ["Manager", "Add Razorpay so parents can pay fees."]];

describe("Two people who disagree", () => {
  const a = chat(...GROUP), clash = a.reqs.find(r => /^Conflicting wishes/.test(r.text))!;
  it("agrees to neither side and names both people", () => {
    expect(clash.status).toBe("Unclear");
    expect(clash.why).toContain("Owner"); expect(clash.why).toContain("Manager");
    expect(a.reqs.filter(r => r.status === "Confirmed" && /pay|razorpay/i.test(r.text))).toEqual([]);
  });
  it("asks who is right, and does not ask about a gateway yet", () => {
    expect(pointQuestions(a.reqs, a.projectType).map(q => q.text).join(" ")).toMatch(/Owner wrote “.*no online payments.*”, and Manager wrote “.*Razorpay.*”\. Which one should I follow\?/);
    expect(questionsFor(a.reqs, a.projectType).some(q => q.id === "Q-gateway")).toBe(false);
  });
  it("the AI cannot turn one side into agreed work", () => {
    const ai = [{ id: "A1", category: "feature", text: "Online payments with Razorpay", status: "Confirmed", evidence: "Add Razorpay", start: 0, end: 12, why: "", source: "original_request" }] as Requirement[];
    expect(mergeAi(a.reqs, ai, new Set()).filter(r => r.status === "Confirmed" && /pay/i.test(r.text))).toEqual([]);
  });
  it("is settled when the person changes their own mind", () => {
    expect(chat(...GROUP, ["Owner", "Okay, add online payments."]).reqs.some(r => /^Conflicting wishes/.test(r.text))).toBe(false);
  });
  it("one person alone never disagrees with anybody", () => {
    expect(chat(["Owner", "No online payments."], ["Owner", "Actually add Razorpay."]).reqs.some(r => /^Conflicting wishes/.test(r.text))).toBe(false);
  });
  it("people who agree are left alone", () => {
    const r = chat(["Owner", "Need a website with a contact form."], ["Manager", "Yes, contact form is important."]).reqs;
    expect(r.some(x => /^Conflicting wishes/.test(x.text))).toBe(false); expect(r.some(x => x.text === "Contact form" && x.status === "Confirmed")).toBe(true);
  });
});

describe("Check before you send", () => {
  const run = (c: ReturnType<typeof chat>, deal: Deal = NO_DEAL, na = {}) => { const card = agreementOf(c.reqs, "Ali", "Ramesh", "Shop", deal); return { card, risks: risksOf({ reqs: c.reqs, type: c.projectType, deal, card, said: readMoney(c.lines), waits: [], na }) }; };
  const c = chat(["Ramesh", "Need a website with 5 pages. Budget is ₹25,000. Deliver by 20 February 2027. I will send the photos."]);
  const fixed = (minor: number): Deal => ({ ...NO_DEAL, price: { kind: "fixed", minor, cur: "INR" } });
  it("a budget is not a price", () => expect(run(c).risks.find(r => r.id === "price")).toMatchObject({ level: "high", why: expect.stringContaining("budget is not a price") }));
  it("every line says what to do", () => { for (const r of run(c).risks) { expect(r.why.length).toBeGreaterThan(10); expect(["ask", "price"]).toContain(r.act); } });
  it("notices a price that differs from the one agreed in the chat", () => {
    const said = chat(["Ramesh", "Need a website with 5 pages."], ["Ali", "My price is ₹20,000. Okay?"], ["Ramesh", "Yes, ₹20,000 is confirmed, go ahead."]);
    expect(run(said, fixed(24000_00)).risks.some(r => r.id === "quote")).toBe(true);
    expect(run(said, fixed(20000_00)).risks.some(r => r.id === "quote")).toBe(false);
  });
  it("free work needs no price and no payment plan", () => {
    const ids = run(c, { ...NO_DEAL, price: { kind: "free", minor: 0, cur: "INR" } }).risks.map(r => r.id);
    expect(ids).not.toContain("price"); expect(ids).not.toContain("plan");
  });
  it("something that does not matter here can be hidden", () => expect(run(c, NO_DEAL, { rounds: "x" }).risks.some(r => r.id === "rounds")).toBe(false));
  it("a logo project is not asked about hosting or support", () => {
    const text = run(chat(["Ramesh", "I need a logo for my bakery."])).risks.map(r => r.text).join(" ");
    expect(text).not.toMatch(/hosting|support/i);
  });
  it("says where the project stands", () => {
    const { risks, card } = run(c), x = { signed: false, drifted: false, waiting: false, changing: false, risks, card, empty: false };
    // Only the freelancer's price is missing here. This used to say "Needs answers first", which sent people back to the client for nothing.
    expect(standing(x)).toBe("Your price is not set");
    expect(standing({ ...x, risks: [...x.risks, { id: "d:deadline", level: "high", text: "Delivery date: not discussed", why: "", act: "ask" }] })).toBe("Needs answers first");
    expect(standing({ ...x, risks: [] })).toBe("Ready to send");
    expect(standing({ ...x, signed: true })).toBe("Some points are still open");
    expect(standing({ ...x, signed: true, card: { ...card, price: "₹20,000", open: [] } })).toBe("Ready to start");
  });
});

describe("A yes to your price", () => {
  it("does not change the client's budget", () => {
    const r = chat(["Ramesh", "Need a website. Budget is ₹25,000."], ["Ali", "I can do it for ₹20,000."], ["Ramesh", "₹20,000 is okay, confirmed."]).reqs.filter(x => x.weightKey === "budget");
    expect(r).toHaveLength(1); expect(r[0]).toMatchObject({ status: "Confirmed" }); expect(r[0].text).toContain("25,000");
  });
  it("a new budget is still read", () => {
    const r = chat(["Ramesh", "Need a website. Budget is ₹25,000."], ["Ali", "I can do it for ₹30,000."], ["Ramesh", "Okay, my budget is now ₹30,000."]).reqs.filter(x => x.weightKey === "budget");
    expect(r[0].text).toContain("30,000");
  });
});
