import { describe, expect, it } from "vitest";
import { EXAMPLE_EXTRA, exampleProject, isExample } from "../src/demo";
import { delayOf } from "../src/deal/waits";
import { eventsOf, recordText } from "../src/deal/record";
import { sortRequest } from "../src/deal/work";
import { iso } from "../src/deal/book";

// It has to work on any day a judge opens it, also across a month or a year end.
for (const d of [new Date(2026, 11, 28), new Date(2027, 0, 3), new Date(2027, 2, 1), new Date(2028, 1, 29)]) describe("The made-up project on " + d.toDateString(), () => {
  const p = exampleProject(d), text = p.reqs!.filter(r => r.status === "Confirmed").map(r => r.text).join(" | "), a = p.signed!.agreement!;
  it("reads the chat the way the story says", () => {
    expect(isExample(p.id)).toBe(true);
    expect(text).toMatch(/Page count: 5/); expect(text).toMatch(/Online payments/); expect(text).toMatch(/Later: User accounts/);
    expect(p.reqs!.find(r => r.weightKey === "budget")!.text).toMatch(/25/);
    expect(p.reqs!.filter(r => /^Later/.test(r.text)).map(r => r.text)).toEqual(["Later: User accounts"]);
    expect(a.assumed.some(x => /hosting/i.test(x.label))).toBe(false);
    expect(a.price).toContain("20,000"); expect(a.date).toBeTruthy();
  });
  it("the late photos cost twelve days", () => expect(delayOf(p.book!.waits, a.date, iso(d)).days).toBe(12));
  it("sorts the new message: a dashboard is extra work, the button is a possible bug", () => {
    const fs = sortRequest(p.signed!.reqs, EXAMPLE_EXTRA, "ecommerce", { n: 2, used: 0 });
    expect(fs.map(f => f.kind)).toEqual(["new", "unclear", "defect"]);
    expect(fs[0].label).toBe("Admin dashboard"); expect(fs[1].label).toBe("Asks for the same price");
  });
  it("the record is in order and says which dates were typed", () => {
    const ev = eventsOf(p.book!, p.raw), t = recordText(p.name, "Sunita", p.book!, p.raw);
    expect(ev.map(e => e.ts)).toEqual([...ev.map(e => e.ts)].sort((x, y) => x - y));
    expect(ev[0].text).toMatch(/First message/); expect(t).toContain("Example: clothing shop"); expect(t).toContain("date typed by the freelancer"); expect(t).toContain("not a legal document");
  });
});
