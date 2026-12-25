import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { WORDS } from "../src/lang/words";
/** Client pages say every fixed line through t("…"). A line without a translation would show up in English. */
it.each(["src/approval/ClientPage.tsx", "src/approval/HandinPage.tsx", "src/approval/Sections.tsx", "src/asks/AskPage.tsx"])("%s has every line in Hindi and Telugu", f => {
  const s = readFileSync(f, "utf8"), used = [...s.matchAll(/(?:\bt\(|setErr\(|say\(lang, )([^)]*)/g)].flatMap(m => [...m[1].matchAll(/"([A-Z{][^"]{2,})"/g)].map(x => x[1]));
  expect(used.length).toBeGreaterThan(3); expect([...new Set(used)].filter(k => !WORDS[k])).toEqual([]);
});
it("the places for names and amounts are the same in every language", () => { const holes = (s: string) => (s.match(/\{\d\}/g) ?? []).sort().join(); expect(Object.entries(WORDS).filter(([k, v]) => v.some(x => holes(x) !== holes(k))).map(x => x[0])).toEqual([]); });
