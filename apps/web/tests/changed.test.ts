import { describe, expect, it } from "vitest";
import { analyze } from "../src/analyze";
import { when } from "../src/approval/links";
import { clientText, parseChat } from "../src/chat";
import { contextOf } from "../src/when";

/** From the QA report of 25 December 2026: a client who changes their mind in a later message. */
const read = (...l: string[]) => { const c = parseChat(l.map((x, i) => `${15 + i}/01/2027, 10:0${i} am - Ramesh: ${x}`).join("\n")), ct = clientText(c, { me: "Ali" }); return analyze(ct.text, ct.text.length, undefined, contextOf(c, ct.spans, ct.doubts)); };
const budget = (...l: string[]) => read(...l).reqs.filter(r => r.weightKey === "budget" && r.status !== "Missing").map(r => `${r.status}: ${r.text}`);
const goal = (...l: string[]) => { const a = read(...l); return a.reqs.filter(r => r.category === "objective").map(r => r.text.toLowerCase())[0] + " / " + a.projectType; };

describe("a new budget", () => {
  it.each([["budget 35000 kar do"], ["Budget 35000 kar dijiye, blog nahi chahiye"], ["ok we can increase to 35000"], ["budget 35000 cheyandi"], ["We can raise it to 35000."], ["make the budget 35000"]])("30000, then “%s”", m => expect(budget("need a website, budget 30000", m)).toEqual(["Confirmed: Budget: 35000"]));
  it.each([["25000 mein kar do"], ["can you do it in 25000?"]])("an offer is not a new budget: %s", m => expect(budget("need a website, budget 30000", m)).not.toContain("Confirmed: Budget: 25000"));
  it("seats are still seats", () => expect(budget("need a website, budget 30000", "we can increase to 450 seats")).toEqual(["Confirmed: Budget: 30000"]));
});
describe("another kind of work", () => {
  it.each([["website nahi, android app chahiye"], ["Actually not a website, I need an android app"], ["Instead of a website please make a mobile app"], ["website vaddu, app kavali"]])("website, then “%s”", m => expect(goal("need a website", m)).toMatch(/objective: .*app \/ app$/));
  it.each([["website nahi khul rahi, app bhi dekh lo"], ["Not just a website, I also want an app"], ["Our old app is slow"]])("still a website: %s", m => expect(goal("need a website", m)).toMatch(/objective: website/));
});
it("the time of an approval names its time zone", () => expect(when("2027-01-15T10:00:00Z")).toMatch(/(?:am|pm) \S+/i));
