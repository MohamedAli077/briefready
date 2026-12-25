import { describe, expect, it } from "vitest";
import { agreementOf } from "../src/approval/agreement";
import { active, addVersion, baseTotal, newBook, NO_DEAL, paySum, priceText, totalOf, type Book, type Deal, type Pay } from "../src/deal/book";
import { creep, offerStop, propose, settle, type Draft } from "../src/deal/orders";
import { amountsOf, moneyStop, withRecords } from "../src/deal/plan";
import { fits, isBlank, NONE, sigOf, wordsOf, type Estimate } from "../src/deal/request";
import { clearBoxes, readBox, setBox, unread } from "../src/deal/typing";
import { typed } from "../src/deal/money";
import { readMoney } from "../src/deal/talk";
import { risksOf } from "../src/risk";
import { checklistFrom } from "../src/brief";
import { delayOf, lostIn, waitsBack } from "../src/deal/waits";
import type { Finding } from "../src/deal/work";

const rs = (n: number) => Math.round(n * 100);
const pay = (title: string, m: Partial<Pay> = {}): Pay => ({ id: title, title, state: "unpaid", ...m });
const D = (pays: Pay[], minor = rs(20000), cur = "INR"): Deal => ({ pays, costs: [], added: [], price: { kind: "fixed", minor, cur } });
const approved = (d: Deal): Book => addVersion({ ...newBook(), deal: d }, { id: "v1", at: "x", ts: 1, method: "link", reqs: [], deal: d, agreement: agreementOf([], "", "", "", d), what: "v1" });
const who = { from: "a", who: "b", project: "c" };
const draft = (m: Partial<Draft>): Draft => ({ free: false, working: false, days: 0, ...m });
const offer = (b: Book, m: Partial<Draft>, id = "o") => propose(b, [], "", draft(m), who, {}, id);
const answer = (b: Book, o: ReturnType<typeof offer>, status: "yes" | "no" = "yes") => settle({ ...b, orders: [...b.orders, { ...o, state: "sent" }] }, o.id, { status, at: "x", how: "link" }).book;
const minors = (d: Deal) => paySum(d).rows.map(r => r.minor);
const halves = () => [pay("Advance", { minor: rs(10000) }), pay("Final", { minor: rs(10000) })];

describe("issue 1: a payment keeps its condition and its date", () => {
  const line = (m: Partial<Pay>) => agreementOf([], "", "", "", D([pay("Final", { minor: rs(20000), ...m })])).pays[0];
  it("both", () => expect(line({ when: "After design approval", due: "2027-01-15" })).toMatchObject({ when: "After design approval", due: "15 January 2027" }));
  it("only a condition", () => { const l = line({ when: "After design approval" }); expect(l.when).toBe("After design approval"); expect(l.due ?? "").toBe(""); });
  it("only a date", () => { const l = line({ due: "2027-01-15" }); expect(l.when).toBe(""); expect(l.due).toBe("15 January 2027"); });
  it("neither", () => { const l = line({}); expect(l.when).toBe(""); expect(l.due ?? "").toBe(""); });
  it("two that disagree are both shown, none wins", () => expect(line({ when: "By 1 March 2027", due: "2027-01-15" })).toMatchObject({ when: "By 1 March 2027", due: "15 January 2027" }));
});

describe("issue 2: a credit and the payment plan agree", () => {
  it("1. ₹20,000 less ₹5,000", () => { const o = offer(approved(D(halves())), { cost: -rs(5000) }); expect(totalOf(o.next!.deal).minor).toBe(rs(15000)); expect(minors(o.next!.deal)).toEqual([rs(10000), rs(5000)]); expect(o.next!.agreement.change).toMatchObject({ less: true, oldTotal: "₹20,000", newTotal: "₹15,000" }); });
  it("1b. shared over every open payment", () => expect(minors(offer(approved(D(halves())), { cost: -rs(5000), spread: "share" }).next!.deal)).toEqual([rs(7500), rs(7500)]));
  it("2. ₹20,000 plus ₹8,000", () => { const d = offer(approved(D(halves())), { cost: rs(8000) }).next!.deal; expect(totalOf(d).minor).toBe(rs(28000)); expect(minors(d)).toEqual([rs(10000), rs(10000), rs(8000)]); });
  it("3. after ₹10,000 came in, only the open payment gets smaller", () => {
    const b = approved(D(halves())), now = { ...b, deal: { ...b.deal, pays: [pay("Advance", { minor: rs(10000), state: "paid" }), pay("Final", { minor: rs(10000) })] } }, d = offer(now, { cost: -rs(5000) }).next!.deal;
    expect(minors(d)).toEqual([rs(10000), rs(5000)]); expect(paySum(d)).toMatchObject({ received: rs(10000), left: rs(5000), over: 0, diff: 0 });
  });
  it("4. below what came in: it says so, promises nothing, and the received money stays", () => {
    const b = approved(D([pay("All", { minor: rs(20000) })])), now = { ...b, deal: { ...b.deal, pays: [pay("All", { minor: rs(20000), state: "paid" })] } }, o = offer(now, { cost: -rs(5000) });
    expect(paySum(o.next!.deal)).toMatchObject({ received: rs(20000), over: rs(5000), left: 0 });
    const note = o.next!.agreement.open.find(x => x.text === "Money already paid")!.note; expect(note).toContain("₹5,000"); expect(note).toContain("not agreed yet"); expect(offerStop(now, o)).toBe("");
  });
  it("5. 50% and 50%", () => { const d = offer(approved(D([pay("A", { pct: 50 }), pay("B", { pct: 50 })])), { cost: -rs(5000) }).next!.deal; expect(minors(d)).toEqual([rs(10000), rs(5000)]); expect(moneyStop(d)).toBe(""); });
  it("6. three percentages with rounding", () => { const d = offer(approved(D([pay("A", { pct: 33.33 }), pay("B", { pct: 33.33 }), pay("C", { pct: 33.34 })], 10001)), { cost: -1000, spread: "share" }).next!.deal; expect(paySum(d).diff).toBe(0); expect(totalOf(d).minor).toBe(9001); });
  it("7. no extra charge changes no money", () => { const b = approved(D(halves())), d = offer(b, { free: true }).next!.deal; expect(minors(d)).toEqual(minors(b.deal)); expect(d.added).toEqual([]); });
  it("8. a credit larger than the price cannot be sent", () => { const b = approved(D(halves())); expect(offerStop(b, offer(b, { cost: -rs(50000) }))).toContain("cannot go below zero"); });
  it("9. two approved credits, one after the other", () => { let b = approved(D(halves())); b = answer(b, offer(b, { cost: -rs(5000) }, "o1")); b = answer(b, offer(b, { cost: -rs(7000) }, "o2")); expect(totalOf(b.deal).minor).toBe(rs(8000)); expect(minors(b.deal)).toEqual([rs(8000), 0]); expect(active(b)!.n).toBe(3); expect(creep(b).credit).toBe(rs(12000)); });
  it("10. a declined credit changes nothing", () => { const b = approved(D(halves())), a = answer(b, offer(b, { cost: -rs(5000) }), "no"); expect(a.deal).toEqual(b.deal); expect(active(a)!.id).toBe("v1"); });
  it("11. a yes to a withdrawn credit changes nothing", () => { const b = approved(D(halves())), o = offer(b, { cost: -rs(5000) }), r = settle({ ...b, orders: [{ ...o, state: "withdrawn" }] }, "o", { status: "yes", at: "x", how: "link" }); expect(r.result).toBe("same"); expect(r.book.deal).toEqual(b.deal); });
  it("12. no payment plan", () => { const b = approved(D([])), o = offer(b, { cost: -rs(5000) }); expect(o.next!.deal.pays).toEqual([]); expect(totalOf(o.next!.deal).minor).toBe(rs(15000)); expect(offerStop(b, o)).toBe(""); });
  it("a payment ticked after the offer stays the amount that came", () => {
    const b = approved(D([pay("A", { minor: rs(20000) })])), o = offer(b, { cost: -rs(5000) }), later = { ...b, orders: [{ ...o, state: "sent" as const }], deal: { ...b.deal, pays: [pay("A", { minor: rs(20000), state: "paid" })] } };
    expect(paySum(settle(later, "o", { status: "yes", at: "x", how: "link" }).book.deal)).toMatchObject({ received: rs(20000), over: rs(5000) });
    expect(offerStop(later, o)).toContain("Make the offer again");
  });
});

describe("issue 3: what cannot be read is never replaced by an older amount", () => {
  it.each([["8k", rs(8000)], ["₹8,000", rs(8000)], ["1.5 lakh", rs(150000)], ["25,000.50", rs(25000.5)], ["0", 0], ["1,50,000", rs(150000)], ["150,000", rs(150000)]])("%s", (s, v) => expect(readBox(s)).toEqual({ minor: v, bad: "" }));
  it.each(["8000abc", "8000 x", "1.2.3", "25,00", "1,2,3", "10.005", "NaN", "Infinity", "1e9", "--5", "9".repeat(30)])("%s is refused and gives no amount", s => { const r = readBox(s); expect(r.minor).toBeUndefined(); expect(r.bad).not.toBe(""); });
  it.each(["", "   "])("empty is neither an amount nor a mistake (%j)", s => expect(readBox(s)).toEqual({ bad: "" }));
  it("a minus only where a credit makes sense", () => { expect(readBox("-5000", { minus: true })).toEqual({ minor: -rs(5000), bad: "" }); const r = readBox("-5000"); expect(r.minor).toBeUndefined(); expect(r.bad).toContain("without a minus"); });
  it("another currency is refused, not converted", () => { expect(readBox("$100", { cur: "INR" }).minor).toBeUndefined(); expect(typed("₹100", "INR")).toBe(rs(100)); });
  it("one bad box stops its own part of the page and no other", () => {
    clearBoxes(); expect(unread("terms")).toBe("");
    setBox("terms:price", { text: "8000abc", label: "Price", bad: "Write a number." }); expect(unread("terms")).toContain("8000abc"); expect(unread("extra")).toBe("");
    clearBoxes(); expect(unread("terms")).toBe("");
  });
  it("an empty price is no price, not ₹0", () => { expect(priceText({ kind: "fixed", minor: 0, cur: "INR" })).toBe(""); expect(totalOf(D([], 0)).minor).toBeUndefined(); });
});

describe("issue 4: an estimate belongs to its request", () => {
  const f = (label: string, m: Partial<Finding> = {}) => ({ kind: "new", label, quote: label, ...m }) as Finding;
  const msg = "Please add an admin dashboard with a login page", est: Estimate = { d: draft({ cost: rs(8000), days: 5, hours: 12 }), sig: sigOf([f("Admin dashboard")], "v1", "2027-01-20"), words: wordsOf(msg) };
  const ok = (m: string, fs = [f("Admin dashboard")], base = "v1", date = "2027-01-20") => fits(est, sigOf(fs, base, date), wordsOf(m));
  it("a comma or a spelling corrected keeps it", () => { expect(ok("Please add an admin dashboard, with a login page.")).toBe(true); expect(ok("Please add an admin dashbord with a login page")).toBe(true); });
  it("another request does not", () => expect(ok("Can you make a contact form that sends email", [f("Contact form")])).toBe(false));
  it("another number does not", () => expect(ok("Please add 3 admin dashboard with a login page")).toBe(false));
  it("sorted differently, or an item taken out", () => { expect(ok(msg, [f("Admin dashboard", { kind: "included" as Finding["kind"] })])).toBe(false); expect(ok(msg, [])).toBe(false); });
  it("a newer approved version, or another agreed date", () => { expect(ok(msg, undefined, "v2")).toBe(false); expect(ok(msg, undefined, "v1", "2027-02-20")).toBe(false); });
  it("an empty composer", () => expect(ok("")).toBe(false));
  it("nothing filled in is nothing to warn about", () => { expect(isBlank(NONE)).toBe(true); expect(isBlank(est.d)).toBe(false); expect(isBlank(draft({ days: undefined, free: true }))).toBe(false); });
});

describe("issue 5: a currency nobody named stays unnamed", () => {
  const said = (text: string) => readMoney([{ who: "client", text }]).budget?.cur;
  it.each([["My budget is 2000", ""], ["My budget is ₹2,000", "INR"], ["My budget is $2,000", "USD"], ["My budget is USD 2000", "USD"], ["My budget is 2000 INR", "INR"], ["50k budget", ""]])("%s", (t, cur) => expect(said(t)).toBe(cur));
  it("a guessed currency cannot go into an agreement until it is confirmed", () => { const d = D([]); expect(moneyStop({ ...d, price: { ...d.price!, guess: true } })).toContain("which currency"); expect(moneyStop(d)).toBe(""); });
  it("hosting in dollars is not added to a price in rupees", () => { const d: Deal = { ...D([]), costs: [{ id: "h", what: "Hosting", minor: 10000, cur: "USD", every: "", by: "client", included: false, sure: "confirmed" }] }; expect(totalOf(d).minor).toBe(rs(20000)); expect(JSON.stringify(agreementOf([], "", "", "", d))).toContain("$100"); });
  it("amounts in two currencies are not compared", () => { const d = D([]); expect(risksOf({ reqs: [], type: "website", deal: d, card: agreementOf([], "", "", "", d), said: readMoney([{ who: "client", text: "My budget is $300" }]), waits: [], na: {} }).some(x => x.id === "over")).toBe(false); });
  it("monthly and one-time are two amounts", () => { const m = readMoney([{ who: "client", text: "Budget is ₹10,000 per month plus ₹5,000 setup fee" }]); expect(m.budget).toMatchObject({ max: rs(10000), every: "month" }); expect(m.budget?.min).toBeUndefined(); expect(JSON.stringify(m)).toContain(String(rs(5000))); });
  it("a change to a dollar agreement stays in dollars", () => { const b = approved(D([], 200000, "USD")), o = offer(b, { cost: 50000, cur: "INR" }); expect(o.next!.agreement.change).toMatchObject({ cost: "$500", newTotal: "$2,500" }); });
});

describe("issue 6: rules that hold after any order of events", () => {
  it("prices without a total get none", () => {
    expect(baseTotal({ kind: "range", minor: rs(10), max: rs(20), cur: "INR" }).minor).toBeUndefined();
    expect(baseTotal({ kind: "hour", minor: rs(500), cur: "INR" }).minor).toBeUndefined();
    expect(baseTotal({ kind: "month", minor: rs(100), cur: "INR", count: -3 }).minor).toBeUndefined();
    expect(Number.isSafeInteger(baseTotal({ kind: "hour", minor: 80001, cur: "INR", count: 2.5 }).minor)).toBe(true);
  });
  it("let go and paid back money is not owed, and not counted as received", () => { const s = paySum(D([pay("A", { minor: rs(10000), state: "waived" }), pay("B", { minor: rs(10000), state: "refunded", got: rs(10000) })])); expect(s).toMatchObject({ received: 0, left: 0, over: 0 }); });
  it("the same yes twice is one version", () => { const b = approved(D(halves())), a = answer(b, offer(b, { cost: rs(8000) })), again = settle(a, "o", { status: "yes", at: "x", how: "link" }); expect(again.result).toBe("same"); expect(again.book.versions).toHaveLength(2); expect(totalOf(again.book.deal).minor).toBe(rs(28000)); });
  it("two offers for one version: the second yes is only written down", () => { const b = approved(D(halves())), o1 = offer(b, { cost: rs(1000) }, "o1"), o2 = offer(b, { cost: rs(2000) }, "o2"), both: Book = { ...b, orders: [{ ...o1, state: "sent" }, { ...o2, state: "sent" }] }; const x = settle(both, "o1", { status: "yes", at: "x", how: "link" }).book, y = settle(x, "o2", { status: "yes", at: "x", how: "link" }); expect(y.result).toBe("old"); expect(totalOf(y.book.deal).minor).toBe(rs(21000)); expect(y.book.versions).toHaveLength(2); });
  it("new terms never change what was recorded", () => { const d = D([pay("A", { minor: rs(20000), state: "paid" })]); expect(withRecords([pay("A", { minor: rs(5000) })], d.pays, amountsOf(d))[0]).toMatchObject({ minor: rs(5000), state: "paid", got: rs(20000) }); });
  it("300 random projects", () => {
    let seed = 7; const rnd = (n: number) => (seed = (seed * 1103515245 + 12345) % 2147483648) % n;
    for (let run = 0; run < 300; run++) {
      const price = rs(1000 + rnd(90000)) + rnd(100), byPct = rnd(2) === 0, first = 10 + rnd(80);
      let b = approved(D(byPct ? [pay("A", { pct: first }), pay("B", { pct: 100 - first })] : [pay("A", { minor: Math.floor(price / 3) }), pay("B", { minor: price - Math.floor(price / 3) })], price)), sum = price, yes = 0;
      for (let step = 0; step < 8; step++) {
        const before = paySum(b.deal).received, what = rnd(4);
        if (what === 0) {
          const open = b.deal.pays.findIndex(p => p.state === "unpaid"); if (open < 0) continue;
          b = { ...b, deal: { ...b.deal, pays: b.deal.pays.map((p, i) => (i === open ? { ...p, state: "paid" as const, got: amountsOf(b.deal)(p.id) } : p)) } }; continue;
        }
        const cost = (rnd(2) ? 1 : -1) * rs(1 + rnd(9000)), o = offer(b, { cost, spread: rnd(2) ? "share" : "last" }, `o${run}-${step}`);
        const stop = offerStop(b, o); if (sum + cost < 0) { expect(stop).not.toBe(""); continue; }
        expect(stop).toBe("");
        b = answer(b, o, what === 3 ? "no" : "yes"); if (what !== 3) { sum += cost; yes++; }
        const s = paySum(b.deal);
        expect(s.total).toBe(sum); expect(s.received).toBe(before);
        expect(s.left!).toBe(Math.max(0, sum - s.received)); expect(s.over).toBe(Math.max(0, s.received - sum));
        for (const r of s.rows) { expect(Number.isSafeInteger(r.minor)).toBe(true); expect(r.minor!).toBeGreaterThanOrEqual(0); }
        if (!s.over) expect(s.diff).toBe(0);
      }
      expect(b.versions).toHaveLength(1 + yes); expect(totalOf(b.versions[0].deal!).minor).toBe(price);
    }
  });
});

describe("found by playing the scenarios", () => {
  const wait = (more: object = {}) => ({ id: "w", what: "Images", who: "R", due: "2027-01-05", got: "2027-01-18", state: "received" as const, blocks: true, ...more });
  it("days the client already gave a new date for are not asked for again", () => {
    const d = delayOf([wait()], "20 January 2027", "2027-01-18"); expect([d.days, d.date]).toEqual([13, "2027-02-02"]); expect(lostIn(d, "2027-01-18")).toEqual([{ id: "w", to: "2027-01-18" }]);
    expect(delayOf([wait({ counted: "2027-01-18" })], "2 February 2027", "2027-01-25").days).toBe(0);
    const still = wait({ counted: "2027-01-18", got: undefined, state: "pending" }); expect(delayOf([still], "2 February 2027", "2027-01-21")).toMatchObject({ days: 3, date: "2027-02-05", open: true });
  });
  it("only a yes settles them", () => {
    const base = addVersion(newBook(), { id: "v", at: "x", ts: 1, method: "link", reqs: [], deal: NO_DEAL, what: "First" }), o = { id: "o", ts: 1, msg: "", title: "New date", items: [], base: "v", state: "sent" as const, lost: [{ id: "w", to: "2027-01-18" }], next: { reqs: [], deal: NO_DEAL, agreement: {} as never } };
    const b = { ...base, waits: [wait()], orders: [o] }; expect(settle(b, "o", { status: "yes", at: "x", ts: 2, how: "link" }).book.waits[0].counted).toBe("2027-01-18"); expect(settle(b, "o", { status: "no", at: "x", ts: 2, how: "link" }).book.waits[0].counted).toBeUndefined();
  });
  it("a yes that is taken back settles nothing", () => {
    expect(waitsBack([wait({ counted: "2027-01-18" }), wait({ id: "new" })], [wait({ got: undefined })]).map(w => [w.got, w.counted])).toEqual([["2027-01-18", undefined], ["2027-01-18", undefined]]);
    expect(waitsBack([wait({ counted: "2027-01-18" })], [wait({ counted: "2027-01-10" })])[0].counted).toBe("2027-01-10");
  });
  it("what the client does, and how work is judged, is not a thing to hand over", () => {
    const r = (id: string, text: string, weightKey?: string) => ({ id, category: "decision", text, status: "Confirmed", why: "", source: "client_clarification", weightKey }) as never;
    expect(checklistFrom([r("1", "Hosting and domain: “I will handle it”", "hosting"), r("2", "Definition of done: When every agreed item works", "acceptance"), r("3", "Hosting and domain: “Please handle it for me”", "hosting"), r("4", "Payment gateway: Razorpay", "gateway")]).map(x => x.id)).toEqual(["3", "4"]);
  });
});
