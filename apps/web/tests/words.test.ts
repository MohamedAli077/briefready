import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { known, turned } from "../src/lang";
import { WORDS } from "../src/lang/words";
/** Client pages say every fixed line through t("…"). A line without a translation would show up in English. */
it.each(["src/approval/ClientPage.tsx", "src/approval/HandinPage.tsx", "src/approval/Sections.tsx", "src/asks/AskPage.tsx"])("%s has every line in Hindi and Telugu", f => {
  const s = readFileSync(f, "utf8"), used = [...s.matchAll(/(?:\bt\(|setErr\(|say\(lang, )([^)]*)/g)].flatMap(m => [...m[1].matchAll(/"([A-Z{][^"]{2,})"/g)].map(x => x[1]));
  expect(used.length).toBeGreaterThan(3); expect([...new Set(used)].filter(k => !WORDS[k])).toEqual([]);
});
it("the places for names and amounts are the same in every language", () => { const holes = (s: string) => (s.match(/\{\d\}/g) ?? []).sort().join(); expect(Object.entries(WORDS).filter(([k, v]) => v.some(x => holes(x) !== holes(k))).map(x => x[0])).toEqual([]);
  // "You" is the freelancer in the app and the client on the client's page. The same line must not give the client the freelancer's job.
  expect(turned("Domain: the client. Hosting: you arrange it")).toBe("Domain: you take care of it. Hosting: the freelancer arranges it");
  expect(turned("Hosting and domain: you arrange them", "I")).toBe("Hosting and domain: I arrange them");
  expect(turned("Hosting: you arrange it. Domain: the client", "Ali", "Meera")).toBe("Hosting: Ali arranges it. Domain: Meera");
  expect(turned("Ad spend: paid by the client, separate from your fee")).toBe("Ad spend: paid by you, separate from the freelancer’s fee");
  expect(turned("Payment by UPI")).toBe("Payment by UPI");
  for (const x of ["Domain: the client. Hosting: you arrange it", "Hosting and domain: you arrange them", "Ad spend: paid by the client, separate from your fee"]) { expect(known(x, "hi")).toMatch(/फ़्रीलांसर/); expect(known(x, "te")).toMatch(/ఫ్రీలాన్సర్/); }
});
