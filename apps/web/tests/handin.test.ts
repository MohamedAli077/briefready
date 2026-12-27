import { describe, expect, it } from "vitest";
import { bookOf, newBook } from "../src/deal/book";
import { handPayload, saidBy, statusOf, takeHandin, verdicts } from "../src/deal/handin";
import { eventsOf } from "../src/deal/record";
import { known, say } from "../src/lang";
import { WORDS } from "../src/lang/words";

const items = [{ id: "R1", text: "Home page" }, { id: "R2", text: "Contact form" }], ts = +new Date("2027-01-20T10:00:00");
const book = () => ({ ...newBook(), deal: { ...newBook().deal, price: { kind: "fixed" as const, minor: 2000000, cur: "INR" } }, handins: [{ token: "t", key: "k", at: 1, items, state: "sent" as const }] });
const go = (status: string, parts?: string[], now = items, b = book()) => takeHandin(b, "t", { status, by: "Ramesh", note: status === "yes" ? undefined : "No form", parts, ts }, now);

describe("issue 11: a client accepts finished work", () => {
  it("everything", () => { const r = go("yes")!; expect(r.marks).toEqual({ R1: { state: "accepted", at: "2027-01-20", how: "link", by: "Ramesh" }, R2: { state: "accepted", at: "2027-01-20", how: "link", by: "Ramesh" } }); expect(r.book.handins[0]).toMatchObject({ state: "yes", by: "Ramesh", on: ts }); });
  it("a part, with something missing", () => { const r = go("partial", ["none:1", "ok:0"])!; expect(r.marks.R2).toMatchObject({ state: "changes", missing: true }); expect(r.marks.R1.state).toBe("accepted"); expect(r.book.log[0].text).toBe("Ramesh checked the finished work through the link. Accepted: Home page. Not there yet: Contact form. Note: “No form”"); });
  it("changes nothing about the agreement or the money", () => { const b = book(), r = go("yes", undefined, items, b)!; expect({ ...r.book, marks: 0, log: 0, handins: 0 }).toEqual({ ...b, marks: 0, log: 0, handins: 0 }); });
  it("counts once, and only for a link that is open", () => { const r = go("yes")!; expect(go("yes", undefined, items, r.book as ReturnType<typeof book>)).toBeUndefined(); expect(go("withdrawn")).toBeUndefined(); expect(takeHandin(book(), "other", { status: "yes", by: "x", ts }, items)).toBeUndefined(); });
  it("an item that was reworded after the link was made is not called accepted", () => { const r = go("yes", undefined, [{ id: "R1", text: "Home page with video" }, items[1]])!; expect(r.skipped).toEqual(["Home page"]); expect(r.marks).not.toHaveProperty("R1"); expect(r.book.log[0].text).toContain("Home page"); });
  it("needs an answer for every item", () => { expect(statusOf(["ok", undefined])).toBeUndefined(); expect(statusOf(["ok", "ok"])).toBe("yes"); expect(statusOf(["ok", "fix"])).toBe("partial"); expect(statusOf(["none", "fix"])).toBe("change"); expect(verdicts(2, "partial", ["ok:0", "fix:1"])).toEqual(["ok", "fix"]); });
  it("the client's own answer never looks like the freelancer's note", () => { expect(saidBy({ state: "accepted", at: "2027-01-20", how: "link", by: "Ramesh" }, "Ramesh")).toBe("Ramesh accepted this through the link, 20 January 2027"); expect(saidBy({ state: "accepted", at: "2027-01-20" }, "Ramesh")).toBe("You noted that Ramesh accepted this, 20 January 2027"); });
  it("the page gets the work and nothing else", () => expect(handPayload(items, " ", "Shop", "Ali", "hi")).toEqual({ delivery: { items: ["Home page", "Contact form"] }, project: "Shop", from: "Ali", lang: "hi", own: ["Home page", "Contact form"] }));
  it("a password in a project name or an item is hidden", () => expect(JSON.stringify(handPayload([{ id: "R1", text: "Login page, password: hunter22x" }], "", "Shop", "Ali", "en"))).not.toContain("hunter22x"));
  it("older projects open without it, and the record has it", () => { expect(bookOf({ ...newBook(), handins: undefined }).handins).toEqual([]); expect(eventsOf(go("yes")!.book).some(e => e.text.includes("checked the finished work") && e.source === "app")).toBe(true); });
  it("every new line exists in Hindi and Telugu", () => { for (const k of ["Finished work", "I accept it", "Needs a change", "Not there yet", "I accept all of this work", "You sent this work back", "Check the finished work"]) for (const l of ["hi", "te"] as const) expect(say(l, k)).not.toBe(k); expect(Object.values(WORDS).every(w => w.length === 2 && w[0].trim() && w[1].trim())).toBe(true); expect(known("Deliver: website", "te")).toBe("ఇవ్వాల్సింది: వెబ్‌సైట్"); expect(known("Extra: Blog", "hi")).toBe("अतिरिक्त: ब्लॉग"); expect(known("Delivery time: 5 PM IST", "hi")).toBe("देने का समय: 5 PM IST"); });
});
