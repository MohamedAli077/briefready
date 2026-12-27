import { describe, expect, it } from "vitest";
import { analyze, pointQuestions, questionsFor, weightItems } from "../src/analyze";
import { agreementOf, linesOf } from "../src/approval/agreement";
import { aiBeside } from "../src/asks/reply";
import { buildBrief, checklistFrom, signoffText } from "../src/brief";
import { checkChange } from "../src/change";
import type { Deal } from "../src/deal/book";
import { afterCheck, claimKey } from "../src/meaning";
import { carryOver, mergeAi } from "../src/merge";
import { turnedDown } from "../src/refused";
import type { Requirement } from "../src/types";

// 27 December 2026: a fourth outside review found that a feature the client had turned down could become paid work when the
// refusal was worded in a way the rules did not know. Every expected answer here is typed by hand. None comes from the app.
const read = (t: string) => { const { reqs, projectType: type } = analyze(t, t.length); return { reqs, type, page: agreementOf(reqs, "Ali", "Client", "Site"), asked: [...pointQuestions(reqs, type), ...questionsFor(reqs, type)] }; };
const named = (xs: string[] | undefined, re: RegExp) => (xs ?? []).filter(x => re.test(x));
const FEATURES: [string, RegExp][] = [["Login", /log ?in|account/i], ["Online booking", /booking/i], ["Gallery", /gallery/i], ["Blog", /blog/i], ["Online payments", /payment/i]];
const stands = (t: string, re: RegExp) => { const { reqs, page } = read(t); return named(page.confirmed, re).some(x => !x.startsWith("Date along the way")) ? "in" : named(page.excluded, re).length ? "out" : reqs.some(r => r.status === "Unclear" && re.test(r.text)) ? "ask" : named(page.later, re).length ? "later" : "nothing"; };

describe("a decision about a feature, whatever words it comes in", () => {
  const SAID: [string, string][] = [
    ["was cancelled yesterday", "out"], ["is out of scope", "out"], ["was rejected by our board", "out"], ["is not required", "out"], ["has been dropped", "out"], ["is no longer needed", "out"],
    ["is still under discussion", "ask"], ["is on hold", "ask"], ["is pending approval", "ask"], ["may be dropped", "ask"],
    ["has been approved, please add it", "in"], ["is required", "in"], ["was not cancelled, please add it", "in"]];
  for (const [name, re] of FEATURES) it.each(SAID)(`${name} %s: %s`, (words, want) => expect(stands(`Website. ${name} ${words}.`, re)).toBe(want));
  it.each([
    ["We decided against login.", /log ?in|account/i, "out"], ["The board has rejected our blog.", /blog/i, "out"], ["We cancelled the gallery.", /gallery/i, "out"],
    ["We had a blog. No longer needed.", /blog/i, "out"], ["Gallery was cancelled. Gallery is back on, please add it.", /gallery/i, "in"],
    // Seen on the locked chats of the same evening, then fixed: "management" and "client" end in "nt", which is not a "not".
    ["Management vetoed the blog.", /blog/i, "out"], ["The client declined the blog.", /blog/i, "out"], ["Login wasn't rejected, add it.", /log ?in|account/i, "in"], ["The gallery didn't make the cut.", /gallery/i, "out"],
    ["The committee has signed off on the gallery, so please add it.", /gallery/i, "in"], ["Boss has not signed off on the gallery.", /gallery/i, "ask"], ["Gallery is fine, add it.", /gallery/i, "in"], ["Gallery plus blog.", /gallery/i, "in"],
    ["Gallery needed.", /gallery/i, "in"], ["We are still debating the gallery.", /gallery/i, "ask"],
    ["Payment 20 August na istanu.", /payment/i, "nothing"], ["Customers payment online karenge.", /payment/i, "in"], ["भुगतान 25 जून को करेंगे।", /payment/i, "nothing"], ["ऑनलाइन भुगतान चाहिए।", /payment/i, "in"],
    ["Blog radd kar diya.", /blog/i, "out"], ["Blog meeda discussion nadustundi.", /blog/i, "ask"], ["Gallery cancel chesaam.", /gallery/i, "out"], ["Pehle gallery mana kiya tha, ab kar do.", /gallery/i, "in"],
    ["गैलरी रद्द कर दी है।", /gallery/i, "out"], ["गैलरी पर अभी चर्चा चल रही है।", /gallery/i, "ask"], ["गैलरी को मंजूरी मिल गई है, जोड़ दो।", /gallery/i, "in"],
    ["బ్లాగ్ రద్దు చేశాం.", /blog/i, "out"], ["బ్లాగ్ గురించి చర్చ జరుగుతోంది.", /blog/i, "ask"], ["బ్లాగ్ కావాలి.", /blog/i, "in"],
  ] as [string, RegExp, string][])("%s", (words, re, want) => expect(stands("Website. " + words, re)).toBe(want));
  it("one sentence, two decisions", () => { const { page } = read("Website. We dropped the blog but keep the gallery."); expect(page.excluded).toEqual(["Blog"]); expect(named(page.confirmed, /gallery/i)).toHaveLength(1); expect(named(page.confirmed, /blog/i)).toEqual([]); });
  it.each(["Website with online booking. Guests can cancel a booking.", "Website with online booking. Show rejected bookings in the admin panel."])("how the site works is not a refusal: %s", t => { expect(named(read(t).page.excluded, /booking/i)).toEqual([]); expect(stands(t, /booking/i)).toBe("in"); });
  it("what is still open is asked", () => expect(read("Website. Gallery is still under discussion.").asked.filter(q => /gallery/i.test(q.text))).toHaveLength(1));
});

describe("the delivery date is the day the work is due, and no other day", () => {
  it.each([
    ["Website. Need an estimate by 19 April.", ""], ["Website. Send me the quote by 3 May. Site must be live by 20 May.", "20 May"], ["Website for the science fair on 9 May.", ""],
    ["Website needed for our fair on 9 May, so ready by 2 May.", "2 May"], ["Site for the awards night on 9 May. Delivery TBD.", ""], ["Website. Support till 9 August. Launch 9 May.", "9 May"],
    ["Website. Training on 12 May, handover on 9 May.", "9 May"], ["Website. We need the payment page ready by 9 May.", "9 May"], ["Website. Old deadline 5 May is gone, the new one is 9 May.", "9 May"],
    ["Website kavali. 9 May lopu kavali.", "9 May"], ["वेबसाइट चाहिए। 9 मई तक चाहिए।", "9 May"], ["Kitab 11 October ko release hogi. Website ki koi date fix nahi.", ""],
    ["Website. Launch was 10 May. Sorry, make that 17 May.", "17 May"], ["Website by 5 May. That date is gone.", ""], ["Website. Launch by 5 May. Scratch that date.", ""], ["Website by 5 May. Scratch that date, make it 9 May.", "9 May"], ["Website by 5 May. Woh date cancel.", ""], ["Website by 5 May. That date is fixed.", "5 May"], ["Website by 5 May. Forget the blog.", "5 May"],
  ])("%s: %s", (t, day) => expect(read(t).page.date).toBe(day));
  it("no day means a question", () => expect(read("Site for the awards night on 9 May. Delivery TBD.").asked.some(q => q.id === "Q-deadline")).toBe(true));
});

describe("the last amount counts, and one that was taken back does not", () => {
  it.each([
    ["Website. Budget 30k. Scratch that, cap it at 24k.", "24"], ["Website. Budget is 30k. Oops, 24k.", "24"], ["Website. Budget 24k.", "24"],
    ["Website. Budget 30k. Scratch that.", ""], ["Website. Budget 30k tha, ab 24k.", "24"], ["Website. We paid 80k last time. Budget 24k.", "24"],
  ])("%s: %s", (t, want) => { const { page } = read(t); expect(page.budget?.replace(/\D/g, "").replace(/000$/, "") ?? "").toBe(want); if (!want) expect(read(t).asked.some(q => q.id === "Q-budget")).toBe(true); });
});

/** The AI's answer, joined the way the app joins it. */
const withAi = (t: string, ...ai: [text: string, quote: string][]) => {
  const a = analyze(t, t.length), keys = new Set(weightItems(a.projectType).map(d => d.key));
  const found = ai.map(([text, evidence], i): Requirement => ({ id: "A" + i, category: "feature", text, evidence, status: "Confirmed", why: "", source: "original_request", ai: true, start: t.indexOf(evidence), end: t.indexOf(evidence) + evidence.length }));
  const reqs = carryOver(a.reqs, mergeAi(a.reqs, aiBeside(found, t).map(r => turnedDown(r, t)), keys), [], false);
  return { reqs, page: agreementOf(reqs, "Ali", "Client", "Site") };
};
describe("the AI cannot bring back what the client turned down by giving it another name", () => {
  it.each([
    ["Website. Login was cancelled yesterday.", "User login", "Login", "User accounts"], ["Website. No login please.", "Customer accounts", "login", "Login"],
    ["Website. Table booking was dropped.", "Table reservation", "Table booking", "Online booking"], ["Website. Online booking is cancelled.", "Appointment scheduling", "Online booking", "Online booking"],
    ["Website. Gallery was cancelled.", "Image showcase", "Gallery", "Gallery"], ["Website. Online payments were cancelled.", "Checkout with UPI", "Online payments", "Online payments"],
    ["వెబ్‌సైట్ కావాలి. బ్లాగ్ రద్దు చేశాం.", "Articles", "బ్లాగ్", "Blog"],
  ])("%s as %s", (t, text, quote, out) => { const { page } = withAi(t, [text, quote]); expect(page.confirmed).toEqual(["Website"]); expect(page.excluded).toEqual([out]); });
  it("what is still open stays open", () => { const { page, reqs } = withAi("Website. Gallery is still under discussion.", ["Image showcase", "Gallery"]); expect(page.confirmed).toEqual(["Website"]); expect(reqs.some(r => r.status === "Unclear" && r.evidence?.includes("Gallery"))).toBe(true); });
  it.each([
    ["Website. No blog, just a gallery.", "Photo gallery", "gallery"], ["Website. We dropped the blog but keep the gallery.", "Photo gallery", "gallery"],
    ["Website. No customer login. We need an admin login.", "Admin login", "admin login"], ["Website. No login for customers, only login for staff.", "Staff login", "login for staff"],
  ])("a real wish next to a refusal is kept: %s", (t, text, quote) => expect(withAi(t, [text, quote]).page.confirmed).toContain(text));
});

describe("the second check is only ignored when it is provably about wording", () => {
  const point = (over: Partial<Requirement> = {}): Requirement => ({ id: "R1", category: "feature", text: "Online booking", status: "Confirmed", why: "", source: "original_request", evidence: "table booking", start: 0, end: 13, ...over });
  const after = (reason: string, over: Partial<Requirement> = {}, fits?: boolean) => { const r = point(over); return afterCheck([r], new Map([[claimKey(r), { id: "R1", says: "partly" as const, reason, fits }]]))[0].status; };
  it.each(["Client asked for table booking, not explicitly online booking.", "client mentions booking but does not specify it is online", "adds: online"])("wording: %s", x => expect(after(x)).toBe("Confirmed"));
  it.each(["Requires board clearance", "Needs sign-off from HQ", "Head office has the last word", "Only for tables above six", "2 rooms, not 3", "The client did not ask for online booking", "only mentioned as an idea", "मंजूरी बाकी है", "అనుమతి రావాలి", ""])("a real doubt: %s", x => expect(after(x)).toBe("Unclear"));
  it("the wrong decision, money, the AI's own points and a clear no are never wording", () => {
    expect(after("adds: online", {}, false)).toBe("Unclear"); expect(after("adds: budget", { weightKey: "budget", text: "Budget: 20k", evidence: "20k" })).toBe("Unclear"); expect(after("adds: online", { ai: true })).toBe("Unclear");
    const r = point(); expect(afterCheck([r], new Map([[claimKey(r), { id: "R1", says: "no" as const, reason: "adds: online" }]]))[0].status).toBe("Unclear");
  });
  it("it never turns an open or refused point into agreed work", () => { for (const over of [{ status: "Unclear" as const }, { text: "Excluded: online booking" }]) { const r = point(over); expect(afterCheck([r], new Map([[claimKey(r), { id: "R1", says: "yes" as const, reason: "" }]]))[0]).toEqual(r); } });
});

describe("the same decisions reach everything made from them", () => {
  const T = "Website. Login was cancelled yesterday. Gallery is still under discussion. Need a contact form. Budget 30k. Scratch that, cap it at 24k. Send the quote by 3 May. Site live by 20 May 2027.";
  const { reqs, type } = read(T), deal = { price: { kind: "fixed", minor: 2600000, cur: "INR" }, pays: [], costs: [], added: [] } as unknown as Deal, a = agreementOf(reqs, "Ali", "Tara", "Site", deal);
  const page = linesOf({ ...a, budget: "" }).join("\n"), note = signoffText(a), list = checklistFrom(reqs).map(x => x.text).join("\n");
  it("the client's page", () => { expect(a.confirmed).toEqual(["Website", "Contact form", "Date along the way: Send the quote by 3 May"]); expect(a.excluded).toEqual(["User accounts"]); expect(a.date).toBe("20 May 2027"); expect(a.open.some(o => /gallery/i.test(o.text))).toBe(true); });
  it("the client never sees the budget, old or new", () => { for (const s of [page, note, list]) expect(s).not.toMatch(/24[,.]?000|30[,.]?000|24k|30k|budget/i); expect(page).toContain("26,000"); });
  it("the list of finished work", () => { expect(list).toMatch(/contact form/i); expect(list).not.toMatch(/log ?in|account|gallery/i); });
  it("the brief keeps the amount that counts", () => { const b = buildBrief(reqs, type, undefined, { deal }); expect(b).toMatch(/24k|24,000/); expect(b).not.toMatch(/Budget: ₹?30/); });
  it("bringing back what was left out is extra work", () => expect(checkChange(reqs, "Please add login too.", type).filter(c => /log ?in|account/i.test(c.label)).map(c => c.kind)).not.toContain("within"));
  it("dropping agreed work later is a change, and the agreed page stays as it was", () => { const before = JSON.stringify(a); expect(checkChange(reqs, "Contact form was cancelled.", type).filter(c => /contact form/i.test(c.label)).map(c => c.kind)).toEqual(["removed"]); expect(JSON.stringify(a)).toBe(before); });
});
