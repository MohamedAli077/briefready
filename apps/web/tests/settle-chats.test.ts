import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { analyze, pointQuestions, questionsFor } from "../src/analyze";
import { agreementOf } from "../src/approval/agreement";
import { signoffText } from "../src/brief";
import { dayKey } from "../src/settle";
import { sumOf } from "../src/sums";

/** 400 short chats in English, Hindi, Telugu and mixed typing. The app read each one after its expected answer was written. */
const FEATURE: Record<string, RegExp> = { booking: /booking|appointment|reserv/i, gallery: /galler/i, blog: /blog/i, login: /login|user accounts/i, pay: /online payment|^payments$/i, form: /contact form/i, reviews: /review/i, newsletter: /newsletter/i };
const lines = readFileSync("tests/fixtures/settle-chats.txt", "utf8").split(/\r?\n/).filter(l => l && !l.startsWith("#"));

describe("whole chats, from the message to what the client confirms", () => {
  it("has all of them", () => expect(lines).toHaveLength(400));
  it.each(lines)("%s", line => {
    const [, raw, want] = line.split("|"), text = raw.replace(/\\n/g, "\n"), e = Object.fromEntries(want.split(";").map(p => p.split("="))) as Record<string, string>;
    const { reqs, projectType } = analyze(text, text.length), a = agreementOf(reqs, "Ali", "Ram", "Site"), asked = [...questionsFor(reqs, projectType), ...pointQuestions(reqs, projectType)].map(q => q.text), wrong: string[] = [];
    const list = (k: string) => (e[k] ? e[k].split(",") : []), agreed = a.confirmed.filter(x => !/^(?:Date along the way|Event date)/.test(x));
    for (const [k, re] of Object.entries(FEATURE)) {
      const on = agreed.some(x => re.test(x)), off = (a.excluded ?? []).some(x => re.test(x));
      if (list("yes").includes(k) !== on) wrong.push(on ? `${k} agreed` : `${k} missing`);
      if (list("no").includes(k) !== off) wrong.push(off ? `${k} left out` : `${k} not left out`);
      if (list("ask").includes(k) && !asked.some(q => re.test(q))) wrong.push(`${k} not asked`);
      if (list("later").includes(k) && !(a.later ?? []).some(x => re.test(x))) wrong.push(`${k} not for later`);
    }
    const sum = reqs.filter(r => r.weightKey === "budget" && r.status === "Confirmed").map(r => sumOf(r.text.replace(/हजार|వేలు|వేల/g, "thousand")));
    if (String(sum) !== (e.budget && e.budget !== "?" ? e.budget : "")) wrong.push(`budget ${sum}`);
    if ((a.date ? dayKey(a.date) : undefined) !== (e.day && e.day !== "?" ? e.day : undefined)) wrong.push(`day ${a.date}`);
    if (list("given").includes("content") && asked.some(q => /text, .*photos/i.test(q))) wrong.push("content asked again");
    if (new Set(asked).size !== asked.length) wrong.push("a question twice");
    // The budget is the freelancer's own number. The message to the client may ask for one, but it never shows it.
    const own = reqs.filter(r => r.weightKey === "budget" && r.status === "Confirmed").map(r => r.text.replace(/^Budget: /, ""));
    if (own.some(x => signoffText(a).includes(x))) wrong.push("the client sees the budget");
    expect(wrong).toEqual([]);
  });
});
