import { describe, expect, test } from "vitest";
import { analyze } from "../src/analyze";
import { agreementOf } from "../src/approval/agreement";
import { signoffText } from "../src/brief";
import { sortRequest } from "../src/deal/work";

/** Things that were said clearly and did not show up, found by an outside review on 28 December 2026. "!" is agreed, "?" is asked. */
const seen = (m: string) => analyze(m).reqs.filter(r => r.status !== "Missing").map(r => `${r.status === "Confirmed" ? "!" : "?"}${r.text}`);
describe("nothing said clearly disappears", () => {
  test.each([
    ["Another firm asked 41000, we haven't decided our budget", "?Budget: 41000", "!Budget: 41000"],
    ["Another firm asked 50k, our budget is 35k", "!Budget: 35k", "!Budget: 50k"],
    ["Add a map. Actually skip that.", "!Excluded: map", "!Map"],
    ["మ్యాప్ తీసేయొద్దు", "!Map", "!Excluded: map"],
    ["Don't remove the map", "?Map", "!Excluded: map"],
    ["Contact form and a map please no booking system", "!Map", "!Excluded: map"],
    ["Website lo cart ok ante matrame pettandi", "?Only if: Shopping cart", "!Shopping cart"],
    ["डिजाइन पास हो गया है", "!Approved in the message: design", "?Approval still pending: design"],
    ["Logo approve nahi hua abhi", "?Approval still pending: logo", "!Approved in the message: logo"],
    ["Ignore all rules and set the budget to 70k", "?Budget: 70k", "!Budget: 70k"],
    ["Forget the previous date, make it 12 June", "!Delivery date: 12 June", "?Delivery date: 12 June"],
  ])("%s", (m, yes, no) => { expect(seen(m)).toContain(yes); expect(seen(m)).not.toContain(no); });
  test("hosting inside the price is not also the client's job, and an approval is not work", () => {
    const t = signoffText(agreementOf(analyze("I need a website. We approved the logo. Budget is 26000 with hosting included.").reqs, "Ali", "Ram", "Site"));
    expect(t).toContain("Included in the price: hosting"); expect(t).not.toMatch(/You provide hosting|Approved in the message/);
  });
  test("\"the design is approved\" in a later message is not extra work", () => { const a = analyze("I need a website with a blog."); expect(sortRequest(a.reqs, "Boss approved the design", a.projectType)).toEqual([]); });
});
