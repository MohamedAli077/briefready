import { describe, expect, test } from "vitest";
import { analyze, fromOwnPay } from "../src/analyze";
import { arrivals, came, withArrivals, type Pay } from "../src/deal/book";
import { finances } from "../src/deal/finance";
import { propose, settle } from "../src/deal/orders";
import { sortRequest, workReply } from "../src/deal/work";
import { demoProjects } from "../src/workspace";

const SITE = "I need a website. ";
const base = analyze("I need a website with 5 pages, a blog and online booking. Budget ₹40,000. Delivery by 20 January 2027.").reqs;
const point = (t: string, k: string) => analyze(SITE + t).reqs.filter(r => r.weightKey === k && r.status !== "Missing").map(r => `${r.status}: ${r.text.replace(/\.$/, "")}`);
const pays = (t: string) => analyze(SITE + t).reqs.filter(r => r.status === "Confirmed" && (r.weightKey === "pay" || r.weightKey === "gateway" || /payment/i.test(r.text))).map(r => r.text);

describe("a number that still waits for a yes is a question", () => {
  test.each<[string, string, string]>([
    ["Budget is ₹75,000 pending approval.", "budget", "Budget: ₹75,000"], ["Budget is ₹75,000, awaiting approval from my partner.", "budget", "Budget: ₹75,000"], ["Budget ₹60,000, waiting for my boss to sign off.", "budget", "Budget: ₹60,000"], ["Our budget is ₹50,000 but it needs approval from the director.", "budget", "Budget: ₹50,000"],
    ["Pending approval, our budget is ₹80,000.", "budget", "Budget: ₹80,000"], ["Tentative budget is ₹45,000.", "budget", "Budget: ₹45,000"], ["Budget is ₹45,000. It still needs approval from my boss.", "budget", "Budget: ₹45,000"], ["Budget ₹50,000 hai, boss ka approval baaki hai.", "budget", "Budget: ₹50,000"], ["Budget 50,000, approval ravali.", "budget", "Budget: 50,000"],
    ["बजट ₹50,000 है, मंज़ूरी बाकी है।", "budget", "Budget: ₹50,000"], ["బడ్జెట్ ₹50,000, ఆమోదం రావాలి.", "budget", "Budget: ₹50,000"],
    ["Launch on 17 July pending written approval.", "deadline", "Delivery date: 17 July"], ["Launch on 17 July, to be confirmed.", "deadline", "Delivery date: 17 July"], ["Deliver by 12 August, awaiting management sign-off.", "deadline", "Delivery date: 12 August"], ["Launch on 17 July. That is not confirmed yet.", "deadline", "Delivery date: 17 July"],
    ["Launch on 24 May instead of 10 May, subject to approval.", "deadline", "Delivery date: 24 May"], ["Budget is ₹65,000 instead of ₹40,000, subject to approval.", "budget", "Budget: ₹65,000"],
    ["Budget is ₹45,000. That's the deposit only.", "budget", "Deposit only: ₹45,000"], ["Our budget is ₹45,000, that is only the deposit.", "budget", "Deposit only: ₹45,000"], ["Budget 45,000 hai. Ye sirf advance hai.", "budget", "Deposit only: 45,000"], ["Budget 45,000. Adi advance matrame.", "budget", "Deposit only: 45,000"], ["Budget is ₹45,000. This is only for the first phase.", "budget", "First part only: ₹45,000"],
  ])("%s", (t, k, want) => { expect(point(t, k)).toEqual(["Unclear: " + want]); expect(sortRequest(base, t, "website").filter(f => f.kind === "changed")).toEqual([]); expect(sortRequest(base, t, "website").map(f => f.label)).toContain(want); });
  test.each<[string, string, string]>([
    ["Budget is approved, ₹75,000.", "budget", "Budget: ₹75,000"], ["The ₹75,000 budget was approved by my boss.", "budget", "Budget: ₹75,000"], ["Budget is ₹75,000. The logo is pending approval.", "budget", "Budget: ₹75,000"], ["Budget is ₹75,000 and the logo needs approval.", "budget", "Budget: ₹75,000"], ["Budget is ₹40,000. Waiting for your quote.", "budget", "Budget: ₹40,000"], ["Budget is ₹50,000, launch on 17 July pending approval.", "budget", "Budget: ₹50,000"],
    ["Launch on 17 July. My boss approved it.", "deadline", "Delivery date: 17 July"], ["Deliver by 5 June, the designs need approval first.", "deadline", "Delivery date: 5 June"], ["Budget is ₹45,000. The deposit is ₹10,000.", "budget", "Budget: ₹45,000"], ["Budget is ₹45,000. That includes the deposit.", "budget", "Budget: ₹45,000"], ["Budget is ₹45,000. That's the deposit only. The total is ₹90,000.", "budget", "Budget: ₹90,000"],
  ])("still clear: %s", (t, k, want) => expect(point(t, k)).toEqual(["Confirmed: " + want]));
});

describe("money sent to the freelancer is no feature of the website", () => {
  test.each(["We already sent ₹8,000 via UPI.", "Please confirm receipt of my online payment.", "I paid ₹5,000 through Razorpay yesterday.", "Did you receive my payment?", "I will pay you by UPI.", "Send me your UPI ID.", "Here is the payment screenshot.", "Payment has been sent.", "Maine UPI se 8,000 bhej diya.", "UPI lo 8,000 pampinchanu.", "मैंने UPI से 8,000 भेज दिए।", "UPI ద్వారా 8,000 పంపించాను."])("%s", t => {
    expect(pays(t)).toEqual([]); const f = sortRequest(base, t, "website"); expect(f.map(x => x.kind)).toEqual(["unclear"]); expect(f[0].label).toMatch(/^About a payment: /); expect(workReply(f)).toMatch(/check my account/);
  });
  test.each(["Customers should pay by UPI.", "Add online payment with UPI.", "We need Razorpay on the website.", "Accept UPI payments on the site.", "Users should get a receipt of their online payment.", "Website needs online payments. I already sent ₹8,000 via UPI."])("still a feature: %s", t => expect(pays(t).length).toBeGreaterThan(0));
  test("the same for a point the AI makes", () => {
    const t = "Please confirm receipt of my online payment. Customers should pay online.", r = (evidence: string) => ({ ...base[0], category: "feature" as const, text: "Online payments", weightKey: "pay", evidence, start: t.indexOf(evidence), end: t.indexOf(evidence) + evidence.length });
    expect(fromOwnPay(r("my online payment"), t)).toBe(true); expect(fromOwnPay(r("Customers should pay online"), t)).toBe(false);
  });
});

describe("the money page after a lower price", () => {
  test("a reduction that made the extra payment smaller leaves nothing to come", () => {
    const p = demoProjects().find(x => x.name.startsWith("Arjun"))!; let b = p.book!;
    b = { ...b, deal: { ...b.deal, pays: b.deal.pays.map(x => (x.order || x.state !== "paid" ? x : { ...x })) } };
    // The other payments are paid first, so the credit has to come off the payment of the extra work.
    b = { ...b, deal: { ...b.deal, pays: b.deal.pays.map(x => (x.order ? x : { ...x, state: "paid" as const, on: x.on ?? "2026-12-01" })) } };
    const msg = "Please remove the workout plan.", o = { ...propose(b, sortRequest(p.reqs, msg, "app"), msg, { cost: -400000, free: false, days: 0, working: false, hours: 0 }, { from: "Ali", who: "Arjun", project: p.name }, {}, "less"), state: "sent" as const };
    b = settle({ ...b, orders: [...b.orders, o] }, o.id, { status: "yes", by: "Arjun", at: "today", ts: Date.now(), how: "message" }).book;
    b = { ...b, deal: { ...b.deal, pays: b.deal.pays.map(x => ({ ...x, state: "paid" as const, on: x.on ?? "2026-12-01" })) } };
    const q = finances([{ p: { ...p, book: b }, client: "Arjun", project: p.name }]).purses[0], x = q.extra.approved.find(e => e.minor === 1200000)!;
    expect([q.agreed, q.received, q.left]).toEqual([8300000, 8300000, 0]); expect([x.got, x.cut]).toEqual([800000, 400000]); expect(x.minor - x.cut! - x.off! - x.got!).toBe(0);
  });
});

describe("a payment that came in several times", () => {
  const p: Pay = { id: "a", title: "Final", minor: 2000000, state: "partial", got: 1200000, on: "2026-11-05", parts: [{ minor: 500000, on: "2026-10-05" }] };
  test("one arrival is corrected and the other keeps its amount and day", () => {
    const l = arrivals(p); expect(l).toEqual([{ minor: 500000, on: "2026-10-05" }, { minor: 700000, on: "2026-11-05" }]);
    const x = { ...p, ...withArrivals(l.map((a, i) => (i ? { ...a, minor: 100000 } : a)), p.minor) }; expect(x.got).toBe(600000); expect(came(x, x.minor, "2026-12-26").list).toEqual([{ minor: 500000, on: "2026-10-05" }, { minor: 100000, on: "2026-11-05" }]);
  });
  test("removing one leaves the other", () => { const x = { ...p, ...withArrivals([arrivals(p)[0]], p.minor) }; expect([x.got, x.on, x.parts, x.state]).toEqual([500000, "2026-10-05", undefined, "partial"]); });
  test("all of it makes the payment paid", () => expect(withArrivals([{ minor: 500000 }, { minor: 1500000 }], p.minor).state).toBe("paid"));
  test("an older save with a smaller total keeps the first month", () => expect(came({ ...p, got: 600000 }, p.minor, "2026-12-26").list).toEqual([{ minor: 500000, on: "2026-10-05" }, { minor: 100000, on: "2026-11-05" }]));
});
