import { describe, expect, it, beforeEach } from "vitest";
import { analyze, readiness, questionsFor } from "../src/analyze";
import { parseChat, clientText, insertTranscripts, audioFiles, guessMe } from "../src/chat";
import { scopeHistory } from "../src/history";
import { checkChange } from "../src/change";
import { checkEvidence } from "../src/evidence";
import { corrections, applyCorrections, mergeAi, carryOver, diffReqs, signature } from "../src/merge";
import { fullText, SEP } from "../src/details";
import { moments, stairs } from "../src/visuals/model";
import { agreementOf } from "../src/approval/agreement";
import { clientToken } from "../src/approval/links";
import { appHash, parseRoute, projectHash } from "../src/route";
import { changeReply } from "../src/change";
import { REPLY, SAMPLES } from "../src/data";
import { reconcile, isDemo, contentOf, type Project, listProjects, saveProject, deleteProject, exportProjects, importProjects, newId } from "../src/store";

const CHAT = [
  "12/01/2027, 10:02 am - Ramesh: I need an online store website, customers pay online. Budget is ₹30,000.",
  "12/01/2027, 10:03 am - Ali: Razorpay okay?",
  "12/01/2027, 10:04 am - Ramesh: haan",
  "15/01/2027, 9:12 am - Ramesh: Sorry, budget is now ₹40,000",
].join("\n");

describe("analysis", () => {
  it("is deterministic", () => {
    const t = "I need a modern website with five pages. Budget is ₹20,000. Deliver by 10 March 2027.";
    const a = analyze(t), b = analyze(t);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    expect(readiness(a.reqs, a.projectType).value).toBe(readiness(b.reqs, b.projectType).value);
  });
  it("every quote exists at its recorded position", () => {
    const t = "Bhai website chahiye, lagbhag 5 pages. Login nahi chahiye. Budget 25k hai. Photos main dunga.";
    for (const r of analyze(t).reqs) if (r.evidence) expect(t.slice(r.start, r.end)).toBe(r.evidence);
  });
  it("never confirms a negated feature", () => {
    const a = analyze("Online store, customers pay online. Login nahi chahiye.");
    expect(a.reqs.some(r => r.status === "Confirmed" && r.text === "User accounts")).toBe(false);
  });
  it("gives each question an impact", () => {
    const a = analyze("I need a website.");
    const qs = questionsFor(a.reqs, a.projectType);
    expect(qs.length).toBeGreaterThan(3);
    expect(qs.every(q => q.impact)).toBe(true);
    expect(qs.map(q => q.priority)).toEqual([...qs.map(q => q.priority)].sort((x, y) => x - y));
  });
  it("evidence check fails an invented quote", () => {
    const r = { id: "R1", category: "constraint" as const, text: "Budget: ₹90,000", status: "Confirmed" as const, evidence: "budget is ₹90,000", start: 0, end: 17, why: "", source: "original_request" as const };
    expect(checkEvidence(r, "Budget is ₹30,000.").support).toBe("fail");
  });
});

describe("chat", () => {
  it("parses, guesses the freelancer and pairs a yes with the question", () => {
    const m = parseChat(CHAT);
    expect(m).toHaveLength(4);
    expect(guessMe(m)).toBe("Ali");
    const ct = clientText(m, { me: "Ali" });
    expect(ct.text).toContain("Razorpay okay? → haan");
    expect(ct.spans.find(s => s.msg.confirms)?.msg.confirms).toBe("Razorpay okay?");
  });
  it("latest message wins and history records the change", () => {
    const ct = clientText(parseChat(CHAT), { me: "Ali" });
    const a = analyze(ct.text);
    expect(a.reqs.find(r => r.weightKey === "budget" && r.status === "Confirmed")?.text).toBe("Budget: ₹40,000");
    const h = scopeHistory(ct.spans.map(s => ({ label: s.msg.date, text: s.msg.text })), a.projectType);
    expect(h.at(-1)?.events.some(e => e.kind === "changed" && e.before === "Budget: ₹30,000")).toBe(true);
  });
  it("finds voice notes and inserts transcripts", () => {
    const raw = "12/01/2027, 10:05 am - Ramesh: PTT-20270112-WA0003.opus (file attached)";
    expect(audioFiles(raw)).toEqual(["PTT-20270112-WA0003.opus"]);
    expect(parseChat(insertTranscripts(raw, { "PTT-20270112-WA0003.opus": "budget 25k" }))[0].text).toBe("(voice note) budget 25k");
  });
});

describe("change check", () => {
  it("flags a changed budget and new work against the signed scope", () => {
    const signed = analyze("Online store, customers pay online. Budget is ₹30,000.").reqs;
    const cs = checkChange(signed, "Budget is now ₹40,000. Also add a wishlist.", "ecommerce");
    expect(cs.some(c => c.kind === "changed" && c.label.includes("40,000"))).toBe(true);
    expect(cs.some(c => c.kind === "new")).toBe(true);
  });
});

describe("saved projects", () => {
  beforeEach(() => { const m = new Map<string, string>(); (globalThis as unknown as { localStorage: Storage }).localStorage = { getItem: k => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: k => void m.delete(k), clear: () => m.clear(), key: () => null, length: 0 }; });
  it("saves, lists, exports, imports and deletes", () => {
    const id = newId();
    expect(saveProject({ id, name: "Test", updated: 0, score: 40, raw: "hi there client", me: "", exclude: [], from: "", replies: [], weights: {} })).toBe(true);
    expect(listProjects()[0].name).toBe("Test");
    const dump = exportProjects();
    deleteProject(id);
    expect(listProjects()).toHaveLength(0);
    expect(importProjects(dump)?.restored).toHaveLength(1);
    expect(importProjects(dump)).toMatchObject({ restored: [], kept: 1 });
    expect(importProjects("not json")).toBeNull();
    expect(listProjects()[0].id).toBe(id);
  });
});

describe("budget and page corrections", () => {
  it("counts pages named before the word 'pages'", () => {
    const a = analyze("We need Home, Menu, Gallery, Booking and Contact pages for the restaurant website.", 90);
    expect(a.reqs.find(r => r.weightKey === "pages")).toMatchObject({ text: "5 named pages", status: "Confirmed" });
  });
  it("reads logo usage rights and full revision wording", () => {
    const a = analyze("I need a logo. Show 3 concepts with 2 revision rounds. I will own all rights.", 80, "logo");
    expect(a.reqs.some(r => r.text === "Revisions: 2 revision rounds")).toBe(true);
    expect(a.reqs.find(r => r.weightKey === "usage")?.status).toBe("Confirmed");
  });
});

describe("client reply settles open points", () => {
  const original = "I need an online store website, customers pay online. Budget is ₹30,000. I can pay ₹40,000.";
  const withReply = (reply: string) => analyze(original + "\n\n" + reply, original.length + 1, "ecommerce").reqs;
  it("flags two budgets, then resolves them from the reply", () => {
    expect(analyze(original, original.length, "ecommerce").reqs.some(r => r.text === "Conflicting budget amounts")).toBe(true);
    const reqs = withReply("Budget is ₹40,000.");
    expect(reqs.some(r => r.text === "Conflicting budget amounts")).toBe(false);
    expect(reqs.find(r => r.weightKey === "budget")).toMatchObject({ text: "Budget: ₹40,000", status: "Confirmed" });
  });
  it("still flags two amounts inside the same reply", () => {
    expect(withReply("Budget is ₹40,000 or ₹50,000.").some(r => r.text === "Conflicting budget amounts")).toBe(true);
  });
  it("reads a page list and a fulfilment answer", () => {
    const reqs = withReply("Pages: home, shop, about, contact. Delivery only.");
    expect(reqs.find(r => r.weightKey === "pages")).toMatchObject({ text: "4 named pages", status: "Confirmed" });
    expect(reqs.find(r => r.weightKey === "fulfilment")?.status).toBe("Confirmed");
  });
});

describe("several requests in one message", () => {
  const chat = SAMPLES.find(x => x.label === "WhatsApp chat")!.text;
  const text = clientText(parseChat(chat), { me: "Ali" }).text;
  const signed = analyze(text + SEP + REPLY, text.length + 1, "ecommerce").reqs;
  const kinds = (reqs: typeof signed, msg: string) => checkChange(reqs, msg, "ecommerce").map(c => c.kind + ":" + c.label.replace("Extra request: ", "").toLowerCase());
  const SAMPLE_MSG = "Thanks! Can you also add a blog section and a wishlist? My budget is now ₹45,000 and I need it by 10 Jan 2027.";
  it("separates same, new and changed", () => {
    expect(kinds(signed, SAMPLE_MSG)).toEqual(["within:blog", "new:wishlist", "changed:budget: ₹45,000", "changed:delivery date: 10 jan 2027"]);
    const r = changeReply(checkChange(signed, SAMPLE_MSG, "ecommerce"));
    expect(r).toContain("• Wishlist"); expect(r).toContain("Already included"); expect(r).toContain("45,000");
  });
  it("finds the wishlist again only until it is in the scope", () => {
    const noBlog = signed.filter(r => r.text !== "Blog");
    expect(kinds(noBlog, SAMPLE_MSG).filter(k => k.startsWith("new"))).toEqual(["new:blog", "new:wishlist"]);
    const agreed = [...signed, { ...signed[0], id: "X1", category: "feature" as const, weightKey: undefined, text: "Wishlist" }];
    expect(kinds(agreed, "Please add a wishlist and gift cards.")).toEqual(["within:wishlist", "new:gift cards"]);
  });
  it("handles lists, commas, negation and fixed pairs", () => {
    expect(kinds(signed, "Please add:\n- a wishlist\n- gift cards")).toEqual(["new:wishlist", "new:gift cards"]);
    expect(kinds(signed, "Please add a wishlist, gift cards and a size guide.")).toHaveLength(3);
    expect(kinds(signed, "Also add a terms and conditions page.")).toEqual(["new:terms and conditions page"]);
    expect(kinds(signed, "Please don't add a chat widget.")).toEqual([]);
    expect(kinds(signed, "Add a login for customers and admins.").length).toBe(1);
    expect(kinds(signed, "Also, my budget is ₹40,000.")).toEqual(["within:budget: ₹40,000"]);
  });
});

describe("page names", () => {
  it("keeps every name the client listed", () => {
    const base = "I need an online store website.";
    const pages = analyze(base + SEP + REPLY, base.length + 1, "ecommerce").reqs.find(r => r.weightKey === "pages")!;
    expect(fullText(pages)).toBe("5 named pages: Home, Products, About, Contact, Cart");
    expect(checkEvidence(pages, base + SEP + REPLY).support).toBe("ok");
  });
  it("sees a different page list of the same length as a change", () => {
    const s = analyze("Website with pages: Home, Shop, Contact.").reqs;
    expect(checkChange(s, "Pages: Home, Shop, Blog.", "website").find(c => c.kind === "changed")).toBeTruthy();
  });
});

describe("dates", () => {
  it("treats the same day written differently as the same", () => {
    const s = analyze("Website please. Need it by 20 Jan 2027.").reqs, r = analyze("Website please. Need it by January 20, 2027.").reqs;
    expect(diffReqs(s, r)).toEqual([]);
    expect(checkChange(s, "I need it by January 20, 2027.", "website").map(c => c.kind)).toEqual(["within"]);
    expect(checkChange(s, "I need it by January 21, 2027.", "website").map(c => c.kind)).toEqual(["changed"]);
  });
});

describe("late AI results", () => {
  const text = "I need an online store with exactly five pages: Home, Products, About, Contact and Cart. Customers pay online. Budget is ₹30,000.";
  const rules = analyze(text, text.length, "ecommerce").reqs;
  const keys = new Set(["budget", "deadline", "pages", "content", "gateway", "design"]);
  const ai = [
    { id: "R01", category: "deliverable" as const, text: "5 pages", status: "Unclear" as const, evidence: "exactly five pages", start: text.indexOf("exactly"), end: text.indexOf("exactly") + 18, why: "", source: "original_request" as const, weightKey: "pages" },
    { id: "R02", category: "feature" as const, text: "Customers pay online", status: "Confirmed" as const, evidence: "Customers pay online", start: text.indexOf("Customers"), end: text.indexOf("Customers") + 20, why: "", source: "original_request" as const },
  ];
  it("cannot downgrade a confirmed decision or lose one", () => {
    const m = mergeAi(rules, ai, keys);
    expect(m.filter(r => r.weightKey === "pages").map(r => r.status)).toEqual(["Confirmed"]);
    expect(m.some(r => r.text === "Customers pay online" && r.ai)).toBe(true);
    expect(m.some(r => r.weightKey === "deadline" && r.status === "Missing")).toBe(true);
    expect(readiness(m, "ecommerce").value).toBeGreaterThanOrEqual(readiness(rules, "ecommerce").value);
    expect(new Set(m.map(r => r.id)).size).toBe(m.length);
  });
  it("does not list a point twice, take a blog for a page count, or call agreed work extra", () => {
    const t = "Need an online store website. Customers should pay online. Please add a blog section.";
    const at = (q: string) => ({ evidence: q, start: t.indexOf(q), end: t.indexOf(q) + q.length, status: "Confirmed" as const, category: "feature" as const, why: "", source: "original_request" as const });
    const m = mergeAi(analyze(t, t.length, "ecommerce").reqs, [
      { id: "1", text: "Enable online payments", ...at("pay online") },
      { id: "2", text: "Add a blog section", weightKey: "pages", ...at("add a blog section") },
    ], new Set(["pages", "pay"]));
    expect(m.filter(r => /payments/i.test(r.text) && r.status === "Confirmed").map(r => r.text)).toEqual(["Online payments"]);
    expect(m.filter(r => r.weightKey === "pages").map(r => r.status)).toEqual(["Missing"]);
    const pages = (q: string) => mergeAi([], [{ id: "1", text: "Pages", weightKey: "pages", evidence: q, start: 0, end: q.length, status: "Confirmed", category: "feature", why: "", source: "original_request" }], new Set(["pages"]))[0].weightKey;
    expect(["budget is now 40000 and also add a blog section", "a contact page"].map(pages)).toEqual([undefined, undefined]);
    expect(["five pages", "5 web pages", "5", "Home, Shop and Cart pages"].map(pages)).toEqual(["pages", "pages", "pages", "pages"]);
    expect(checkChange(m, "Can you also add a blog?", "ecommerce").map(c => c.kind)).toEqual(["within"]);
    expect(checkChange(m, "Can you also add a wishlist?", "ecommerce").map(c => c.kind)).toEqual(["new"]);
  });
  it("keeps the user's own decisions, unless the client answers later", () => {
    const d = rules.find(r => r.weightKey === "deadline")!;
    const edited = rules.map(r => (r === d ? { ...r, text: "Delivery date: 1 March 2027", status: "Confirmed" as const, manual: signature(d) } : r));
    expect(carryOver(edited, mergeAi(rules, ai, keys)).find(r => r.weightKey === "deadline")?.text).toBe("Delivery date: 1 March 2027");
    const later = analyze(text + SEP + "Need it by 5 April 2027.", text.length + 1, "ecommerce").reqs;
    expect(carryOver(edited, later).filter(r => r.weightKey === "deadline").map(r => r.text)).toEqual(["Delivery date: 5 April 2027"]);
    expect(carryOver([], rules, [signature(d)]).some(r => r.weightKey === "deadline")).toBe(false);
  });
});

describe("budget status, history and summary agree", () => {
  const conflict = "Online store website. Budget is ₹30,000. The budget for this is ₹40,000.";
  it("never confirms a value while it is in conflict", () => {
    expect(analyze(conflict).reqs.filter(r => r.weightKey === "budget").map(r => r.status)).toEqual(["Unclear"]);
  });
  it("takes an explicit correction as the answer and says what it was", () => {
    const b = analyze("Online store website. Budget is ₹30,000. Sorry, budget is now ₹40,000.").reqs.filter(r => r.weightKey === "budget");
    expect(b).toHaveLength(1); expect(b[0]).toMatchObject({ text: "Budget: ₹40,000", status: "Confirmed" }); expect(b[0].why).toContain("₹30,000");
  });
  it("reports an open conflict once, in the right direction", () => {
    const before = analyze(conflict).reqs;
    expect(diffReqs(before, analyze(conflict + SEP + "Use Razorpay.", conflict.length + 1).reqs).some(c => /budget/i.test(c.label))).toBe(false);
    expect(diffReqs(before, analyze(conflict + SEP + "Budget is ₹40,000.", conflict.length + 1).reqs)).toContainEqual({ label: "Budget: ₹40,000", from: "Unclear", to: "Confirmed" });
  });
  it("uses the latest of several replies", () => {
    const t = conflict + SEP + "Budget is ₹35,000." + SEP + "Budget is ₹32,000.";
    expect(analyze(t, conflict.length + 1).reqs.filter(r => r.weightKey === "budget").map(r => r.text)).toEqual(["Budget: ₹32,000"]);
  });
});

describe("account sync", () => {
  const P = (id: string, updated: number, name = id): Project => ({ id, name, updated, score: 0, raw: "hello there", me: "", exclude: [], from: "", replies: [], weights: {} });
  it("keeps unsynced local edits, adopts newer account copies and never drops a project", () => {
    const { list, push } = reconcile([P("a", 100, "cloud"), P("b", 9000, "cloud"), P("c", 500, "cloud")], [P("a", 105, "local"), P("b", 100, "local"), P("d", 50), P("c", 501, "local")], ["c"]);
    expect(Object.fromEntries(list.map(p => [p.id, p.name]))).toEqual({ a: "cloud", b: "cloud", c: "local", d: "d" });
    expect(push.map(p => p.id).sort()).toEqual(["c", "d"]);
  });
  it("does not treat a view as a change, and recognises demos", () => {
    expect(contentOf(P("a", 1))).toBe(contentOf({ ...P("a", 999), score: 60 }));
    expect(isDemo(SAMPLES.find(x => x.label === "WhatsApp chat")!.text.replace(/12\/2026/g, "01/2027"))).toBe(true);
    expect(isDemo("Build a website for my bakery")).toBe(false);
  });
});

describe("projects saved by an older version", () => {
  const text = "I need a simple logo for my bakery. Something clean and friendly. Delivery by 5 January 2027.";
  const at = (q: string) => ({ evidence: q, start: text.indexOf(q), end: text.indexOf(q) + q.length });
  const saved = [
    { id: "R01", category: "objective" as const, text: "Design a simple logo for a bakery", status: "Unclear" as const, why: "The client clearly specifies the core goal.", source: "original_request" as const, ...at("I need a simple logo for my bakery") },
    { id: "R02", category: "design" as const, text: "Clean and friendly style", status: "Unclear" as const, why: "", source: "original_request" as const, ...at("Something clean and friendly") },
    { id: "R03", category: "constraint" as const, text: "Budget", status: "Missing" as const, why: "", source: "original_request" as const, weightKey: "budget" },
  ];
  const rules = analyze(text, text.length, "logo").reqs;
  it("suggests the goal as clear and lists what is missing, without touching the input", () => {
    const before = JSON.stringify(saved), cs = corrections(saved, rules), out = applyCorrections(saved, cs);
    expect(JSON.stringify(saved)).toBe(before);
    expect(out.find(r => r.id === "R01")).toMatchObject({ text: "Design a simple logo for a bakery", status: "Confirmed" });
    expect(out.find(r => r.id === "R02")?.status).toBe("Unclear");
    expect(questionsFor(out, "logo").every(q => out.some(r => "Q-" + r.weightKey === q.id))).toBe(true);
    expect(new Set(out.map(r => r.id)).size).toBe(out.length);
    expect(corrections(out, rules)).toEqual([]);
  });
  it("never suggests changing what the user decided or removed", () => {
    const mine = saved.map(r => (r.id === "R01" ? { ...r, manual: signature(r) } : r));
    expect(corrections(mine, rules).some(c => c.before)).toBe(false);
    const f = rules.find(r => r.weightKey === "formats")!;
    expect(corrections(saved, rules, [signature(f)]).some(c => c.after?.weightKey === "formats")).toBe(false);
  });
  it("keeps the goal clear in new AI results, and the vague word as its own point", () => {
    const m = mergeAi(rules, saved.slice(0, 1), new Set(["budget", "design"]));
    expect(m.find(r => r.category === "objective")?.status).toBe("Confirmed");
    expect(m.some(r => r.text === "Vague wording: “simple”")).toBe(true);
  });
  it("keeps extra work accepted before the change was tracked", () => {
    const x = { id: "X1a0", category: "feature" as const, text: "Business card", status: "Confirmed" as const, evidence: "a business card", why: "", source: "client_clarification" as const };
    expect(carryOver([x], rules).some(r => r.text === "Business card")).toBe(true);
  });
});

describe("addresses", () => {
  it("round-trips a project address and ignores in-page links", () => {
    expect(parseRoute(projectHash("mxy1", "3"))).toEqual({ id: "mxy1", step: "3" });
    expect(parseRoute("#p/x/9")).toBeNull();
    expect(appHash("#how")).toBe(""); expect(appHash("#about")).toBe("#about"); expect(appHash("#p/a1/score")).toBe("#p/a1/score");
  });
});

describe("drawings", () => {
  const { text, spans } = clientText(parseChat(SAMPLES.find(x => x.label === "WhatsApp chat")!.text), { me: "Ali" });
  const reqs = analyze(text, text.length, "ecommerce").reqs;
  it("stairs start at the real score, climb, put the biggest gain first and end where the rules do", () => {
    const { now, steps } = stairs(reqs, "ecommerce", questionsFor(reqs, "ecommerce"));
    expect(now).toBe(readiness(reqs, "ecommerce").value);
    expect(steps.slice(0, 2).map(s => s.key)).toEqual(["pages", "fulfilment"]);
    const all = [now, ...steps.map(s => s.score)], gains = steps.map((s, i) => s.score - all[i]);
    expect(gains.every(g => g > 0)).toBe(true); expect(gains[0]).toBe(Math.max(...gains)); expect(all[all.length - 1]).toBe(100);
    // the promise is true: answering those two really gives that score
    const f = text + SEP + REPLY; expect(readiness(analyze(f, text.length + 1, "ecommerce").reqs, "ecommerce").value).toBe(steps[1].score);
  });
  it("life keeps the first and last message and never more than fits", () => {
    const steps = spans.map(s => ({ label: `${s.msg.date}, ${s.msg.time}  ${s.msg.sender}`, text: s.msg.text }));
    const ms = moments(scopeHistory([...steps, { label: "Reply 1", text: REPLY, reply: true }], "ecommerce"));
    expect(ms[0].title).toBe("First message"); expect(ms[ms.length - 1].when).toBe("Reply 1");
    expect(ms.some(m => m.title === "Budget changed" && m.detail === "₹30,000 to ₹40,000")).toBe(true);
    const many = Array.from({ length: 30 }, (_, i) => ({ label: "Message " + i, text: i % 2 ? "ok thanks" : `Budget is ₹${i + 1},000.` }));
    expect(moments(scopeHistory(many, "ecommerce")).length).toBeLessThanOrEqual(7);
  });
});

describe("approval link and tour", () => {
  const { text } = clientText(parseChat(SAMPLES.find(x => x.label === "WhatsApp chat")!.text), { me: "Ali" });
  const reqs = analyze(text + SEP + REPLY, text.length + 1, "ecommerce").reqs;
  // Until Round 3 the client's budget was shown as the price. A budget is not a price, so the two are separate now.
  it("shows the client the agreement and nothing private", () => {
    const a = agreementOf(reqs, " Ali ", "Ramesh", "Ramesh · clothing store");
    expect(a).toMatchObject({ from: "Ali", price: "", budget: "₹40,000", provides: ["product images"] });
    expect(a.confirmed).toContain("5 named pages: Home, Products, About, Contact, Cart");
    expect(a.assumed.length + a.open.length).toBe(5);
    expect(JSON.stringify(a)).not.toContain("Sorry, budget"); expect(JSON.stringify(a)).not.toMatch(/evidence|weightKey/);
  });
  it("never prints a price that is still in conflict", () => {
    expect(agreementOf(analyze("Online store website. Budget is ₹30,000. The budget for this is ₹40,000.").reqs, "", "the client", "x")).toMatchObject({ price: "" });
  });
  it("accepts only real link tokens", () => {
    expect(clientToken("#a/" + "0f".repeat(16))).toBe("0f".repeat(16)); expect(clientToken("#a/abc")).toBeNull(); expect(clientToken("#p/abc/1")).toBeNull();
  });
  it("the tour's words match the demo", () => {
    const s = stairs(analyze(text, text.length, "ecommerce").reqs, "ecommerce", questionsFor(analyze(text, text.length, "ecommerce").reqs, "ecommerce"));
    expect([s.now, s.steps.length, s.steps[1].score]).toEqual([43, 7, 67]);
  });
});
