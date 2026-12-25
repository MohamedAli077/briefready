import { describe, expect, it } from "vitest";
import { analyze, pointQuestions, questionsFor } from "../src/analyze";
import { agreementOf } from "../src/approval/agreement";
import { clientText, parseChat } from "../src/chat";
import { mergeAi } from "../src/merge";
import { mask, named, purger, secrets } from "../src/privacy";
import type { Requirement } from "../src/types";
import { contextOf, orderOf, relative, sentOn } from "../src/when";

/** "me: ..." and "c: ..." lines, one minute apart, written on 15 January 2027 (a Friday) unless a day is given. */
const chat = (...lines: string[]) => {
  const raw = lines.map((l, i) => { const m = l.match(/^(?:(\d+) )?(\w+): ([^]*)$/)!; return `${m[1] ?? 15}/01/2027, 10:${String(i).padStart(2, "0")} am - ${m[2] === "me" ? "Ali" : m[2] === "c" ? "Ramesh" : m[2]}: ${m[3]}`; }).join("\n");
  const msgs = parseChat(raw), ct = clientText(msgs, { me: "Ali" });
  return { ...ct, ...analyze(ct.text, ct.text.length, undefined, contextOf(msgs, ct.spans, ct.doubts)) };
};
const START = "c: I need a website for my clothing shop.";
const texts = (rs: Requirement[], s?: string) => rs.filter(r => !s || r.status === s).map(r => r.text);

describe("a short yes", () => {
  it("answers one plain question", () => {
    for (const yes of ["Haan", "Yes", "haan ji", "Avunu", "👍", "✅", "ok sir", "theek hai", "అవును"]) {
      const a = chat(START, "me: Should I add Razorpay?", "c: " + yes);
      expect(texts(a.reqs, "Confirmed"), yes).toContain("Payment gateway: Razorpay"); expect(a.doubts, yes).toHaveLength(0);
    }
  });
  it("never picks from a choice", () => {
    const a = chat(START, "me: Razorpay or Cash on Delivery?", "c: Haan.");
    expect(texts(a.reqs, "Confirmed").join()).not.toMatch(/Razorpay|Cash/);
    expect(pointQuestions(a.reqs, "ecommerce").map(q => q.text)).toContain("You replied “Haan.” to “Razorpay or Cash on Delivery?”. What exactly did you mean?");
  });
  it("does not answer two questions at once", () => {
    const a = chat(START, "me: Should I add login?", "me: Have you sent the logo?", "c: Yes");
    expect(texts(a.reqs, "Confirmed")).not.toContain("User accounts"); expect(a.doubts[0].why).toContain("2 questions");
  });
  it("a thumbs up is not a yes to money, a plain yes is", () => {
    const a = chat(START, "me: The dashboard will cost ₹5,000 extra. Okay?", "c: 👍");
    expect(a.doubts[0].why).toContain("money"); expect(texts(a.reqs, "Confirmed").join()).not.toContain("5,000");
    expect(chat(START, "me: The dashboard will cost ₹5,000 extra. Okay?", "c: Yes confirmed").doubts).toHaveLength(0);
  });
  it("does not answer what, when or how many", () => {
    for (const q of ["How many pages do you want?", "Kab tak chahiye?", "Which colour do you like?"]) expect(chat(START, "me: " + q, "c: ok").doubts, q).toHaveLength(1);
  });
  it("is not certain when taken back or days late, and closes when answered clearly", () => {
    expect(chat(START, "me: Should I add login?", "c: yes", "c: wait, no").doubts).toHaveLength(1);
    expect(chat(START, "15 me: Should I add login?", "17 Priya: hello all", "19 c: yes").doubts).toHaveLength(1);
    const a = chat(START, "me: Razorpay or Cash on Delivery?", "c: haan", "c: Use Razorpay please");
    expect(texts(a.reqs).some(t => t.startsWith("Short answer"))).toBe(false); expect(texts(a.reqs, "Confirmed")).toContain("Payment gateway: Razorpay");
  });
  it("without a question it stays a plain message", () => { const a = chat(START, "me: I will send the design today.", "c: ok"); expect(a.doubts).toHaveLength(0); });
  it("the AI cannot settle it either", () => {
    const a = chat(START, "me: Razorpay or Cash on Delivery?", "c: Haan."), at = a.text.indexOf("Haan.");
    const ai: Requirement = { id: "A1", category: "decision", text: "Payment gateway: Razorpay", status: "Confirmed", evidence: "Haan.", start: at, end: at + 5, why: "", source: "original_request", weightKey: "gateway" };
    expect(texts(mergeAi(a.reqs, [ai], new Set(["gateway"])), "Confirmed")).not.toContain("Payment gateway: Razorpay");
  });
});

describe("now, later, only if, or not", () => {
  const S = "I need a website for my shop. ";
  const of = (t: string) => analyze(S + t).reqs;
  it("later wishes never enter the work, the price or the gateway question", () => {
    for (const t of ["Maybe add payments later.", "Baad mein payment add karenge.", "Payments tarvata add cheddam.", "Online payments not now, maybe after the first three months.", "पेमेंट बाद में।"]) {
      const r = of(t), a = agreementOf(r, "Ali", "Ramesh", "Shop");
      expect(a.confirmed, t).not.toContain("Online payments"); expect(a.later, t).toContain("Online payments"); expect(questionsFor(r, "ecommerce").some(q => q.id === "Q-gateway"), t).toBe(false);
    }
  });
  it("a condition becomes a question", () => {
    const r = of("Add payments only if the budget allows.");
    expect(texts(r, "Unclear")).toContain("Only if: Online payments"); expect(pointQuestions(r, "website").map(q => q.text)).toContain("You wrote “Add payments only if the budget allows”. Should I plan for this: Online payments?");
  });
  it("things the client does not want stay out", () => {
    for (const [t, what] of [["Do not add payments in version one.", "payments"], ["Abhi payment gateway nahi chahiye.", "payment"], ["Login vaddu.", "accounts"], ["We discussed login earlier, but we don't need it anymore.", "accounts"]]) {
      const r = of(t); expect(texts(r, "Confirmed").some(x => x === "Online payments" || x === "User accounts"), t).toBe(false);
      expect(r.some(x => /^(?:Excluded|Later)/.test(x.text)), t + what).toBe(true);
    }
  });
  it("other things for later are kept by name", () => {
    expect(agreementOf(of("Eventually we will need an Android application."), "", "", "").later).toEqual(["Android app"]);
    expect(agreementOf(of("If the website succeeds, we will add subscriptions."), "", "", "").later).toEqual(["Subscriptions"]);
  });
  it("the last word counts, and plain wishes still count", () => {
    expect(texts(of("No login needed. Sorry, please add login also."), "Confirmed")).toContain("User accounts");
    expect(texts(of("Add online payments and a blog."), "Confirmed")).toEqual(expect.arrayContaining(["Online payments", "Blog"]));
  });
  it("the AI cannot bring a later wish back into the work", () => {
    const t = S + "Maybe add payments later.", i = t.indexOf("add payments");
    const ai: Requirement = { id: "A1", category: "feature", text: "Online payments", status: "Confirmed", evidence: "add payments", start: i, end: i + 12, why: "", source: "original_request" };
    expect(texts(mergeAi(analyze(t).reqs, [ai], new Set()), "Confirmed")).not.toContain("Online payments");
  });
});

describe("dates in everyday words", () => {
  const day = (t: string, from = "2027-01-15") => relative(t, from);
  it("counts from the day of the message", () => {
    expect(day("Deliver it in 2 weeks")?.iso).toBe("2027-01-29"); expect(day("I need it by tomorrow")?.iso).toBe("2027-01-16"); expect(day("Need it within 5 working days")?.iso).toBe("2027-01-22");
    expect(day("Finish by Monday")?.iso).toBe("2027-01-18"); expect(day("Ready by end of the month")?.iso).toBe("2027-01-31"); expect(day("in one month I need this", "2027-01-31")?.iso).toBe("2027-02-28"); expect(day("Kal tak chahiye")?.iso).toBe("2027-01-16");
  });
  it("is a suggestion, never a settled date", () => {
    const a = chat(START, "c: Please deliver it in 2 weeks."), d = a.reqs.find(r => r.weightKey === "deadline")!;
    expect(d.status).toBe("Unclear"); expect(d.text).toContain("29 January 2027"); expect(d.evidence).toContain("in 2 weeks");
    expect(questionsFor(a.reqs, a.projectType).find(q => q.id === "Q-deadline")!.text).toBe("You mentioned “in 2 weeks”, which could be 29 January 2027. What exact date do you need it by?");
    expect(agreementOf(a.reqs, "", "", "").date).toBe("");
  });
  it("without a sent date nothing is guessed", () => { const d = analyze("I need a website. Deliver it in 2 weeks.").reqs.find(r => r.weightKey === "deadline")!; expect(d.status).toBe("Unclear"); expect(d.text).not.toContain("likely"); });
  it("numeric dates: clear ones are read, two-way ones are asked", () => {
    expect(texts(analyze("I need a website. Deliver by 25/01/2027.").reqs, "Confirmed")).toContain("Delivery date: 25 January 2027");
    const r = analyze("I need a website. Deliver by 05/02/2027.").reqs; expect(r.find(x => x.weightKey === "deadline")!.status).toBe("Unclear"); expect(questionsFor(r, "website").find(q => q.id === "Q-deadline")!.text).toBe("You mentioned “05/02/2027”. Is that 5 February or 2 May 2027?");
  });
  it("festivals and conditions stay open", () => { const f = day("Need it before Diwali")!; expect(f.kind).toBe("feast"); expect(f.iso).toBeUndefined(); expect(day("Deliver 10 days after I pay the advance")?.iso).toBeUndefined(); });
  it("other plans are not a delivery date", () => { expect(day("I will send the advance tomorrow")).toBeUndefined(); expect(day("Advance kal bhej dunga")).toBeUndefined(); });
  it("reads the order of day and month from the chat", () => { expect(orderOf(["25/01/2027"])).toBe("dmy"); expect(orderOf(["01/25/27"])).toBe("mdy"); expect(orderOf(["01/02/27"])).toBeUndefined(); expect(sentOn("01/25/27", "mdy")).toBe("2027-01-25"); });
});

describe("private details", () => {
  it("finds what opens an account or moves money", () => {
    const t = "Password: Shop@123, OTP is 482913, card 4111 1111 1111 1111 cvv 123, a/c no 123456789012 HDFC0001234, key rzp_test_abcdefgh1234";
    expect(new Set(secrets(t).filter(s => s.hard).map(s => s.kind))).toEqual(new Set(["password", "one-time code", "card number", "card code", "bank account", "access key"]));
    expect(mask(t)).not.toMatch(/Shop@123|482913|4111|123456789012|rzp_test/);
  });
  it("leaves prices, dates and ordinary words alone", () => {
    for (const t of ["Budget is ₹1,50,000 and deliver by 25/01/2027", "Order ids look like 1234567890123", "Users can reset their password by email", "Add OTP login", "Accounts for 5000 customers"]) expect(mask(t), t).toBe(t);
  });
  it("hides a detail everywhere the project keeps it, also where the word before it is missing", () => {
    const full = "Need a shop site. Password: Shop@123. OTP is 482913, a/c no 123456789012. Budget ₹20,000 by 25/01/2027.", at = full.indexOf("Shop@123");
    const kept = { raw: full, reqs: [{ id: "o1766650000000", text: "Login Shop@123", evidence: "Shop@123", start: at, end: at + 8 }], signed: { agreement: { lines: ["Use shop@123 to sign in"], price: "₹20,000" } },
      ask: { token: "0123456789abcdef0123456789abcdef", key: "k", given: [{ id: "q1", text: "it is still Shop@123" }], reply: "code 482913" }, book: { waits: [{ quote: "123456789012" }], orders: [{ msg: "new password is Zebra-77x" }], log: [{ text: "Zebra-77x arrived" }], sorted: { "use Shop@123": "bug" } }, edits: { q2: "Is Shop@123 right?" }, msg: null };
    const p = purger(full, kept), out = p(kept), text = JSON.stringify(out);
    expect(text).not.toMatch(/shop@123|482913|123456789012|Zebra-77x/i);
    expect(out.raw).toHaveLength(full.length); expect(out.reqs[0].evidence).toHaveLength(8);
    expect(out.reqs[0].evidence).toBe(out.raw.slice(at, at + 8)); // the quote still fits the message
    expect(text).toContain("₹20,000"); expect(text).toContain("25/01/2027"); expect(out.msg).toBeNull();
    expect(out.ask.token).toBe(kept.ask.token); expect(out.reqs[0].id).toBe(kept.reqs[0].id);
    expect(p(out)).toEqual(out);
  });
  it("does not hide ordinary words or prices because they were once a code", () => {
    expect(purger("password is website", [])({ a: "A website with 5 pages" })).toEqual({ a: "A website with 5 pages" });
    expect(purger("otp 5000", [])({ a: "Budget 5000" })).toEqual({ a: "Budget 5000" });
  });
  it("stays quick on awkward text", () => {
    for (const t of ["ac" + " ".repeat(20000) + "x", "a".repeat(20000), "a.".repeat(10000), "flat" + " ".repeat(20000), "1-".repeat(10000)]) { const at = performance.now(); secrets(t); expect(performance.now() - at, t.slice(0, 6)).toBeLessThan(1500); }
  });
  it("names what it found", () => { expect(named(secrets("Call 9876543210 or 9123456780, mail a@b.com"))).toBe("2 phone numbers and an email"); });
});
