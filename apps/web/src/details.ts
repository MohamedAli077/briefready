import type { Requirement } from "./types";

/** Separates the original message from each client reply in the analysed text. */
export const SEP = "\n\n— Client reply —\n\n";

const WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, ek: 1, do: 2, teen: 3, chaar: 4, char: 4, paanch: 5, panch: 5, chhe: 6, saat: 7, aath: 8, nau: 9, das: 10 };
/** "five" and "5" are the same number. Returns undefined for anything else. */
export const toNumber = (w: string): number | undefined => (/^\d+$/.test(w) ? +w : WORDS[w.toLowerCase()]);

/** The page names a quote lists: "five pages: Home, Shop and Cart", "Pages: home, shop" or "Home, Menu and Contact pages". */
export function pageNames(quote = ""): string[] {
  const list = quote.match(/pages?\b\s*(?::|,|-|–|are|should be|will be|like|such as)?\s*(.+)$/i)?.[1] ?? quote.match(/^(.+?)\s+pages?\.?$/i)?.[1] ?? "";
  if (!/,|&|\band\b/i.test(list)) return [];
  return list.split(/\s*(?:,|&|\band\b)\s*/i).map(s => s.trim().replace(/[.:]$/, "")).filter(s => s && toNumber(s) === undefined);
}

/** The claim with every detail the client gave, so "5 named pages" always shows which five. */
export function fullText(r: Requirement): string {
  const names = r.weightKey === "pages" && !r.text.includes(":") ? pageNames(r.evidence) : [];
  return names.length > 1 ? `${r.text}: ${names.map(n => n[0].toUpperCase() + n.slice(1)).join(", ")}` : r.text;
}

const MONTH = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
/** One form for every way to write a date, so "20 Jan 2027" equals "January 20, 2027". */
export function dateKey(s: string): string | undefined {
  const m = s.toLowerCase().match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/); if (!m) return;
  const year = s.match(/\b\d{4}\b/)?.[0], day = s.replace(/\b\d{4}\b/, "").match(/\d{1,2}/)?.[0];
  return day && `${year ?? "?"}-${MONTH.indexOf(m[1]) + 1}-${+day}`;
}
/** True when two findings about one decision say the same thing. */
export const sameValue = (a: Requirement, b: Requirement) => fullText(a) === fullText(b) || (a.weightKey === "deadline" && !!dateKey(a.text) && dateKey(a.text) === dateKey(b.text));

export const isConflict = (r: Requirement) => r.status === "Unclear" && /^(?:Conflicting|Possible conflict|Two different|Page count does not match)/i.test(r.text);
export const STATUS_WORD = { Confirmed: "Clear", Unclear: "Vague", Missing: "Missing" } as const;
