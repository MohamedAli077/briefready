import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { analyze } from "../src/analyze";
import { agreementOf } from "../src/approval/agreement";
import { signoffText } from "../src/brief";
import { say } from "../src/lang";
import { mask } from "../src/privacy";
import { turnedDown } from "../src/refused";

/**
 * Short messages with a condition, a wish taken back, a day that does not exist or an odd amount. eval/conditions.json has the message and
 * what is right: "+x" agreed, "?x" asked, "-x" left out, "0x" not agreed, "nodates" one clear delivery day.
 */
const cases = JSON.parse(readFileSync("eval/conditions.json", "utf8")) as [string, string, string][];
const NAMES: Record<string, RegExp> = { accounts: /user accounts|login|sign/i, booking: /booking/i, budget: /budget|amount/i, date: /date|deadline|day that/i };
const read = (t: string) => { const { reqs } = analyze(t, t.length), a = agreementOf(reqs, "Ali", "Ram", "Site"); return { live: reqs.filter(r => r.status !== "Missing"), a }; };
describe("conditions, wishes taken back, days and amounts", () => {
  it.each(cases)("%s: %s", (_set, msg, want) => {
    const { live, a } = read(msg);
    for (const e of want.split(/ (?=[+\-?0]|nodates)/)) {
      const shown = `${e} in\n${live.map(r => `${r.status[0]} ${r.text}`).join("\n")}`;
      if (e === "nodates") { expect(live.some(r => /different dates/i.test(r.text)), shown).toBe(false); expect(a.date, shown).toBeTruthy(); continue; }
      const k = e.slice(1), hit = live.filter(r => (NAMES[k] ?? new RegExp(k, "i")).test(r.text));
      const yes = hit.filter(r => r.status === "Confirmed" && !/^(?:Excluded|Later|Only if|Event|Date along)/.test(r.text));
      if (e[0] === "+") expect(yes.length, shown).toBeGreaterThan(0); else expect(yes.length, shown).toBe(0);
      if (e[0] === "?") expect(hit.length, shown).toBeGreaterThan(0);
      if (e[0] === "-") expect(hit.some(r => /^Excluded/.test(r.text)), shown).toBe(true);
    }
  });
  it("a wish with a condition does not reach the message to the client as agreed work", () => {
    const m = signoffText(read("Build a website with a gallery. Include a blog unless our editor quits.").a);
    expect(m).toMatch(/✓ .*gallery/i); expect(m).not.toMatch(/✓ .*blog/i); expect(m).not.toMatch(/agreed for/i);
  });
  it("the same check stands behind the answers of the AI", () => {
    const t = "Build a website. Add login only if the board signs off.", q = "Add login only if the board signs off";
    const r = { category: "feature", text: "Customer login", status: "Confirmed", why: "", evidence: q, start: t.indexOf(q), end: t.indexOf(q) + q.length };
    expect(turnedDown(r, t).status).toBe("Unclear");
    const u = "Website with login unless you think it is too much.", w = "Website with login";
    expect(turnedDown({ ...r, evidence: w, start: 0, end: w.length }, u).status).toBe("Unclear");
  });
  it("hides a flat and building, and keeps ordinary words", () => {
    expect(mask("I live at Flat 7B, Indigo Residency, Jaipur. Need a site.")).toBe("I live at [address hidden]. Need a site.");
    expect(mask("Flat 402, Green Residency, KPHB colony. Need a site.")).toBe("[address hidden]. Need a site.");
    for (const s of ["Plot size filter for a colony website", "House tour page, 5 pages and a garden photo", "Flat design, modern look, dark towers in the picture"]) expect(mask(s)).toBe(s);
  });
  it("a plan is not called an agreement before the yes, in any language", () => {
    const k = "Hi{0}, here is the full plan for {1}. Please check it and say yes here: {2}";
    for (const l of ["hi", "te"] as const) expect(say(l, k)).not.toBe(k);
  });
});
