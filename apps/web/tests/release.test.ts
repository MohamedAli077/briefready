import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { analyze } from "../src/analyze";
import { clientText, parseChat } from "../src/chat";
import { linesOf, readMoney } from "../src/deal/talk";
import { contextOf } from "../src/when";

/** The fixed release check: see eval/release/fixed-set.json. The expected answers are not changed to fit the code. */
interface Case { text?: string; raw?: string; name?: string; id?: string; type?: string; has?: string[]; no?: string[]; money?: Record<string, string> }
const set = JSON.parse(readFileSync("eval/release/fixed-set.json", "utf8")) as { chats: Case[]; lines: Case[] };
const points = (c: Case) => {
  if (!c.raw) return analyze(c.text!, c.text!.length, c.type).reqs;
  const msgs = parseChat(c.raw), ct = clientText(msgs, { me: "Me" });
  return analyze(ct.text, ct.text.length, c.type, contextOf(msgs, ct.spans, ct.doubts)).reqs;
};
const check = (c: Case) => {
  const said = points(c).filter(r => r.status !== "Missing").map(r => `${r.status[0]} ${r.text}`), shown = said.join("\n");
  const hit = (want: string) => { const m = want.match(/^([CU]) (.*)$/), re = new RegExp(m ? m[2] : want); return said.some(s => (!m || s[0] === m[1]) && re.test(s.slice(2))); };
  for (const w of c.has ?? []) expect(hit(w), `missing: ${w}\n${shown}`).toBe(true);
  for (const w of c.no ?? []) expect(hit(w), `should not be there: ${w}\n${shown}`).toBe(false);
  if (c.money) { const got = readMoney(linesOf({ msgs: parseChat(c.raw!), me: "Me" }, [])).all; for (const [q, role] of Object.entries(c.money)) expect(got.find(m => m.quote.includes(q))?.role, q).toBe(role); }
};
describe("release check: ten chats", () => { it.each(set.chats.map(c => [c.name!, c] as const))("%s", (_n, c) => check(c)); });
describe("release check: single messages", () => { it.each(set.lines.map(c => [c.id!, c.text!, c] as const))("%s: %s", (_i, _t, c) => check(c)); });
