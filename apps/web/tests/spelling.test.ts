import { describe, expect, it } from "vitest"; import { analyze } from "../src/analyze";
// Written before the fix, after a teammate's language report: the same word is typed in many ways on WhatsApp.
const pts = (t: string) => analyze(t).reqs.filter(r => r.category !== "objective" && r.status !== "Missing").map(r => `${r.status}: ${r.text}`);
const no = (t: string, topic: RegExp) => { const p = pts(t).filter(x => topic.test(x)); expect(p.length, t).toBeGreaterThan(0); for (const x of p) expect(x).toMatch(/Excluded/); };
describe("a no is a no in every spelling", () => {
  it.each(["nahi", "nahin", "nai", "nhi", "nhin", "nahii", "Nhi", "nakko", "nako"])("Hindi: %s", w => { no(`Website chahiye. Login ${w} chahiye`, /accounts?|log ?in/i); no(`Website chahiye. Blog ${w} chahiye.`, /blog/i); no(`Website chahiye. Payment gateway ${w} chahiye`, /pay/i); });
  it.each(["vaddu", "vaddhu", "vadhu", "oddu", "voddu", "voddhu", "akkarledu", "akkarledhu", "avasaram ledu", "avasaram ledhu"])("Telugu: %s", w => { no(`Website kavali. Login ${w}`, /accounts?|log ?in/i); no(`Website kavali. Blog ${w}.`, /blog/i); });
  it("both in a list", () => { no("Website chahiye. Blog aur login nhi chahiye", /blog/i); no("Website chahiye. Blog aur login nhi chahiye", /accounts?|log ?in/i); });
  it("wishes stay wishes", () => { for (const w of ["chahiye", "chaiye", "chahie", "chahye", "chaie"]) expect(pts(`Website ${w}. Login ${w}. Blog ${w}`).join()).toMatch(/Confirmed: User accounts.*Confirmed: Blog/); for (const w of ["kavali", "kavalii", "kaavaali", "kaavali", "kawali"]) expect(pts(`Website ${w}. Login ${w}. Blog ${w}`).join()).toMatch(/Confirmed: User accounts.*Confirmed: Blog/); });
  it("a bride is not a no", () => expect(pts("Wedding website kavali. Login for vara vadhu family").join()).not.toMatch(/Excluded/));
  it("keep it", () => { expect(pts("Website chahiye with blog. Blog remove nhi karna").join()).not.toMatch(/Excluded/); });
});
describe("payment refused as a feature, payment done as money", () => {
  it.each(["Website kavali. Payment option vaddu, payment already chesanu", "Website kavali. Payment option vaddu payment already chesanu", "Website chahiye. Payment option nhi chahiye, payment kar diya hai", "Website chahiye. Online payment nahi chahiye, advance payment ho gaya hai"])("%s", t => expect(pts(t).join()).not.toMatch(/Confirmed: Online payments/));
  it("a payment that is wanted stays", () => { for (const t of ["Website kavali. Online payment kavali, advance payment already chesanu", "Website chahiye with payment gateway. Payment kar diya hai"]) expect(pts(t).join()).toMatch(/Confirmed: Online payments/); });
});
describe("asking for a lower price is not an agreed budget", () => {
  it.each(["40k bola tha lekin 35k mein ho jayega kya?", "40k bola tha lekin 35 mein ho jayega kya?", "Aapne 40k bola tha, 35k mein kar do", "You said 40k, can you do it for 35k?", "40k annaru kani 35k ki chestara?", "40k chepparu, 35k lo chestara?", "Budget 40k hai, 35k mein ho jayega kya?", "Budget 40k. My budget is not final yet", "Website for 40k. Budget not finalized", "40k mein ho payega kya?", "40k mein kar do"])("%s", t => { const p = pts("Website chahiye. " + t).filter(x => /budget|price/i.test(x)); expect(p.length).toBeGreaterThan(0); for (const x of p) expect(x).toMatch(/^Unclear/); });
  it.each([["Budget 40k. Can you do the logo for 5k?", "40k"], ["Budget 40k hai", "40k"], ["Budget is 40k and the logo is not final yet", "40k"], ["Mera budget 40k hai, photos 35 hain", "40k"]])("%s", (t, a) => expect(pts("Website chahiye. " + t).filter(x => /^Confirmed: Budget/.test(x))).toEqual(["Confirmed: Budget: " + a]));
});
describe("found while trying new sentences after the fix", () => {
  const all = (t: string) => pts(t).join(" | ");
  it("remove nhi karna keeps it, and other ways to say no", () => {
    for (const w of ["nhi", "nahi"]) expect(all(`Website chahiye with blog. Blog ${w} hatana`)).toBe("Confirmed: Blog");
    no("Website chahiye login ke saath, blog ka koi kaam nhi", /blog/i); no("Website kavali. Online booking kavalandi, payment online vaddhu, shop lo istaru", /pay/i);
    no("Nhi chahiye login. Website chahiye", /account|login/i); no("Vaddu blog. Login kavali. Website", /blog/i);
    expect(all("Website chahiye. Blog nahi chahiye, login chahiye")).toMatch(/Confirmed: User accounts/);
    expect(all("Website for Vadhu Boutique, with login and blog")).toBe("Confirmed: User accounts | Confirmed: Blog");
  });
  it("prices in Hindi and Telugu letters", () => {
    expect(all("వెబ్‌సైట్ కావాలి. మీరు 40000 చెప్పారు, 35000 కి చేస్తారా?")).toBe("Unclear: Budget: 35000"); expect(all("वेबसाइट चाहिए। आपने 40000 बोला था, 35000 में हो जाएगा?")).toBe("Unclear: Budget: 35000");
    expect(all("Website kavali. 30k annaru kada, 25k ki final cheyandi")).toBe("Unclear: Budget: 25k");
  });
  it("an old amount, two prices, and a budget for something else", () => {
    expect(all("Website chahiye. Budget 40k tha pehle, ab 35k hai")).toBe("Confirmed: Budget: 35k"); expect(all("Website kavali. Mundu budget 40k undedi, ippudu 35k")).toBe("Confirmed: Budget: 35k");
    expect(all("Website for 40k please. Logo for 20k, can you do it?")).toBe("Unclear: Budget: 40k for the website, 20k for the logo"); expect(all("I need a website. My budget is 40k but the budget for ads is not final")).toBe("Confirmed: Budget: 40k");
    expect(all("Maine 40k bola tha, wahi final hai. Website chahiye")).toBe("Confirmed: Budget: 40k"); expect(all("Website chahiye. 5000 products me kar do")).not.toMatch(/Budget/);
  });
});
