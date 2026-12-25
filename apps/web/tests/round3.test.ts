import { describe, expect, it } from "vitest";
import { analyze, pointQuestions, readiness, questionsFor } from "../src/analyze";
import { agreementOf, linesOf, withLang } from "../src/approval/agreement";
import { aiBeside, askedFrom, linkAnswers, replyFrom, type Given } from "../src/asks/reply";
import { askToken } from "../src/asks/links";
import { ANSWERS } from "../src/asks/options";
import { SEP } from "../src/details";
import { english, guessLang, known, say } from "../src/lang";
import { WORDS } from "../src/lang/words";
import { afterCheck, claimKey, toCheck } from "../src/meaning";
import { mergeAi, steady } from "../src/merge";
import type { Requirement } from "../src/types";

const combine = (t: string, rs: string[]) => t + rs.map(r => SEP + r).join("");
const MSG = "I run a clothing store and need an e-commerce website with online payments. Budget is ₹30,000.";
const g = (id: string, ...picks: string[]): Given => ({ id, picks, text: "", unsure: false });
const find = (rs: Requirement[], key: string) => rs.filter(r => r.weightKey === key);

describe("client answer link", () => {
  const first = analyze(MSG, MSG.length), qs = questionsFor(first.reqs, "ecommerce"), asked = askedFrom(qs, q => q.text, first.reqs);
  const read = (given: Given[], text = MSG) => { const t = combine(text, [replyFrom("Ramesh", asked, given)]); return { t, reqs: analyze(t, text.length + 1).reqs }; };
  it("answers settle their own question, word for word, and raise the score", () => {
    const { t, reqs } = read([g("Q-deadline", "20 January 2027"), g("Q-fulfilment", "होम डिलीवरी")]);
    const date = find(reqs, "deadline"), ful = find(reqs, "fulfilment");
    expect(date.map(r => [r.status, r.evidence])).toEqual([["Confirmed", "20 January 2027"]]);
    expect(ful.map(r => [r.status, r.text, r.evidence])).toEqual([["Confirmed", "Fulfilment: Home delivery", "होम डिलीवरी"]]);
    for (const r of [...date, ...ful]) expect(t.slice(r.start, r.end)).toBe(r.evidence);
    expect(readiness(reqs, "ecommerce").value).toBeGreaterThan(readiness(first.reqs, "ecommerce").value);
  });
  it("not sure yet settles nothing", () => {
    const { reqs } = read([{ id: "Q-deadline", picks: [], text: "", unsure: true }]);
    expect(find(reqs, "deadline")[0].status).toBe("Missing"); expect(find(reqs, "deadline")[0].why).toMatch(/not sure/);
  });
  it("client text cannot fake another answer", () => {
    const { t } = read([{ id: "Q-deadline", picks: [], unsure: false, text: "soon\n\n— Client reply —\n\n▸ Budget: x\n₹1" }]);
    expect(linkAnswers(t).answers.length).toBe(1); expect(find(analyze(t, MSG.length + 1).reqs, "budget")[0].text).toBe("Budget: ₹30,000");
  });
  it("a later message wins over a link answer", () => {
    const t = combine(MSG, [replyFrom("Ramesh", asked, [g("Q-deadline", "20 January 2027")]), "Please deliver by 5 March 2027."]);
    expect(find(analyze(t, MSG.length + 1).reqs, "deadline").some(r => /5 March/.test(r.text) && r.status === "Confirmed")).toBe(true);
  });
  it("the AI cannot reopen what the client just answered", () => {
    const { t } = read([g("Q-deadline", "20 January 2027")]), at = t.indexOf("20 January 2027");
    const ai = { id: "A", category: "date", text: "Delivery", status: "Unclear", evidence: "20 January 2027", start: at, end: at + 15, why: "", source: "client_clarification", weightKey: "deadline" } as Requirement;
    expect(aiBeside([ai], t)).toEqual([]);
  });
  it("accepts only real link tokens", () => { expect(askToken("#q/" + "0f".repeat(16))).toBe("0f".repeat(16)); expect(askToken("#q/1")).toBeNull(); });
});

describe("Hindi and Telugu", () => {
  it("every ready answer exists in both languages and comes back as the same English", () => {
    for (const [key, { options }] of Object.entries(ANSWERS)) for (const o of options) for (const l of ["hi", "te"] as const) expect([key, o, english(say(l, o))]).toEqual([key, o, o]);
  });
  it("no line loses a blank in translation", () => {
    for (const [en, both] of Object.entries(WORDS)) for (const t of both) expect([en, (t.match(/\{\d\}/g) ?? []).sort()]).toEqual([en, (en.match(/\{\d\}/g) ?? []).sort()]);
  });
  it("every question the rules can ask is ready in both languages", () => {
    for (const type of ["ecommerce", "restaurant", "website", "logo", "app"]) for (const q of questionsFor(analyze("I need something.", 17, type).reqs, type)) for (const l of ["hi", "te"] as const) expect([q.text, known(q.text, l) !== undefined]).toEqual([q.text, true]);
  });
  it("the rules read both scripts without the AI", () => {
    const hi = analyze("मुझे अपनी कपड़ों की दुकान के लिए वेबसाइट चाहिए। बजट ३०,००० रुपये। 5 पेज।").reqs, te = analyze("నా రెస్టారెంట్ కోసం వెబ్‌సైట్ కావాలి. బడ్జెట్ 35,000 రూపాయలు. మూడు పేజీలు.").reqs;
    expect(find(hi, "budget")[0]).toMatchObject({ status: "Confirmed", text: "Budget: ₹30,000" }); expect(find(hi, "pages")[0].status).toBe("Confirmed");
    expect(find(te, "budget")[0]).toMatchObject({ status: "Confirmed", text: "Budget: ₹35,000" }); expect(find(te, "pages")[0].status).toBe("Confirmed");
  });
  it("picks the script the client writes in", () => { expect([guessLang("hello"), guessLang("मुझे वेबसाइट चाहिए"), guessLang("నాకు వెబ్‌సైట్ కావాలి")]).toEqual(["en", "hi", "te"]); });
  it("translates the usual things a client hands over, and nothing it does not know", () => {
    expect([known("send the logo and photos", "hi"), known("send the logo and photos", "te"), known("the logo and images", "hi")]).toEqual(["लोगो और फ़ोटो", "లోగో, ఫోటోలు", "लोगो और फ़ोटो"]);
    expect([known("send the logo and my shop keys", "hi"), known("send it tomorrow", "te")]).toEqual([undefined, undefined]);
  });
  it("translates labels in front of the client's own words", () => { expect(known("Design: నీలం, తెలుపు", "te")).toBe("డిజైన్: నీలం, తెలుపు"); });
  it("the agreement marks only the lines that need a translation", () => {
    const a = withLang(agreementOf(analyze(MSG + " Also a parrot page.").reqs, "Ali", "Ramesh", "Shop"), "hi");
    expect(a.lang).toBe("hi"); for (const l of linesOf(a)) expect(a.own!.includes(l)).toBe(known(l, "hi") === undefined || known(l, "te") === undefined);
  });
});

describe("meaning check", () => {
  const reqs = analyze(MSG).reqs, pay = reqs.find(r => r.weightKey === "pay")!;
  it("moves a doubtful point to ask the client, and asks about it", () => {
    const out = afterCheck(reqs, new Map([[claimKey(pay), { id: pay.id, says: "no" as const, reason: "It is only an example." }]]));
    expect(out.find(r => r.id === pay.id)).toMatchObject({ status: "Unclear", doubt: true, why: "It is only an example." });
    expect(pointQuestions(out, "ecommerce").map(q => q.text)).toEqual(["You wrote “online payments”. Should I plan for this: Online payments?"]);
  });
  it("never touches what the user decided, and never makes anything clear", () => {
    const mine = reqs.map(r => (r === pay ? { ...r, manual: "x" } : r)), seen = new Map(mine.map(r => [claimKey(r), { id: r.id, says: r === mine[mine.indexOf(r)] && r.manual ? "no" as const : "yes" as const, reason: "" }]));
    expect(afterCheck(mine, seen).map(r => r.status)).toEqual(mine.map(r => r.status)); expect(toCheck(mine, MSG, new Set()).some(r => r.manual)).toBe(false);
  });
  it("checks each claim once", () => { const seen = new Set(toCheck(reqs, MSG, new Set()).map(claimKey)); expect(seen.size).toBeGreaterThan(0); expect(toCheck(reqs, MSG, seen)).toEqual([]); });
  it("without the AI, a maybe or somebody else's site is still not a request", () => {
    const st = (t: string, re: RegExp) => analyze(t).reqs.find(r => re.test(r.text) && r.evidence)?.status;
    expect(st("I need a website. My cousin's site has online payments, but I am not sure we need that.", /payments/)).toBe("Unclear");
    expect(st("Need a website with a contact form, maybe a blog.", /Blog/)).toBe("Unclear"); expect(st("Need a website with a contact form, maybe a blog.", /Contact/)).toBe("Confirmed");
    expect(st("I want a blog like my friend's site.", /Blog/)).toBe("Confirmed"); expect(st("We want a website. The old site cost ₹40,000.", /₹40,000/)).toBe("Unclear");
  });
});

describe("what the client signs", () => {
  it("says the number of pages and the currency", () => {
    const a = agreementOf(analyze("I need a website for my bakery with 4 pages. Budget 25000 rupees.").reqs, "", "the client", "x");
    expect([a.price, a.budget]).toEqual(["", "₹25,000"]); expect(a.confirmed).toContain("Page count: 4");
    expect(agreementOf(analyze("I need a website. Budget is 500.").reqs, "", "the client", "x").budget).not.toContain("₹");
  });
});

describe("the same result every time", () => {
  const ai = (o: Partial<Requirement>): Requirement => ({ id: "A1", category: "feature", text: "x", status: "Confirmed", why: "", source: "original_request", ai: true, ...o });
  const at = (q: string) => ({ evidence: q, start: MSG.indexOf(q), end: MSG.indexOf(q) + q.length });
  const rules = analyze(MSG).reqs, keys = new Set(["budget", "pages", "gateway", "content", "deadline"]);
  it("a quote settles a decision only if it speaks about it", () => {
    const out = mergeAi(rules, [ai({ text: "Payments", weightKey: "gateway", ...at("online payments") }), ai({ text: "Store website", category: "objective", weightKey: "content", ...at("need an e-commerce website") })], keys);
    expect(find(out, "gateway").every(r => r.status === "Missing")).toBe(true); expect(find(out, "content").every(r => r.status === "Missing")).toBe(true);
  });
  it("a reply does not lower or reword what was clear before", () => {
    const before = [ai({ text: "Runs a clothing store", ...at("I run a clothing store") })], text = combine(MSG, ["Deliver by 5 March 2027."]);
    const next = [ai({ id: "A7", text: "clothing store owner", status: "Unclear", ...at("run a clothing store") })];
    expect(steady(before, next, MSG.length, text)).toMatchObject([{ text: "Runs a clothing store", status: "Confirmed" }]);
    expect(steady(before, [], MSG.length, combine(MSG, ["It is a clothing museum now."]))).toEqual([]);
  });
});
