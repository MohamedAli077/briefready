import { describe, expect, it } from "vitest";
import { analyze, pointQuestions, questionsFor } from "../src/analyze";
import { agreementOf } from "../src/approval/agreement";
import { signoffText } from "../src/brief";
import { newBook, paySum, totalOf, withCash, type Book, type Deal, type Pay } from "../src/deal/book";
import { finances } from "../src/deal/finance";
import { propose, settle } from "../src/deal/orders";
import { eventsOf } from "../src/deal/record";
import { fullText } from "../src/details";
import { afterCheck, claimKey } from "../src/meaning";
import type { Project } from "../src/store";

// What an outside review of c488425 found on 27 December 2026. The sixty messages themselves are in eval/conditions.json.
const read = (t: string) => { const { reqs, projectType } = analyze(t, t.length); return { live: reqs.filter(r => r.status !== "Missing"), asks: [...questionsFor(reqs, projectType), ...pointQuestions(reqs, projectType)], a: agreementOf(reqs, "Ali", "Ram", "Site") }; };

describe("the day of an event is never the delivery day", () => {
  it.each(["वेबसाइट चाहिए। शादी 3 मई को है, डिलीवरी तय नहीं।", "వెబ్‌సైట్ కావాలి. పెళ్లి మే 3న, డెలివరీ ఇంకా ఖరారు కాలేదు.", "Website chahiye. Behen ki sagai 7 June ko hai.", "Website please. The recital is on 9 May."])("%s", t => {
    const { live, a, asks } = read(t); expect(a.date ?? "").toBe(""); expect(live.some(r => /^Event date: /.test(r.text))).toBe(true);
    expect(signoffText(a)).not.toMatch(/(?:deliver|ready)[^\n]*(?:3 May|7 June|9 May)/i); expect(asks.some(q => /date|when|ready|deadline/i.test(JSON.stringify(q)))).toBe(true);
  });
  it.each([["वेबसाइट 18 मार्च तक चाहिए। नाटक 25 मार्च को होगा।", "18 March"], ["సైట్ మార్చి 18 నాటికి రెడీ కావాలి. నాటకం మార్చి 25న జరుగుతుంది.", "18 March"], ["Kiln day is 14 March, site should be up by 1 March.", "1 March"]])("in any order: %s", (t, day) => expect(read(t).a.date).toBe(day));
  it("two days that both speak about the work are still asked", () => expect(read("Website needed by 3 May. Launch the site by 9 May.").a.date ?? "").toBe(""));
});

describe("the second check is heard", () => {
  const T = "Need a website. Add a gallery.", r = analyze(T, T.length).reqs.find(x => x.text === "Gallery")!;
  const said = (reason: string) => afterCheck([r], new Map([[claimKey(r), { says: "partly" as const, fits: true, reason }]]) as never)[0].status;
  it.each(["Permission still needed", "The client is not sure yet", "Only if the owner approves", "Wanted later", "It says the opposite"])("%s", x => expect(said(x)).toBe("Unclear"));
  it("a doubt about the wording alone changes nothing", () => expect(said("adds: online")).toBe("Confirmed"));
});

describe("money that comes in without a payment plan", () => {
  const rs = (n: number) => n * 100, base: Deal = { price: { kind: "fixed", minor: rs(20000), cur: "INR" }, pays: [], costs: [], added: [] } as Deal;
  const reqs = analyze("Need a website with a gallery. Budget ₹20,000. By 20 January 2027.", 60).reqs, agreement = agreementOf(reqs, "Ali", "Ramesh", "Site", base);
  const cash: Pay = { id: "c1", title: "Money received", state: "partial", got: rs(8000), on: "2026-12-20" };
  const book: Book = { ...newBook(), deal: base, versions: [{ id: "v1", n: 1, at: "1 Jan", ts: 1, method: "link", reqs, deal: base, agreement, what: "First" }] as Book["versions"], cash };
  const money = (b: Book) => finances([{ client: "Ramesh", project: "Site", p: { id: "x", name: "R", updated: 1, score: 0, raw: "r", me: "", exclude: [], from: "", replies: [], weights: {}, book: b } as unknown as Project }], new Date(2026, 11, 27)).purses[0];
  it("counts as received, and the rest is still owed", () => { expect(paySum(withCash(base, cash))).toMatchObject({ received: rs(8000), left: rs(12000), over: 0, loose: 0 }); expect(money(book)).toMatchObject({ agreed: rs(20000), received: rs(8000), left: rs(12000) }); });
  it("changes nothing the client agreed to", () => { expect(agreementOf(reqs, "Ali", "Ramesh", "Site", book.deal)).toEqual(agreement); expect(JSON.stringify(agreement)).not.toMatch(/8,000|Money received/); });
  it("stays after an approved change of ₹4,000", () => {
    const o = propose(book, [], "Please add a blog", { cost: rs(4000), free: false, days: 2, working: false } as never, { from: "Ali", who: "Ramesh", project: "Site" }, {}, "o1");
    const after = settle({ ...book, orders: [o] }, "o1", { status: "yes", by: "Ramesh", at: "2 Jan", how: "link" }).book;
    expect(totalOf(after.deal).minor).toBe(rs(24000)); expect(after.cash).toEqual(cash); expect(money(after)).toMatchObject({ agreed: rs(24000), received: rs(8000), left: rs(16000) });
  });
  it("stands in the project record with its day", () => expect(eventsOf(book).some(e => /Money received: .*8,000/.test(e.text) && e.day === "2026-12-20")).toBe(true));
});

it("page names are written once", () => { const r = read("Website with 3 pages: Home, Gallery, Contact.").live.map(fullText).join("\n"); expect(r.match(/Home, Gallery/g)?.length ?? 0).toBeLessThan(2); });
