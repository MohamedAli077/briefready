import { describe, expect, it } from "vitest";
import { analyze } from "../src/analyze";
import { parseChat } from "../src/chat";
import { thing } from "../src/details";
import { linesOf, readMoney } from "../src/deal/talk";
import { sortRequest } from "../src/deal/work";

/** Real mistakes found by the 20 fresh chats (eval/chats/fresh.FIRST-RUN.md), written again with other words. */
const money = (...l: string[]) => readMoney(linesOf({ msgs: parseChat(l.map((x, i) => `15/01/2027, 10:${String(i).padStart(2, "0")} am - ${x}`).join("\n")), me: "Ali" }, []));
const row = (t: string, key: string) => analyze(t).reqs.filter(r => r.weightKey === key).map(r => `${r.status}: ${r.text}`);

describe("Bugs found by the fresh chats", () => {
  it("a yes that repeats the price is a yes to the price, not a budget", () => {
    const c = money("Ravi: Need a logo", "Ali: It will cost ₹9,000", "Ravi: Okay, confirmed for ₹9,000");
    expect(c.agreed?.money.minor).toBe(9000_00); expect(c.budget).toBeUndefined();
  });
  it("another amount, a question or a doubt is not a yes", () => {
    for (const t of ["Okay, ₹7,000", "₹9,000 ok?", "₹9,000 is not okay", "Okay but ₹9,000 is too much", "₹9,000 final kar do, pehle sample dikhao"]) expect(money("Ravi: Need a logo", "Ali: It will cost ₹9,000", "Ravi: " + t).agreed, t).toBeUndefined();
  });
  it("a price without the currency sign", () => expect(money("Ravi: Logo kavali", "Ali: 8,000 avutundi").quote?.minor).toBe(8000_00));
  it("names of pages count as pages, and must match the number", () => {
    expect(row("We want a website with Home, Classes, Gallery and Contact.", "pages")).toEqual(["Confirmed: 4 named pages"]);
    const a = analyze("Website with 3 pages please. Home, About, Rooms, Gallery and Contact."); expect(a.reqs.find(r => /does not match/.test(r.text))?.status).toBe("Unclear");
    expect(a.reqs.some(r => r.weightKey === "pages" && r.status === "Confirmed")).toBe(false);
    expect(row("Website for Ravi, Meena, Suresh and Priya.", "pages").join()).not.toMatch(/Confirmed/);
  });
  it("one simple page", () => expect(row("I need a website, one simple page.", "pages")).toEqual(["Confirmed: Page count: 1"]));
  it("the day of the wedding is not the last date", () => { const a = analyze("Website please. The wedding is on 20 March 2027. It must be ready by 5 March 2027."); expect(a.reqs.filter(r => /Delivery date|different dates/.test(r.text)).map(r => r.text)).toEqual(["Delivery date: 5 March 2027"]); });
  it("only cash on delivery means no online payment", () => { expect(row("Online store chahiye. Sirf cash on delivery.", "pay")).toEqual(["Confirmed: Excluded: online payments"]); expect(row("Online store. Online payments and cash on delivery.", "pay").join()).not.toMatch(/Excluded/); });
  const reqs = analyze("Edit 4 reels for my cafe. Website with 5 pages and online payments.").reqs;
  it("the thing before the verb, as in Hindi", () => expect(sortRequest(reqs, "Gift card ka option bhi add karo.", "website").map(f => f.label)).toEqual(["Extra request: Gift card"]));
  it("one more of something agreed is still extra", () => expect(sortRequest(reqs, "Please add one more reel for Diwali.", "video").map(f => f.kind)).toEqual(["new"]));
  it("names the thing the client sends", () => { expect(["send the logo and photos", "Logo aur images main bhej dunga", "product images", "All text"].map(thing)).toEqual(["the logo and photos", "Logo aur images", "product images", "All text"]); });
});
