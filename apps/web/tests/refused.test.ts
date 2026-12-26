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

const open = (t: string, k: string) => analyze(SITE + t).reqs.filter(r => r.weightKey === k && r.status !== "Missing").map(r => `${r.status}: ${r.text.replace(/\.$/, "")}`);
describe("one thing instead of another", () => {
  test.each<[string, string, string]>([
    ["Our budget is ₹65,000 instead of ₹40,000.", "budget", "Budget: ₹65,000"], ["Budget is ₹85,000 instead of ₹55,000.", "budget", "Budget: ₹85,000"], ["Instead of ₹40,000, our budget is ₹65,000.", "budget", "Budget: ₹65,000"], ["Let's make the budget 65k rather than 40k.", "budget", "Budget: 65k"], ["Budget ₹55,000 ki jagah ₹65,000 kar do.", "budget", "Budget: ₹65,000"], ["बजट ₹55,000 की जगह ₹65,000 है।", "budget", "Budget: ₹65,000"], ["బడ్జెట్ ₹55,000 బదులు ₹65,000.", "budget", "Budget: ₹65,000"],
    ["Launch on 24 May instead of 10 May.", "deadline", "Delivery date: 24 May"], ["Please deliver by 5 July instead of 8 July.", "deadline", "Delivery date: 5 July"], ["Deliver on 20 June rather than 5 June.", "deadline", "Delivery date: 20 June"], ["10 May ki jagah 24 May ko launch karo.", "deadline", "Delivery date: 24 May"], ["5 June won't work, make it 12 June.", "deadline", "Delivery date: 12 June"],
  ])("%s", (t, k, want) => { expect(open(t, k)).toEqual(["Confirmed: " + want]); const f = sortRequest(base, t, "website"); expect(f.map(x => `${x.kind}: ${x.label.replace(/\.$/, "")}`)).toEqual(["changed: " + want]); });
  test("a blog that is replaced is not wanted", () => { const x = texts("Add a gallery instead of a blog."); expect(x).toContain("Excluded: blog"); expect(x).not.toContain("Blog"); });
});
describe("other ways to say no", () => {
  test.each<[string, string, string]>([
    ["₹60,000 won't work for us.", "budget", "Price turned down: ₹60,000"], ["₹50,000 is out of the question.", "budget", "Price turned down: ₹50,000"], ["I wish I had ₹70,000 to spend.", "budget", "Not the budget: ₹70,000"], ["₹60,000 kudaradu andi.", "budget", "Price turned down: ₹60,000"],
    ["We decided against launching on 15 May.", "deadline", "Date turned down: 15 May"], ["Avoid launching on 8 July.", "deadline", "Date turned down: 8 July"], ["5 June does not work for us.", "deadline", "Date turned down: 5 June"],
  ])("%s", (t, k, want) => { expect(open(t, k)).toEqual(["Unclear: " + want]); expect(sortRequest(base, t, "website").map(f => `${f.kind}: ${f.label}`)).toEqual(["unclear: " + want]); });
});
describe("a budget or a day with a condition", () => {
  test.each<[string, string, string]>([
    ["Budget ₹40,000 unless my boss says no.", "budget", "unless my boss says no"], ["Budget is ₹40,000 if my partner agrees.", "budget", "if my partner agrees"], ["Agar boss haan bole toh budget ₹40,000 hai.", "budget", "Agar boss haan bole toh"], ["Boss oppukunte budget ₹40,000.", "budget", "Boss oppukunte"],
    ["Launch on 10 May only if legal approves.", "deadline", "only if legal approves"], ["We need delivery by 20 May unless the supplier is delayed.", "deadline", "unless the supplier is delayed"], ["If legal approves, launch on 10 May.", "deadline", "If legal approves"], ["Launch on 10 May if the payment clears.", "deadline", "if the payment clears"],
  ])("%s", (t, k, cond) => { const r = analyze(SITE + t).reqs.find(x => x.weightKey === k)!; expect(r.status).toBe("Unclear"); expect(r.why).toContain(cond); expect(sortRequest(base, t, "website").map(f => f.kind)).toEqual(["unclear"]); });
  test.each(["Budget is ₹40,000 if that helps.", "If you have any questions call me, budget is ₹40,000.", "I will pay ₹40,000 once the site is ready.", "Budget is ₹40,000 and add a chat only if it is free.", "Do not go against our budget of ₹40,000."])("no condition: %s", t => expect(open(t, "budget")).toEqual(["Confirmed: Budget: ₹40,000"]));
  test("paying you is not a payment feature", () => { for (const t of ["Launch on 10 May if the payment clears.", "Once the payment clears, launch the site on 10 May."]) { expect(texts(t)).not.toContain("Online payments"); expect(sortRequest(base, t, "website").some(f => f.kind === "new")).toBe(false); } expect(texts("Launch on 10 May and add online payments.")).toContain("Online payments"); });
});
test("three things after one no", () => {
  expect(texts("Don't include a blog, gallery or contact form.")).toEqual(expect.arrayContaining(["Excluded: blog", "Excluded: gallery", "Excluded: contact form"]));
  expect(texts("Do not add login, a blog or a gallery.")).toEqual(expect.arrayContaining(["Excluded: blog", "Excluded: gallery"]));
  expect(texts("We need a gallery, a map and reviews. No blog.")).not.toContain("Excluded: gallery");
});
