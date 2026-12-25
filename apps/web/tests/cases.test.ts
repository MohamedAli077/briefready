import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
// @ts-expect-error a plain script without types
import { COLUMNS, readCases, readCsv } from "../scripts/cases-lib.mjs";

const row = (m: Record<string, string> = {}) => ({ id: "hu-01", source: "written-by-person", language: "en", project_type: "website", conversation: "R: Five pages please\nA: ok", expected_requirements: "pages=5", expected_missing: "", expected_price: "", expected_dates: "", expected_exclusions: "", expected_change: "", notes: "", reviewer: "PL", annotation_status: "checked", split: "held-out", ...m });
const go = (...rs: object[]) => readCases(rs.map(r => JSON.stringify(r)).join("\n"), "x.jsonl") as { cases: Record<string, unknown>[]; errors: string[] };

describe("issue 17: cases written by people", () => {
  it.each(["template.csv", "template.jsonl"])("%s can be read", f => { const r = readCases(readFileSync("eval/human/" + f, "utf8"), f); expect(r.errors).toEqual([]); expect(r.cases.every((c: { annotation: string }) => c.annotation === "draft")).toBe(true); });
  it("becomes a case for the test, with every kind of label", () => expect(go(row({ expected_missing: "hosting", expected_price: "budget=18000; quote=20000; agreed=no", expected_dates: "deadline=2027-01-15", expected_exclusions: "blog=no; accounts=later" })).cases[0]).toMatchObject({ want: { pages: "5", hosting: "?", budget: "18000", deadline: "2027-01-15", blog: "no", accounts: "later" }, quote: "20000", agreed: "no", split: "held-out", annotation: "checked" }));
  it("a later request", () => expect(go(row({ conversation: "R: Website\nR: Add a dashboard", expected_requirements: "", expected_change: "dashboard=new|over" })).cases[0]).toMatchObject({ change: { base: "Website", msg: "Add a dashboard", kinds: { dashboard: ["new", "over"] } } }));
  it.each([[{ id: "1" }, "id must look"], [{ source: "internet" }, "source must"], [{ project_type: "boat" }, "project_type must"], [{ language: "English" }, "language must"], [{ reviewer: "" }, "needs a reviewer"], [{ conversation: "" }, "empty"], [{ conversation: "hello there" }, "starts with a speaker"], [{ expected_requirements: "colour=red" }, "not a decision"], [{ expected_missing: "pages" }, "labelled twice"], [{ expected_price: "budget=18k" }, "plain number"], [{ expected_dates: "deadline=2027-02-29" }, "not a real day"], [{ expected_requirements: "" }, "nothing is labelled"], [{ split: "maybe" }, "split must"]])("%j is refused", (m, why) => { const r = go(row(m)); expect(r.cases).toEqual([]); expect(r.errors.join()).toContain(why); });
  it.each(["R: call me on 98765 43210", "R: mail a.b@shop.in", "R: account 123456789012", "R: pay name@okaxis", "R: PAN ABCDE1234F"])("private: %s", t => expect(go(row({ conversation: t })).errors.join()).toContain("Take it out first"));
  it("the same id twice", () => expect(go(row(), row()).errors.join()).toContain("used before"));
  it("reads commas, quotes and line breaks in a cell, and says which column is missing", () => { const head = COLUMNS.join(","); expect(readCsv(`\uFEFF${head}\r\nhu-01,a,b,c,"R: ""hi"", you\nA: ok",,,,,,,,,,\r\n`)[0].conversation).toBe('R: "hi", you\nA: ok'); expect(() => readCsv("id,source\n1,2")).toThrow("missing"); });
});
