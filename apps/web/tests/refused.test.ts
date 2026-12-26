import { describe, expect, test } from "vitest";
import { analyze } from "../src/analyze";
import { sortRequest } from "../src/deal/work";
import { turnedDown } from "../src/refused";

const SITE = "I need a website. ";
const key = (t: string, k: string) => analyze(SITE + t).reqs.filter(r => r.weightKey === k && r.status !== "Missing").map(r => `${r.status}: ${r.text.replace(/\.$/, "")}`);
const texts = (t: string) => analyze(SITE + t).reqs.map(r => r.text);
const base = analyze("I need a website with 5 pages, a blog and online booking. Budget ₹40,000. Delivery by 20 January 2027.").reqs;

describe("an amount that is not agreed is never the confirmed budget", () => {
  test.each<[string, string]>([
    ["₹30,000 is too high for me.", "Price turned down: ₹30,000"], ["30k is too much for us.", "Price turned down: 30k"], ["We can't afford ₹30,000.", "Price turned down: ₹30,000"], ["₹30,000 बहुत ज्यादा है।", "Price turned down: ₹30,000"], ["₹30,000 చాలా ఎక్కువ.", "Price turned down: ₹30,000"], ["₹30,000 bahut zyada hai.", "Price turned down: ₹30,000"],
    ["My budget was ₹25,000 last year.", "Old amount: ₹25,000"], ["Pichle saal budget 25000 tha.", "Old amount: 25000"], ["The budget is not ₹50,000.", "Not the budget: ₹50,000"], ["I never said the budget is ₹50,000.", "Not the budget: ₹50,000"],
    ["My cofounder suggested a budget of ₹70,000 but I haven't agreed yet.", "Budget: ₹70,000"],
  ])("%s", (t, want) => { expect(key(t, "budget")).toEqual(["Unclear: " + want]); expect(sortRequest(base, t, "website").filter(f => f.kind === "changed")).toEqual([]); expect(sortRequest(base, t, "website").map(f => f.kind)).toContain("unclear"); });
  test.each<[string, string]>([
    ["₹30,000 is too high for me. My budget is ₹20,000.", "₹20,000"], ["The budget is not ₹50,000, it is ₹40,000.", "₹40,000"], ["Our budget was ₹25,000, now it is ₹30,000.", "₹30,000"], ["Budget is ₹30,000, not more.", "₹30,000"], ["We can't go above ₹30,000.", "₹30,000"], ["Budget ₹30,000, the logo is not final.", "₹30,000"], ["I told you my budget was ₹30,000.", "₹30,000"], ["Budget is ₹30,000 but I am not sure about the colours.", "₹30,000"],
  ])("still clear: %s", (t, want) => expect(key(t, "budget")).toEqual(["Confirmed: Budget: " + want]));
});

describe("a day that is not agreed is never the confirmed delivery date", () => {
  test.each<[string, string]>([
    ["Please do not launch on 11 May.", "Date turned down: 11 May"], ["We cannot deliver by 12 December.", "Date turned down: 12 December"], ["We never agreed to deliver on 15 June.", "Date not agreed: 15 June"], ["The delivery date was 15 May, but we can’t do that anymore.", "Date that no longer holds: 15 May"], ["The last designer promised delivery by 20 July.", "Somebody else’s date: 20 July"],
    ["11 May ko launch mat karna.", "Date turned down: 11 May"], ["May 11 na launch cheyyakandi.", "Date turned down: May 11"], ["11 मई को लॉन्च मत करना।", "Date turned down: 11 मई"], ["మే 11 న లాంచ్ చేయకండి.", "Date turned down: మే 11"],
  ])("%s", (t, want) => { expect(key(t, "deadline")).toEqual(["Unclear: " + want]); expect(sortRequest(base, t, "website").filter(f => f.kind === "changed")).toEqual([]); });
  test.each<[string, string]>([
    ["Not 11 May, deliver by 20 May.", "20 May"], ["11 May ko nahi chahiye, 20 May tak chahiye.", "20 May"], ["The delivery date was 15 May, now it is 25 May.", "25 May"], ["Please don't be late, deliver by 20 May.", "20 May"], ["Please launch by 11 May. Do not add a blog.", "11 May"], ["Do not add a blog and launch by 11 May.", "11 May"], ["Don't miss the date, launch by 11 May.", "11 May"], ["Do not deliver later than 20 May.", "20 May"], ["20 May tak de dena, blog nahi chahiye.", "20 May"],
  ])("still clear: %s", (t, want) => expect(key(t, "deadline")).toEqual(["Confirmed: Delivery date: " + want]));
});

describe("one no for several things", () => {
  test.each<[string, string[], string[]]>([
    ["Do not add a blog or a contact form.", ["Excluded: blog", "Excluded: contact form"], ["Blog", "Contact form"]], ["No blog, contact form or login.", ["Excluded: blog", "Excluded: contact form", "Excluded: user accounts"], ["User accounts"]], ["Blog aur contact form nahi chahiye.", ["Excluded: blog", "Excluded: contact form"], ["Blog"]], ["Blog mariyu login vaddu.", ["Excluded: blog", "Excluded: user accounts"], ["Blog"]], ["ब्लॉग और लॉगिन नहीं चाहिए।", ["Excluded: blog", "Excluded: user accounts"], ["Blog"]], ["గ్యాలరీ మరియు బ్లాగ్ వద్దు.", ["Excluded: gallery", "Excluded: blog"], ["Gallery", "Blog"]],
    ["Do not remove the blog or the contact form.", ["Blog", "Contact form"], ["Excluded: blog", "Excluded: contact form"]], ["Don't add a blog, but add a contact form.", ["Excluded: blog", "Contact form"], ["Excluded: contact form"]], ["No blog. A contact form or a login page is needed.", ["Excluded: blog", "Contact form", "User accounts"], []], ["No blog and please add a contact form.", ["Excluded: blog", "Contact form"], []], ["Gallery chahiye aur blog nahi chahiye.", ["Gallery", "Excluded: blog"], ["Excluded: gallery"]],
  ])("%s", (t, want, not) => { const got = texts(t); for (const w of want) expect(got).toContain(w); for (const w of not) expect(got).not.toContain(w); });
});

test("wishes with a condition stay visible in the first reading", () => {
  for (const t of ["Agar extra paisa nahi lagega toh chat widget laga dena.", "అదనపు ఖర్చు లేకపోతేనే చాట్ సదుపాయం పెట్టండి."]) expect(analyze(SITE + t).reqs.filter(r => /^Only if: /.test(r.text)).map(r => r.status)).toEqual(["Unclear"]);
  expect(texts("Ippudu login vaddu, catalogue matram kavali.")).toEqual(expect.arrayContaining(["Excluded: user accounts", "Product catalogue"]));
});
test("the AI's answer goes through the same check", () => {
  const t = SITE + "Please do not launch on 11 May. ₹30,000 is too high for me.", at = (q: string) => ({ start: t.indexOf(q), end: t.indexOf(q) + q.length, evidence: q });
  expect(turnedDown({ text: "Launch on 11 May", status: "Confirmed", why: "", weightKey: "deadline", ...at("Please do not launch on 11 May") }, t)).toMatchObject({ status: "Unclear", text: "Date turned down: 11 May" });
  expect(turnedDown({ text: "Budget is ₹30,000", status: "Confirmed", why: "", weightKey: "budget", ...at("₹30,000") }, t)).toMatchObject({ status: "Unclear" });
});
