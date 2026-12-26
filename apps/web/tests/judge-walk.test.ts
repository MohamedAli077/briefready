import { describe, expect, it } from "vitest";
import { analyze, questionsFor } from "../src/analyze";
import { agreementOf } from "../src/approval/agreement";
import { guessLang, known } from "../src/lang";
import { mergeAi } from "../src/merge";
import { nameIn } from "../src/names";
import { counted, leftOut, noProject } from "../src/tidy";
import { demoProjects } from "../src/workspace";
import type { Requirement } from "../src/types";

/** Mistakes found by using the whole app by hand on 26 December 2026. */
const ai = (text: string, evidence: string, full: string, o: Partial<Requirement> = {}): Requirement => ({ id: "A", category: "feature", text, status: "Confirmed", evidence, start: full.indexOf(evidence), end: full.indexOf(evidence) + evidence.length, why: "", source: "original_request", ...o });

describe("found by hand", () => {
  it("says when the work is finished, in the client's words", () => {
    const t = "I need a website with 5 pages. It is done when all 5 pages are live on my domain.\n\nThanks", a = agreementOf(analyze(t).reqs, "", "", "");
    expect(a.confirmed).toContain("Definition of done: “when all 5 pages are live on my domain”");
    const old = [ai("Acceptance criteria stated", "done when it is live", "done when it is live", { category: "decision", weightKey: "acceptance" })];
    expect(agreementOf(old, "", "", "").confirmed).toEqual(["Definition of done: “when it is live”"]);
  });
  it("puts what the client turned down under not included", () => {
    expect(leftOut(ai("No diet plan feature", "Diet plan vaddu", "Diet plan vaddu")).text).toBe("Excluded: diet plan");
    for (const t of ["No more than 5 pages", "No extra charge", "No pink colour"]) expect(leftOut(ai(t, t.toLowerCase(), t.toLowerCase())).text).toBe(t);
  });
  it("does so for the AI's answer too, which files everything under content", () => {
    const t = "Anna, naaku gym kosam oka app kavali. Members attendance, fees reminder undali. Diet plan vaddu.", c = { weightKey: "content" };
    const m = mergeAi(analyze(t).reqs, [ai("Gym attendance tracking for members", "Members attendance", t, c), ai("Fees reminder feature", "fees reminder undali", t, c), ai("No diet plan feature", "Diet plan vaddu", t, { ...c, category: "constraint" })], new Set(["content", "screens", "notifications"])), a = agreementOf(m, "", "", "");
    expect(a.excluded.map(x => x.toLowerCase())).toEqual(["diet plan"]);
    expect(a.confirmed.join()).not.toMatch(/diet/i);
    expect(m.filter(r => r.weightKey === "notifications").map(r => r.status)).toEqual(["Confirmed"]);
  });
  it("keeps the main work when a video is only an extra wish", () => {
    expect(analyze("I need a logo + instagram templates for my candle brand\n\nalso reels bhi bana doge?").projectType).toBe("logo");
    expect(analyze("My logo is ready. I need a promo video for Instagram.").projectType).toBe("video");
    expect(analyze("I need 5 Instagram reels").projectType).toBe("video");
  });
  it("keeps the number the client wrote", () => {
    expect(counted(ai("Instagram templates", "10 instagram templates", "10 instagram templates")).text).toBe("10 Instagram templates");
    expect(counted(ai("Instagram templates", "instagram templates for 12000", "instagram templates for 12000")).text).toBe("Instagram templates");
  });
  it("does not assume there are no notifications when a reminder is agreed", () => {
    const t = "I need an app for my gym. Members attendance and fees reminder please.", r = analyze(t);
    const m = mergeAi(r.reqs, [ai("Members attendance", "Members attendance", t), ai("Fees reminder", "fees reminder", t)], new Set(["screens", "notifications", "platform"])), a = agreementOf(m, "", "", "");
    expect(a.confirmed).toEqual(expect.arrayContaining(["Members attendance", "Fees reminder"]));
    expect([...a.assumed.map(x => x.text), ...a.open.map(x => x.text)].join()).not.toMatch(/notifications|Core screens/);
  });
  it("moves a payment on delivery together with the delivery", () => {
    for (const p of demoProjects(new Date(2026, 11, 26))) { const a = p.signed?.agreement; for (const x of a?.pays ?? []) if (/delivery$/i.test(x.when) && x.due) expect(x.due, p.name).toBe(a!.date); }
  });
  it("knows Hindi and Telugu in English letters, and colours in both", () => {
    expect(guessLang("Mujhe apne restaurant ke liye website chahiye. Login nahi chahiye.")).toBe("hi");
    expect(guessLang("naaku gym kosam oka app kavali. Diet plan vaddu")).toBe("te");
    expect(guessLang("I need an online store, accha design please")).toBe("en");
    expect(known("Colours: soft green", "hi")).toBe("रंग: हल्का हरा");
    expect(known("Definition of done: “when it is live”", "hi")).toContain("“when it is live”");
  });
  it("tells a chat about lunch from a small request", () => {
    const no = (t: string) => noProject(t, analyze(t).reqs);
    expect(no("hello are you free for lunch tomorrow?")).toBe(true);
    for (const t of ["Need a logo", "Can you fix my site?", "kitna lagega ek app ka", "I need something for my bakery business", "मुझे मदद चाहिए"]) expect(no(t), t).toBe(false);
  });
  it("asks a restaurant once about the text, the menu and the photos", () => {
    const q = questionsFor(analyze("We need a website for my restaurant").reqs, "restaurant").map(x => x.text);
    expect(q.filter(x => /photos|images/i.test(x))).toEqual(["Who will provide the text, menu, prices and photos?"]);
  });
  it("takes the name a client gives, and not any other word", () => {
    expect(nameIn("Hi, I am Farah from Pune. I need a site")).toBe("Farah");
    for (const t of ["Hi, I am Looking for a site", "I am a doctor", "this is urgent"]) expect(nameIn(t)).toBeUndefined();
  });
});
