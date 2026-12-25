import { describe, expect, it } from "vitest";
import { agreementOf } from "../src/approval/agreement";
import { compareRows } from "../src/deal/Compare";
import { active, addVersion, newBook, type Book, type Order } from "../src/deal/book";
import { missing, offerStop, propose, settle, type Draft } from "../src/deal/orders";
import { between, dayOf, newDay, oneWay, plusDays, realDay, spanOf, timeStop, timeText, twoTimes } from "../src/deal/schedule";
import { workReply, type Finding } from "../src/deal/work";
import { relative } from "../src/when";

const OLD = "20 January 2027", who = { from: "Asha", who: "Ramesh", project: "Shop" };
const start = (date = OLD): Book => addVersion(newBook(), { id: "v1", at: "x", ts: 1, method: "link", reqs: [], deal: newBook().deal, agreement: { ...agreementOf([], "Asha", "Ramesh", "Shop", newBook().deal), date }, what: "v1" });
const D = (m: Partial<Draft>): Draft => ({ free: true, working: false, ...m });
const offer = (m: Partial<Draft>, b = start(), id = "o1") => propose(b, [], "", D(m), who, {}, id);
const change = (m: Partial<Draft>, b = start()) => offer(m, b).next!.agreement.change!;
const row = (m: Partial<Draft>, b = start()) => { const o = offer(m, b); return compareRows(active(b)!.agreement!, o.next!.agreement)[1].slice(1, 5); };

describe("a moved delivery date", () => {
  it.each([
    ["1. five calendar days", { days: 5 }, "25 January 2027", 5, false, "+5 days"],
    ["2. five working days", { days: 5, working: true }, "27 January 2027", 5, true, "+5 working days"],
    ["3. five days, then another date", { days: 5, date: "2027-01-30" }, "30 January 2027", 10, false, "+10 days"],
    ["3b. working days, then another date", { days: 5, working: true, date: "2027-01-30" }, "30 January 2027", 10, false, "+10 days"],
    ["7. zero days", { days: 0 }, OLD, 0, false, "Same date"],
    ["7b. zero days, then a date", { days: 0, date: "2027-01-22" }, "22 January 2027", 2, false, "+2 days"],
    ["11. earlier than agreed", { date: "2027-01-15" }, "15 January 2027", -5, false, "−5 days"],
    ["16. a Saturday is a day like any other", { date: "2027-01-23" }, "23 January 2027", 3, false, "+3 days"],
    ["the same day chosen by hand", { date: "2027-01-20" }, OLD, 0, false, "Same date"],
    ["one day", { days: 1 }, "21 January 2027", 1, false, "+1 day"],
  ] as [string, Partial<Draft>, string, number, boolean, string][])("%s", (_, d, date, days, working, said) => {
    const c = change(d); expect([c.oldDate, c.newDate, c.days, c.working]).toEqual([OLD, date, days, working]); expect(row(d).slice(0, 3)).toEqual([OLD, date, said]);
  });
  it.each([["12.", "2027-01-30", 5, "2027-02-04"], ["13.", "2026-12-30", 5, "2027-01-04"], ["14.", "2028-02-28", 1, "2028-02-29"], ["15.", "2027-02-28", 1, "2027-03-01"]])("%s %s plus %i", (_, a, n, b) => { expect(plusDays(a, n)).toBe(b); expect(between(a, b)).toBe(n); });
  it("working days: any start day, any number, the same as counting one by one", () => {
    const slow = (s: string, n: number) => { let d = s; while (n > 0) { d = plusDays(d, 1); if (new Date(d + "T00:00:00").getDay() % 6) n--; } return d; };
    for (let i = 0; i < 14; i++) for (let n = 0; n < 23; n++) { const s = plusDays("2026-12-20", i); expect(plusDays(s, n, true)).toBe(slow(s, n)); }
  });
  it("4, 5, 6, 8, 9. a date and a number of days are never kept together", () => {
    expect(oneWay({ days: 5, working: true, date: "2027-01-30" })).toEqual({ days: undefined, working: false, date: "2027-01-30" });
    const both = { days: 5, working: true }; expect(oneWay(both)).toBe(both);
    expect(newDay({ days: 3 }, OLD)).toBe("2027-01-23"); expect(newDay({ days: 3, working: true }, OLD)).toBe("2027-01-25"); expect(newDay({ days: 3, working: false }, OLD)).toBe("2027-01-23");
    expect(missing(D({}), OLD)).toContain("extra time"); expect(newDay({}, OLD)).toBeUndefined();
  });
  it("10. without an exact agreed date nothing is made up", () => {
    for (const old of ["", "end of January", "around 20 January 2027", "20-25 January 2027", "20 January 2027 if the photos arrive", "20 January", "after 20 January 2027"]) {
      expect(dayOf(old), old).toBeUndefined(); expect(missing(D({ days: 5 }), old)).toContain("choose the new date"); expect(missing(D({ days: 0 }), old)).toBe("");
      const c = change({ days: 5, date: "2027-01-30" }, start(old)); expect([c.oldDate, c.newDate, c.days]).toEqual([old, "30 January 2027", 0]); expect(row({ date: "2027-01-30" }, start(old))[2]).toBe("New date");
    }
  });
  it("reads the agreed date also with an hour next to it", () => { for (const s of ["20 January 2027, 5 PM IST", "5 PM, 20 January 2027", "January 20, 2027", "20th Jan 2027", "2027-01-20"]) expect(dayOf(s), s).toBe("2027-01-20"); });
  it("17. the next change starts from the date that is in force now", () => {
    const b0 = start(), o = offer({ date: "2027-01-30" }, b0), b = settle({ ...b0, orders: [{ ...o, state: "sent" }] }, "o1", { status: "yes", at: "x", how: "link" }).book;
    expect(change({ days: 5 }, b)).toMatchObject({ oldDate: "30 January 2027", newDate: "4 February 2027", days: 5 }); expect(b.versions[0].agreement!.date).toBe(OLD);
  });
  it.each(["no", "withdrawn"])("18, 19. %s leaves the agreed date", how => {
    const b = start(), o = offer({ days: 5 }, b), after = settle({ ...b, orders: [{ ...o, state: how === "no" ? "sent" : "withdrawn" }] }, "o1", { status: how === "no" ? "no" : "yes", at: "x", how: "link" }).book;
    expect(after.versions).toEqual(b.versions); expect(active(after)!.agreement!.date).toBe(OLD);
  });
  it("20. a saved offer is the same after a reload", () => { const o = offer({ days: 5, working: true }); expect(JSON.parse(JSON.stringify(o)).next.agreement.change).toEqual(o.next!.agreement.change); expect(offerStop(start(), JSON.parse(JSON.stringify(o)))).toBe(""); });
  it("an offer for an older version is stopped", () => { const b0 = start(), first = offer({ days: 5 }, b0), other = offer({ days: 2 }, b0, "o2"), b = settle({ ...b0, orders: [first, { ...other, state: "sent" }] }, "o2", { status: "yes", at: "x", how: "link" }).book; expect(offerStop(b, first)).toContain("agreement changed"); });
  it("22. days and dates that cannot be right", () => {
    const t = Date.now();
    for (const days of [-5, 2.5, 1000, 1e9, 1e300, NaN, Infinity]) { expect(timeStop({ days }, OLD), String(days)).not.toBe(""); expect(newDay({ days, working: true }, OLD)).toBeUndefined(); expect(change({ days, working: true })).toMatchObject({ newDate: OLD, days: 0 }); }
    for (const date of ["0002-01-30", "2027-02-30", "20270-01-01", "x"]) { expect(realDay(date)).toBe(false); expect(timeStop({ date }, OLD)).toContain("Check the new date"); expect(change({ date }).newDate).toBe(OLD); }
    plusDays("2027-01-20", 1e9, true); expect(() => relative("Deliver within 999999999 working days", "2026-12-25")).not.toThrow(); expect(Date.now() - t).toBeLessThan(500);
  });
  it("23. an old offer with two different times has to be checked, and never shows both", () => {
    const o = offer({ days: 5 }), odd: Order = { ...o, days: 5, date: "2027-01-30", next: { ...o.next!, agreement: { ...o.next!.agreement, change: { ...o.next!.agreement.change!, newDate: "30 January 2027", days: 5 } } } };
    expect(twoTimes(odd, OLD)).toBe(true); expect(twoTimes(o, OLD)).toBe(false); expect(offerStop(start(), odd)).toContain("do not fit together");
    expect(compareRows(active(start())!.agreement!, odd.next!.agreement)[1][3]).toBe("+10 days"); expect(odd.next!.agreement.change!.days).toBe(5); // shown right, the record itself is not rewritten
  });
  it("a stated number of working days is shown only when it fits", () => {
    expect(spanOf({ days: 5, working: true, oldDate: OLD, newDate: "27 January 2027" })).toEqual({ way: "later", n: 5, working: true });
    expect(spanOf({ days: 5, working: true, oldDate: OLD, newDate: "30 January 2027" })).toEqual({ way: "later", n: 10, working: false });
  });
  it("the reply says the same", () => {
    const say = (m: Partial<Draft>, b = start()) => { const c = change(m, b); return workReply([{ kind: "new", label: "Dashboard", quote: "dashboard" } as Finding], { cost: "₹8,000", days: timeText(spanOf(c), c.newDate) }); };
    expect(say({ days: 5 })).toContain("Extra time: 5 days, new date 25 January 2027."); expect(say({ days: 5, date: "2027-01-30" })).toContain("Extra time: 10 days, new date 30 January 2027.");
    expect(say({ date: "2027-01-15" })).toContain("Extra time: none, new date 15 January 2027, 5 days earlier."); expect(say({ days: 0 })).toContain("Extra time: none."); expect(say({ date: "2027-01-30" }, start(""))).toContain("Extra time: new date 30 January 2027.");
  });
});
