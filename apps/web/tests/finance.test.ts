import { describe, expect, it } from "vitest";
import { newBook, paySum, type Book, type Deal, type Order, type Pay } from "../src/deal/book";
import { finances, months, percents, type Item } from "../src/deal/finance";
import type { Project } from "../src/store";

const TODAY = new Date(2026, 11, 26);
let n = 0;
const pay = (minor: number, more: Partial<Pay> = {}): Pay => ({ id: "p" + ++n, title: "Payment", minor, state: "unpaid", ...more });
const deal = (rupees: number, pays: Pay[] = [], more: Partial<Deal> = {}): Deal => ({ price: { kind: "fixed", minor: rupees * 100, cur: "INR" }, pays, costs: [], added: [], ...more });
const item = (client: string, d: Deal, more: Partial<Book> = {}, agreed: Deal | null = d, p: Partial<Project> = {}): Item => {
  const id = "x" + ++n, book: Book = { ...newBook(), deal: d, versions: agreed ? [{ id: "v" + n, n: 1, at: "", ts: n, method: "told", reqs: [], deal: agreed, what: "First" }] : [], ...more };
  return { client, project: "Work", p: { id, name: client, updated: n, score: 0, raw: "raw " + n, me: "", exclude: [], from: "", replies: [], weights: {}, book, ...p } };
};
const inr = (...xs: Item[]) => finances(xs, TODAY).purses.find(p => p.cur === "INR")!;
const order = (o: Partial<Order>): Order => ({ id: "o" + ++n, ts: 1, msg: "", title: "Gallery", items: [], base: "v", state: "approved", ...o });

describe("the sums, worked out by hand", () => {
  it("advance", () => expect(inr(item("A", deal(40000, [pay(1000000, { state: "paid" }), pay(3000000)])))).toMatchObject({ agreed: 4000000, received: 1000000, left: 3000000, late: 0, deals: 1 }));
  it("a paid addition and a reduction", () => { expect(inr(item("A", deal(40000, [], { added: [{ id: "a", title: "x", minor: 500000 }] }))).agreed).toBe(4500000); expect(inr(item("A", deal(60000, [], { added: [{ id: "a", title: "x", minor: -1000000 }] }))).agreed).toBe(5000000); });
  it("part paid, and late only for what is missing", () => expect(inr(item("A", deal(30000, [pay(3000000, { state: "partial", got: 1000000, due: "2026-12-20" })])))).toMatchObject({ received: 1000000, left: 2000000, late: 2000000 }));
  it("due today is not late yet", () => expect(inr(item("A", deal(100, [pay(10000, { due: "2026-12-26" })]))).late).toBe(0));
  it("money given back is not money received, and a payment that was let go is not owed", () => { expect(inr(item("A", deal(50000, [pay(2000000, { state: "paid" }), pay(500000, { state: "refunded" }), pay(2500000)])))).toMatchObject({ received: 2000000, left: 2500000 }); expect(inr(item("A", deal(10000, [pay(400000, { state: "waived" }), pay(600000)])))).toMatchObject({ left: 600000 }); });
  it("percent payments", () => expect(inr(item("A", deal(40000, [{ ...pay(0), minor: undefined, pct: 25, state: "paid" }, { ...pay(0), minor: undefined, pct: 75 }])))).toMatchObject({ received: 1000000, left: 3000000 }));
  it("one client who paid too much does not lower what another one owes", () => expect(inr(item("A", deal(100, [pay(10000, { state: "paid", got: 15000 })])), item("B", deal(100)))).toMatchObject({ received: 15000, left: 10000, over: 5000 }));
  it("an unplanned rest is still owed, and the list adds up to it", () => { const q = inr(item("A", deal(40000, [pay(1000000)]))); expect(q.left).toBe(4000000); expect(q.dues.reduce((a, d) => a + d.minor, 0)).toBe(4000000); });
});
describe("only what was agreed counts as agreed", () => {
  it("a draft price is a quote", () => { const q = inr(item("A", deal(25000), {}, null)); expect(q).toMatchObject({ agreed: 0, left: 0 }); expect(q.quotes[0].minor).toBe(2500000); });
  it("a price that was changed after the yes waits for the next yes", () => expect(inr(item("A", deal(90000), {}, deal(40000))).agreed).toBe(4000000));
  it("a payment noted later counts against the agreed terms", () => { const p = pay(1000000); expect(inr(item("A", deal(40000, [{ ...p, state: "paid" }]), {}, deal(40000, [p])))).toMatchObject({ received: 1000000, left: 3000000 }); });
  it("orders", () => {
    const f = finances([item("A", deal(40000), { rate: 50000, orders: [order({ cost: 300000 }), order({ state: "sent", cost: 200000 }), order({ state: "declined", cost: 900000 }), order({ free: true, hours: 4 }), order({ state: "withdrawn", cost: 100 })] })], TODAY), q = f.purses[0];
    expect(q.extra.approved.map(x => x.minor)).toEqual([300000]); expect(q.extra.waiting.map(x => x.minor)).toEqual([200000]); expect([f.declined, f.hoursFree, f.worth.INR, f.asked]).toEqual([1, 4, 200000, 4]);
  });
  it("a cancelled project keeps only the money that came in", () => { const f = finances([item("A", deal(40000, [pay(1000000, { state: "paid" }), pay(3000000, { due: "2026-01-01" })]), { life: [{ id: "l", ts: 1, kind: "cancelled", why: "" }] })], TODAY); expect(f.purses[0]).toMatchObject({ agreed: 0, received: 1000000, left: 0, late: 0 }); expect(f.cancelled).toBe(1); });
});
describe("prices without a total", () => {
  it("a range or a rate is never turned into one number", () => { const f = finances([item("A", deal(0, [], { price: { kind: "range", minor: 4000000, max: 6000000, cur: "INR" } })), item("B", deal(0, [], { price: { kind: "hour", minor: 50000, cur: "INR" } })), item("C", { pays: [], costs: [], added: [] })], TODAY); expect(f.purses.reduce((a, q) => a + q.agreed, 0)).toBe(0); expect(f.open).toHaveLength(3); });
  it("hours that are known give a total", () => expect(inr(item("A", deal(0, [], { price: { kind: "hour", minor: 50000, cur: "INR", count: 10 } }))).agreed).toBe(500000));
});
describe("many projects", () => {
  it("never mixes currencies", () => { const f = finances([item("A", deal(40000)), item("B", { ...deal(0), price: { kind: "fixed", minor: 50000, cur: "USD" } })], TODAY); expect(f.purses.map(q => [q.cur, q.agreed])).toEqual([["INR", 4000000], ["USD", 50000]]); });
  it("a restored older version does not count twice", () => { const a = item("A", deal(40000)), b = { ...a, p: { ...a.p, id: "copy", updated: a.p.updated - 1, name: "A (version of 1 Dec)" } }; const f = finances([b, a], TODAY); expect(f.purses[0].agreed).toBe(4000000); expect(f.copies).toBe(1); });
  it("two projects of one client are one client", () => { const q = inr(item("Ramesh", deal(100, [pay(10000, { state: "paid" })])), item("ramesh ", deal(300, [pay(30000, { state: "paid" })])), item("B", deal(100, [pay(10000, { state: "paid" })]))); expect(q.clients[0]).toMatchObject({ name: "ramesh", received: 40000, share: 80 }); expect(q.clients).toHaveLength(2); });
  it("the lines always add up to the totals", () => { const q = inr(...Array.from({ length: 30 }, (_, i) => item("C" + (i % 7), deal(1000 + i * 37, [pay((500 + i) * 100, { state: i % 3 ? "paid" : "partial", got: i % 3 ? undefined : 12345, due: "2026-12-01" }), pay((500 + i * 36) * 100, { due: i % 2 ? "2026-12-02" : "2027-02-02" })])))); for (const k of ["agreed", "received", "left", "late"] as const) { expect(q.lines.reduce((a, l) => a + (l[k] ?? 0), 0)).toBe(q[k]); expect(q.clients.reduce((a, l) => a + l[k], 0)).toBe(q[k]); } expect(q.agreed).toBe(q.received + q.left); expect(q.dues.reduce((a, d) => a + d.minor, 0)).toBe(q.left); });
  it("nothing at all", () => expect(finances([], TODAY).purses).toEqual([]));
});
it("months, and money without a date", () => { const m = months([{ id: "1", client: "A", title: "", minor: 100, on: "2026-12-05" }, { id: "1", client: "A", title: "", minor: 50, on: "2026-10-31" }, { id: "1", client: "A", title: "", minor: 999 }], 6, TODAY); expect(m.map(x => x.minor)).toEqual([0, 0, 0, 50, 0, 100]); expect(m[0].label).toBe("Jul"); });
it("percents make 100", () => { for (const x of [[1, 1, 1], [5, 3, 2, 7, 1, 1, 1], [1, 999]]) expect(percents(x).reduce((a, b) => a + b, 0)).toBe(100); expect(percents([0, 0])).toEqual([0, 0]); });

describe("numbers that used to disagree", () => {
  const paid = (m: number, more: Partial<Pay> = {}) => pay(m, { state: "paid", on: "2026-12-01", ...more });
  it("an older version that was brought back never replaces the project itself", () => {
    const p = pay(800000), now = item("Ramesh", deal(40000, [paid(1500000), { ...p, state: "paid", on: "2026-12-10" }]));
    const old: Item = { ...now, p: { ...now.p, id: "older", name: "Ramesh (version of 1 Dec)", updated: now.p.updated + 1000, book: { ...now.p.book!, copy: now.p.id, deal: deal(40000, [now.p.book!.deal.pays[0], p]) } } };
    for (const list of [[now, old], [old, now]]) { expect(inr(...list).received).toBe(2300000); expect(finances(list, TODAY).copies).toBe(1); }
    expect(inr({ ...old, p: { ...old.p, name: "A new name" } }, now).received).toBe(2300000); expect(inr(old).received).toBe(1500000);
  });
  it("the late sum and the list say the same", () => {
    const q = inr(item("A", deal(40000, [pay(2500000, { due: "2027-02-01" }), pay(1500000, { due: "2026-12-01" }), paid(2500000)])));
    expect(q).toMatchObject({ received: 2500000, left: 1500000, late: 1500000, loose: 2500000 }); expect(q.dues.map(d => [d.minor, d.late])).toEqual([[1500000, true]]);
  });
  it("approved extra work is not the same as paid extra work", () => {
    const a = order({ cost: 800000 }), b = order({ cost: 1200000 }), q = inr(item("A", deal(60000, [paid(800000, { order: a.id }), pay(1200000, { order: b.id })]), { orders: [a, b] }));
    expect(q.extra.approved.map(x => [x.minor, x.got])).toEqual([[800000, 800000], [1200000, 0]]);
  });
  it("an offer that was not sent waits for nobody", () => { const q = inr(item("A", deal(100), { orders: [order({ state: "draft", cost: 100 }), order({ state: "sent", cost: 200 })] })); expect([q.extra.unsent, q.extra.waiting].map(x => x.map(o => o.minor))).toEqual([[100], [200]]); });
  it("free work belongs to its own currency", () => { const f = finances([item("A", deal(100), { orders: [order({ free: true, hours: 5 })] }), item("D", { ...deal(0), price: { kind: "fixed", minor: 100, cur: "USD" } })], TODAY); expect(f.purses.map(q => [q.cur, q.hoursFree, q.free.length])).toEqual([["INR", 5, 1], ["USD", 0, 0]]); });
  it("money that came in two times stays in two months", () => { const q = inr(item("A", deal(25000, [paid(2500000, { got: 2500000, on: "2026-12-20", parts: [{ minor: 500000, on: "2026-11-30" }] })]))), m = months(q.receipts, 6, TODAY); expect(m.slice(-2).map(x => x.minor)).toEqual([500000, 2000000]); expect(q.received).toBe(2500000); });
  it("a payment on a day that has not come is named, and not counted", () => { const q = inr(item("A", deal(100, [paid(10000, { on: "2027-02-10" })]))); expect(q).toMatchObject({ ahead: 10000, received: 0, left: 10000, receipts: [] }); });
  it("extra work that is not charged or paid back is not expected any more", () => {
    for (const state of ["waived", "refunded"] as const) { const a = order({ cost: 1200000 }), q = inr(item("A", deal(75000, [paid(7500000), pay(1200000, { order: a.id, state })]), { orders: [a] })); expect(q.extra.approved).toEqual([expect.objectContaining({ minor: 1200000, got: 0, off: 1200000 })]); expect(q.dues).toEqual([]); }
  });
  it("reminders know when open payments ask for more than is owed", () => {
    const d = deal(40000, [pay(2500000, { due: "2027-02-01" }), pay(1500000, { due: "2026-12-01" }), paid(2500000)]); expect(paySum(d, TODAY)).toMatchObject({ left: 1500000, loose: 2500000 }); expect(paySum(deal(40000, [pay(2500000), paid(1500000)]), TODAY).loose).toBe(0);
  });
  it("three arrivals stay in three months", () => { const q = inr(item("A", deal(25000, [pay(2500000, { state: "partial", got: 1200000, on: "2026-11-10", parts: [{ minor: 500000, on: "2026-10-10" }] })]))); expect(months(q.receipts, 3, TODAY).map(m => m.minor)).toEqual([500000, 700000, 0]); });
});
