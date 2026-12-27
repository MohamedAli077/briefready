import { describe, expect, it } from "vitest";
import { analyze, questionsFor, weightItems } from "../src/analyze";
import { agreementOf } from "../src/approval/agreement";
import { signoffText } from "../src/brief";
import { mergeAi } from "../src/merge";
import type { Requirement } from "../src/types";

const read = (t: string) => { const r = analyze(t, t.length); return { ...r, qs: questionsFor(r.reqs, r.projectType).map(q => q.text) }; };
const budget = (t: string) => read(t).reqs.filter(r => r.weightKey === "budget" && r.status !== "Missing").map(r => (r.status === "Confirmed" ? "" : "? ") + r.text);
const day = (t: string) => read(t).reqs.filter(r => r.weightKey === "deadline" && r.status !== "Missing").map(r => (r.status === "Confirmed" ? "" : "? ") + r.text);
/** What the agreement says about the features: wanted, left out, still a question. */
const work = (t: string) => { const rs = read(t).reqs.filter(r => r.category !== "objective" && r.status !== "Missing"); return { yes: rs.filter(r => r.status === "Confirmed" && !/^(?:Excluded|Later)/.test(r.text)).map(r => r.text).sort(), no: rs.filter(r => /^Excluded: /.test(r.text)).map(r => r.text.slice(10)).sort(), ask: rs.filter(r => r.status === "Unclear").map(r => r.text).sort() }; };

describe("an amount that was taken back is not the budget", () => {
  it.each([
    ["Website budget 29k. Sorry wrong chat, our limit is 23k.", "Budget: 23k"],
    ["Website. Budget 60k. Ignore my last message, we can spend 45k.", "Budget: 45k"],
    ["Website. Budget Rs 41,000. That was another client's budget. Yours is Rs 26,000.", "Budget: Rs 26,000"],
    ["Website. Budget 45k. My manager reduced it to 39k.", "Budget: 39k"],
    ["Website chahiye. Budget 60k. Galat chat, aapka budget 45k hai.", "Budget: 45k"],
    ["Website kavali. Budget 60k. Tappu chat, mee budget 45k.", "Budget: 45k"],
  ])("%s", (t, want) => expect(budget(t)).toEqual([want]));
  it.each(["Website budget 34k. Forget that figure.", "Website. Budget 52k. We cannot afford that any more.", "Website. Budget 24k. Budget 31k.", "वेबसाइट चाहिए। बजट 24 हजार। बजट 31 हजार।", "వెబ్‌సైట్ కావాలి. బడ్జెట్ 24 వేలు. బడ్జెట్ 31 వేలు."])("asked: %s", t => { const b = budget(t); expect(b).toHaveLength(1); expect(b[0]).toMatch(/^\? /); });
  it.each([
    ["Website. Budget 50k. I sent the wrong photo by mistake.", "Budget: 50k"], ["Website. Budget 40k. Pay 10k as deposit.", "Budget: 40k"], ["Website. An agency quoted 90k. Our ceiling is 47k.", "Budget: 47k"],
    ["Website. Budget is 24k. The budget is 24k, please remember.", "Budget: 24k"], ["Website by 12th of August 2027, budget 33,000.", "Budget: 33,000"], ["Website chahiye. Budget 40k, 10k advance dunga.", "Budget: 40k"],
  ])("not disturbed: %s", (t, want) => expect(budget(t)).toEqual([want]));
});

describe("two delivery days without a correction are asked", () => {
  it.each(["Website. Site needed by 4 March. Site needed by 9 March.", "वेबसाइट 5 अप्रैल तक चाहिए। वेबसाइट 8 अप्रैल तक चाहिए।", "వెబ్‌సైట్ ఏప్రిల్ 5 లోపు కావాలి. వెబ్‌సైట్ ఏప్రిల్ 8 లోపు కావాలి.", "Website March 4 lopu kavali. Site March 9 lopu kavali."])("%s", t => {
    expect(day(t).every(x => x.startsWith("? "))).toBe(true); expect(read(t).reqs.some(r => /^Two different dates/.test(r.text))).toBe(true);
    expect(agreementOf(read(t).reqs, "A", "B", "S").date).toBeFalsy();
  });
  it.each([["Website. Finish by 4 March. No, make it 19 March.", "19 March"], ["Website March 4 lopu kavali. Sorry, March 9 lopu.", "9"], ["Website. Finish by 4 March. Warranty until 9 September.", "4 March"], ["Website. Finish it by 4 March. Finish it by 4 March please.", "4 March"], ["Website. Logo draft by 3 March. Site live by 20 March.", "20 March"], ["Website. Deliver by 5 July instead of 8 July.", "5 July"], ["चिड़ियाघर की वेबसाइट 2 दिसंबर तक चाहिए। पुरानी साइट 31 दिसंबर को बंद होगी।", "2 December"], ["Website. Ready by 2 December please. The old site goes offline on 31 December.", "2 December"], ["Website needed. I can send pics by 12 July. Go live by 29 July please.", "29 July"]])("one day: %s", (t, want) => {
    const d = day(t); expect(d).toHaveLength(1); expect(d[0]).toMatch(/^Delivery date/); expect(d[0]).toContain(want); expect(read(t).reqs.some(r => /^Two different dates/.test(r.text))).toBe(false);
  });
});

describe("each part of a sentence has its own decision", () => {
  it.each([
    ["Website. Drop login but keep gallery.", ["Gallery"], ["user accounts"], []], ["Website. Keep gallery but drop login.", ["Gallery"], ["user accounts"], []],
    ["Website. The gallery stays, the booking goes.", ["Gallery"], ["online booking"], []], ["Website. Gallery for sure, login depends on funds.", ["Gallery"], [], ["User accounts"]],
    ["Website. Trustees gave us the thumbs up for booking. Include it.", ["Online booking"], [], []], ["Website. The council gave the go-ahead for the gallery.", ["Gallery"], [], []],
    ["Website mein login hatao lekin gallery rakho.", ["Gallery"], ["user accounts"], []], ["Website lo gallery unchandi kani login teeseyandi.", ["Gallery"], ["user accounts"], []],
    ["वेबसाइट में गैलरी रखो लेकिन लॉगिन हटाओ।", ["Gallery"], ["user accounts"], []], ["వెబ్‌సైట్‌లో లాగిన్ తీసేయండి కానీ గ్యాలరీ ఉంచండి.", ["Gallery"], ["user accounts"], []],
    ["Website. Skip the login. Bring it back please.", ["User accounts"], [], []], ["వెబ్‌సైట్‌లో లాగిన్ వద్దు. మళ్ళీ పెట్టండి.", ["User accounts"], [], []], ["Website se login hatao. Phir se laga do.", ["User accounts"], [], []],
    ["Website. Skip the login and the blog. Restore it.", [], [], ["Blog", "User accounts"]], ["वेबसाइट से लॉगिन और ब्लॉग हटाओ। दोनों वापस लगा दो।", ["Blog", "User accounts"], [], []],
    ["Website. We are awaiting the council's go-ahead for the gallery.", [], [], ["Gallery"]],
  ] as [string, string[], string[], string[]][])("%s", (t, yes, no, ask) => { const w = work(t); expect({ ...w, ask: w.ask.map(x => x.replace(/^Only if: /, "")), no: w.no.map(x => (x === "login" ? "user accounts" : x)) }).toEqual({ yes, no, ask }); });
});

describe("questions that are already answered", () => {
  it.each(["Website. Hosting and domain are mine, I supply text and pics.", "Website hosting domain naave photos text nene pampista.", "Website chahiye. Photos aur text hum bhejenge."])("who brings the content: %s", t => expect(read(t).reqs.find(r => r.weightKey === "content")?.status).toBe("Confirmed"));
  it("still asks when nobody said it", () => { for (const t of ["Website for a shop.", "Website. If I find time I will send photos.", "Website. Can you write the text?"]) expect(read(t).reqs.find(r => r.weightKey === "content")?.status ?? "Missing").not.toBe("Confirmed"); });
  it("how booking works is no question once booking is out", () => {
    expect(read("Restaurant website. Table booking was dropped.").qs.join()).not.toMatch(/table reservations/i);
    expect(read("Restaurant website with online booking.").qs.join()).toMatch(/table reservations/i);
  });
});

describe("a late AI answer cannot bring back what the rules settled", () => {
  const ai = (t: string, points: [Requirement["category"], string, string, string?][]) => {
    const r = analyze(t, t.length), found = points.map(([category, text, evidence, weightKey], i) => ({ id: "x" + i, category, text, weightKey, status: "Confirmed", evidence, start: t.indexOf(evidence), end: t.indexOf(evidence) + evidence.length, why: "", source: "original_request" }) as Requirement);
    const reqs = mergeAi(r.reqs, found, new Set(weightItems(r.projectType).map((d: { key: string }) => d.key))); return { reqs, sure: reqs.filter(x => x.status === "Confirmed").map(x => x.text), a: agreementOf(reqs, "A", "B", "S") };
  };
  it("not the old amount, and no budget for the client", () => {
    const r = ai("Website budget 29k. Sorry wrong chat, our limit is 23k.", [["constraint", "Budget: 29k", "budget 29k", "budget"], ["constraint", "Maximum spend ₹29,000", "budget 29k"]]);
    expect(r.sure.join()).not.toMatch(/29/); expect(r.sure).toContain("Budget: 23k"); expect(signoffText(r.a) + r.a.confirmed.join() + r.a.price).not.toMatch(/23k|29k|29,000|budget/i);
  });
  it("not one of two open days", () => {
    const r = ai("वेबसाइट 5 अप्रैल तक चाहिए। वेबसाइट 8 अप्रैल तक चाहिए।", [["date", "Delivery by 8 April", "8 अप्रैल तक चाहिए", "deadline"], ["date", "Website needed by 5 April", "5 अप्रैल तक चाहिए"]]);
    expect(r.sure.join()).not.toMatch(/April/); expect(r.a.date).toBeFalsy();
  });
  it("not the same day twice, and other days stay", () => {
    const t = "Bakery website. Logo draft by 3 March. Site live by 20 March 2027.", r = ai(t, [["constraint", "Site live by 20 March 2027", "Site live by 20 March 2027"], ["date", "Logo draft ready by 3 March", "Logo draft by 3 March"]]);
    expect(r.sure.filter(x => /20 March/.test(x))).toEqual(["Delivery date: 20 March 2027"]); expect(r.sure.some(x => /3 March/.test(x))).toBe(true);
  });
  it("not a feature it had to guess, and not one that was dropped", () => {
    const r = ai("Website. Remove the gallery and blog. Put it back please.", [["feature", "Photo gallery", "Put it back please"], ["feature", "Blog", "Remove the gallery and blog"]]);
    expect(r.a.confirmed.join()).not.toMatch(/gallery|blog/i);
    const d = ai("Website. Drop login but keep gallery.", [["feature", "User login", "Drop login"], ["feature", "Photo gallery", "keep gallery"]]);
    expect(d.a.confirmed.join()).not.toMatch(/login/i); expect(d.a.confirmed.join()).toMatch(/gallery/i);
  });
  it("a limit that is not money stays", () => expect(ai("Website budget 30k. Articles: maximum 1200 words.", [["constraint", "Maximum 1200 words per article", "maximum 1200 words"]]).sure.join()).toMatch(/1200/));
});
