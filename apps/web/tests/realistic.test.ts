import { describe, expect, test } from "vitest";
import { analyze } from "../src/analyze";
import { mergeAi } from "../src/merge";
import { afterCheck } from "../src/meaning";
import { sortRequest } from "../src/deal/work";

const read = (t: string) => { const a = analyze(t); return { type: a.projectType, ok: a.reqs.filter(r => r.status === "Confirmed").map(r => r.text), all: a.reqs }; };

describe("messages like real clients write them (made up)", () => {
  test("a logo and a website: both are kept, and it is a website project", () => {
    const r = read("I need a logo and a website with 5 pages for my gym. Budget ₹30,000. Deliver by 25 January 2027. Two rounds of changes. I will provide photos.");
    expect(r.type).toBe("website");
    expect(r.ok.find(t => /^Project objective/.test(t))).toMatch(/logo and a website/i);
    expect(r.ok).toContain("Revisions: Two rounds of changes");
  });
  test("sending a logo does not make it a logo project", () => {
    expect(read("We need a website with 12 pages. I will send the logo next week.").type).toBe("website");
    expect(read("We need a website with a product catalogue and online payments. I will send the logo.").type).toBe("ecommerce");
  });
  test("a logo for a website is still a logo project", () => {
    expect(read("I need a logo for my website. 3 concepts please.").type).toBe("logo");
    expect(read("We already have a website. Now I need a logo.").type).toBe("logo");
  });
  test("the day of the wedding is not the delivery date", () => {
    const r = read("Need a photographer for my sister's wedding on 14 February 2027 in Vijayawada. Budget 60k.");
    expect(r.ok).toContain("Event date: 14 February 2027");
    expect(r.ok.some(t => /^Delivery date/.test(t))).toBe(false);
  });
  test("a delivery date next to an event date is found in either order", () => {
    for (const t of ["Website needed by 1 March 2027, the wedding is on 5 March 2027.", "The wedding is on 5 March 2027. Website needed by 1 March 2027."])
      expect(read(t).ok).toContain("Delivery date: 1 March 2027");
  });
  test("complaints and price talk are not extra work", () => {
    const a = analyze("I need a website with 5 pages. Budget ₹30,000. Deliver by 25 January 2027. I will send the logo.");
    const f = sortRequest(a.reqs, "This is too slow!! Also add online booking and an Instagram feed, these are small things, should be free. And change the logo colour again.", a.projectType);
    const extra = f.filter(x => x.kind === "new").map(x => x.label);
    expect(extra.some(l => /booking/i.test(l))).toBe(true); expect(extra.some(l => /instagram/i.test(l))).toBe(true);
    expect(extra.some(l => /small things|be free/i.test(l))).toBe(false);
    expect(f.find(x => /booking/i.test(x.label))!.why).toMatch(/inside the same price/);
    expect(f.find(x => x.kind === "revision")!.signed).toBeUndefined();
  });
});

test("a number of rounds in the client's words counts as the limit", async () => {
  const { saidRounds } = await import("../src/details");
  expect(saidRounds(analyze("I need a website with 5 pages. Two rounds of changes.").reqs)).toBe(2);
  expect(saidRounds(analyze("I need a website with 5 pages.").reqs)).toBeUndefined();
});

test("paying in parts is not an online payment feature", () => {
  expect(read("We want an Android app where patients book appointments. Payment we will do in 3 parts.").ok).not.toContain("Online payments");
  expect(read("I need a website with online payments. Payment in two parts.").ok).toContain("Online payments");
  expect(read("Website chahiye, payments bhi chahiye.").ok).toContain("Online payments");
});
test("a Hinglish video request keeps its subject, length and music", () => {
  const ok = read("Bro YouTube channel ke liye editor chahiye. Har hafte 3 videos, 10 minute wale. Raw footage main Drive pe daal dunga. Music copyright free hona chahiye.").ok;
  expect(ok).toContain("Length: 10 minute"); expect(ok.some(t => /^Music:/.test(t))).toBe(true);
  expect(ok.find(t => /^Client responsibility/.test(t))).toMatch(/Raw footage/);
});

describe("the AI's answer does not bring the mistakes back (answers shaped like the ones the live site gave)", () => {
  const ai = (text: string, id: string, category: string, label: string, quote: string, weightKey?: string) => { const start = text.indexOf(quote); return { id, category, text: label, status: "Confirmed", evidence: quote, start, end: start + quote.length, why: "", source: "original_request", weightKey } as never; };
  const keys = new Set(["budget", "deadline", "content", "acceptance", "pages", "design", "hosting", "length", "count"]);
  test("a logo and a website stay two things, and the rounds are listed once", () => {
    const t = "I need a logo and a website with 5 pages for my gym. Two rounds of changes.";
    const out = mergeAi(analyze(t).reqs, [ai(t, "1", "deliverable", "Gym logo", "I need a logo"), ai(t, "2", "constraint", "Two rounds of changes allowed", "Two rounds of changes.")], keys).filter(r => r.status === "Confirmed").map(r => r.text);
    expect(out).toContain("Project objective: logo and a website"); expect(out).not.toContain("Gym logo");
    expect(out.filter(x => /rounds/i.test(x))).toEqual(["Revisions: Two rounds of changes"]);
  });
  test("an AI point that names both may replace ours", () => {
    const t = "I need a logo and a website for my gym.";
    expect(mergeAi(analyze(t).reqs, [ai(t, "1", "objective", "Logo and website for a gym", "I need a logo and a website for my gym")], keys).some(r => r.text === "Logo and website for a gym")).toBe(true);
  });
  test("the wedding day does not become the delivery date", () => {
    const t = "Need a photographer for my sister's wedding on 14 February 2027 in Vijayawada.";
    const out = mergeAi(analyze(t).reqs, [ai(t, "1", "date", "Wedding date is 14 February 2027", "on 14 February 2027", "deadline"), ai(t, "2", "constraint", "Location is Vijayawada", "in Vijayawada")], keys);
    expect(out.filter(r => /14 February/.test(r.text)).map(r => r.text)).toEqual(["Event date: 14 February 2027"]);
    expect(out.find(r => r.weightKey === "deadline")?.status).toBe("Missing"); expect(out.some(r => /Vijayawada/.test(r.text))).toBe(true);
  });
  test("\"before 1 April\" is a last day, not a doubt. A real no still counts", () => {
    const d = analyze("I need an Android app. Need before 1 April 2027.").reqs.filter(r => r.weightKey === "deadline" && r.status === "Confirmed"), say = (says: "partly" | "no") => afterCheck(d, { get: () => ({ id: "x", says, reason: "not exactly on that date" }) })[0].status;
    expect(d).toHaveLength(1); expect(say("partly")).toBe("Confirmed"); expect(say("no")).toBe("Unclear");
  });
});
