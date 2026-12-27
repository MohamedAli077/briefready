import { describe, expect, it } from "vitest";
import { analyze } from "../src/analyze";
import { agreementOf, linesOf } from "../src/approval/agreement";
import { buildBrief, checklistFrom, signoffText } from "../src/brief";
import type { Deal } from "../src/deal/book";
import { mergeAi } from "../src/merge";
import type { Requirement } from "../src/types";

// Found on 27 December 2026 by an outside review on the live app: the AI returned the budget a second time as a point of its own.
// The client then read it on the approval page, in the message and on the list of finished work.
const TEXT = "Hi, I am Tara Demo. I need a website for my pottery studio with a gallery and a contact form. No blog please. Budget ₹28,000. Deliver by 18 March 2027. I will provide photos, text, domain and hosting. Use blue and white.";
const at = (q: string) => ({ evidence: q, start: TEXT.indexOf(q), end: TEXT.indexOf(q) + q.length });
const again = (text: string, category: Requirement["category"], q = "Budget ₹28,000"): Requirement => ({ id: "A9", category, text, status: "Confirmed", why: "", source: "original_request", ai: true, ...at(q) });
const DEAL = { price: { minor: 2600000, cur: "₹" }, pays: [], costs: [], added: [] } as unknown as Deal;
const rules = analyze(TEXT, TEXT.length).reqs;
const NAMES: [string, Requirement["category"]][] = [["Budget: ₹28,000", "decision"], ["Budget: ₹28,000", "constraint"], ["Budget is ₹28,000", "deliverable"], ["The client's budget is ₹28,000", "decision"], ["Total budget of 28,000 rupees", "feature"], ["Price: ₹28,000", "decision"], ["Maximum spend 28000", "constraint"], ["Website within a budget of ₹28,000", "decision"], ["Client has a ₹28k budget", "decision"]];

describe("the client's budget stays with the freelancer", () => {
  it("the rules read the message", () => { expect(rules.find(r => r.weightKey === "budget")?.text).toContain("28,000"); });
  for (const [text, category] of NAMES) it(`${category}: ${text}`, () => {
    const reqs = [...rules, again(text, category)], a = agreementOf(reqs, "Ali", "Tara", "Site", DEAL);
    const page = linesOf({ ...a, budget: "" }).join("\n");
    expect(page).not.toMatch(/28[,.]?000|28k|budget/i);
    expect(signoffText(a)).not.toMatch(/28[,.]?000|28k|budget/i);
    expect(checklistFrom(reqs).map(x => x.text).join("\n")).not.toMatch(/28|budget/i);
    expect(buildBrief(reqs, "website", undefined, { deal: DEAL }).match(/28[,.]?000|28k/g)).toHaveLength(1);
    expect(a.budget).toContain("28,000");
    expect(a.confirmed).toContain("Gallery");
    expect(page).toContain("26,000");
  });
  it("the AI's second budget is dropped when both are joined", () => {
    const keys = new Set(["budget", "deadline", "pages", "content", "gateway", "design"]), out = mergeAi(rules, [again("Budget: ₹28,000", "decision")], keys);
    expect(out.filter(r => /budget/i.test(r.text))).toHaveLength(1);
  });
  it("an open budget is not shown once there is a price", () => {
    const t = "Need a site. Budget ₹27,000 to ₹32,000 depending on features.", reqs = analyze(t, t.length).reqs;
    expect(linesOf({ ...agreementOf(reqs, "", "", "", DEAL), budget: "" }).join()).not.toMatch(/27,000|32,000/);
    expect(agreementOf(reqs, "", "", "").open.map(o => o.text).join()).toMatch(/27,000/);
  });
  it("the delivery day is one line, not also a thing to deliver", () => {
    const reqs = [...rules, again("Delivery date: 18 March 2027", "decision", "Deliver by 18 March 2027")], a = agreementOf(reqs, "", "", "", DEAL);
    expect(a.date).toBe("18 March 2027"); expect(a.confirmed.join()).not.toContain("March"); expect(checklistFrom(reqs).map(x => x.text).join()).not.toContain("March");
  });
  it("work with the word budget in it stays work", () => {
    for (const text of ["Budget calculator", "Budget tracker app", "Low-budget design style"]) expect(agreementOf([...rules, again(text, "feature")], "", "", "", DEAL).confirmed).toContain(text);
  });
});
