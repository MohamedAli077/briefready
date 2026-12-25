// Reads and checks test cases written by people. No network, nothing is sent anywhere.
export const COLUMNS = ["id", "source", "language", "project_type", "conversation", "expected_requirements", "expected_missing", "expected_price", "expected_dates", "expected_exclusions", "expected_change", "notes", "reviewer", "annotation_status", "split"];
export const DECISIONS = ["budget", "deadline", "pages", "content", "hosting", "pay", "gateway", "accounts", "admin", "blog", "contact", "booking", "count", "platform"];
const TYPES = ["website", "ecommerce", "restaurant", "logo", "app", "ml", "video", "marketing", "content"], SOURCES = ["real-anonymised", "written-by-person", "role-play"], STATUS = ["draft", "checked"];
const KINDS = ["within", "defect", "revision", "changed", "new", "over", "maintenance", "urgent", "removed", "later", "settled", "wrong"];

/** CSV as Excel and Google Sheets save it: quotes, commas and line breaks inside a cell, and a BOM. */
export function readCsv(s) {
  const rows = [[]]; let cell = "", inside = false; s = s.replace(/^\uFEFF/, "");
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (inside) { if (c === '"' && s[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') inside = false; else cell += c; }
    else if (c === '"' && !cell) inside = true; else if (c === ",") { rows.at(-1).push(cell); cell = ""; } else if (c === "\n") { rows.at(-1).push(cell.replace(/\r$/, "")); cell = ""; rows.push([]); } else cell += c;
  }
  rows.at(-1).push(cell.replace(/\r$/, "")); if (inside) throw new Error("A quoted cell is never closed.");
  const [head, ...body] = rows.filter(r => r.some(x => x.trim())), names = (head ?? []).map(h => h.trim().toLowerCase());
  const lost = COLUMNS.filter(c => !names.includes(c)); if (lost.length) throw new Error("These columns are missing: " + lost.join(", "));
  return body.map(r => Object.fromEntries(names.map((n, i) => [n, (r[i] ?? "").trim()])));
}
/** Things that show who somebody is. They stop the import: a real chat must be made anonymous first. */
export const PRIVATE = [["an email address", /[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}/i], ["a phone number", /(?<!\d)(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}(?!\d)/], ["a long number, like an account or card", /(?<![\d,.])\d{9,18}(?!\d)/], ["a PAN number", /\b[A-Z]{5}\d{4}[A-Z]\b/], ["a UPI address", /\b[\w.-]{2,40}@(?:ok\w+|ybl|upi|paytm|ibl|axl)\b/i], ["a private web link", /https?:\/\/\S{8,}/i]];
const pairs = s => s.split(";").map(x => x.trim()).filter(Boolean).map(x => { const i = x.indexOf("="); return i < 0 ? [x.toLowerCase(), "yes"] : [x.slice(0, i).trim().toLowerCase(), x.slice(i + 1).trim()]; });
const DATE = /^\d{4}-\d{2}-\d{2}$/, realDay = s => DATE.test(s) && new Date(s + "T00:00:00Z").toISOString().slice(0, 10) === s;

/** One row as a case for the test, or what is wrong with it. */
export function toCase(r) {
  const bad = [], id = r.id ?? "", want = {}, set = (k, v) => { if (!DECISIONS.includes(k)) return bad.push(`“${k}” is not a decision the test knows. Use: ${DECISIONS.join(", ")}`); if (want[k] !== undefined && want[k] !== v) return bad.push(`${k} is labelled twice, as ${want[k]} and ${v}`); want[k] = v; };
  if (!/^[a-z]{2,8}-\d{2,4}$/i.test(id)) bad.push("id must look like hu-01");
  if (!SOURCES.includes(r.source)) bad.push(`source must be one of ${SOURCES.join(", ")}`);
  if (!TYPES.includes(r.project_type)) bad.push(`project_type must be one of ${TYPES.join(", ")}`);
  if (!/^[a-z]{2}(?:-Latn)?$/.test(r.language ?? "")) bad.push("language must be a code like en, hi, te, hi-Latn or te-Latn");
  if (!STATUS.includes(r.annotation_status)) bad.push("annotation_status must be draft or checked");
  if (r.split && !["development", "held-out"].includes(r.split)) bad.push("split must be development or held-out");
  if (r.annotation_status === "checked" && !r.reviewer) bad.push("a checked case needs a reviewer. Initials are enough");
  const chat = (r.conversation ?? "").split(/\r?\n/).map(x => x.trim()).filter(Boolean), odd = chat.find(l => !/^[\p{L}\p{M}][\p{L}\p{M}\d ]{0,30}: \S/u.test(l));
  if (!chat.length) bad.push("conversation is empty"); else if (odd) bad.push(`every line starts with a speaker, like “R: hello”. This one does not: “${odd.slice(0, 40)}”`); else if (!chat.some(l => l.startsWith("R: "))) bad.push("nobody speaks as R, the client");
  if (JSON.stringify(r).length > 20000) bad.push("this case is too long");
  for (const [what, re] of PRIVATE) if ([r.conversation, r.notes, r.reviewer].some(x => re.test(x ?? ""))) bad.push(`it contains ${what}. Take it out first`);
  for (const [k, v] of pairs(r.expected_requirements ?? "")) set(k, v);
  for (const [k] of pairs(r.expected_missing ?? "")) set(k, "?");
  for (const [k, v] of pairs(r.expected_exclusions ?? "")) set(k, v === "later" ? "later" : "no");
  const price = Object.fromEntries(pairs(r.expected_price ?? "")), number = (k, v) => (/^\d+(?:\.\d{1,2})?$/.test(v) ? true : (bad.push(`${k} must be a plain number like 18000`), false));
  for (const k of Object.keys(price)) if (!["budget", "quote", "agreed"].includes(k)) bad.push(`expected_price knows budget, quote and agreed, not “${k}”`);
  if (price.budget && number("budget", price.budget)) set("budget", price.budget); if (price.quote) number("quote", price.quote); if (price.agreed && !["yes", "no"].includes(price.agreed)) bad.push("agreed must be yes or no");
  for (const [k, v] of pairs(r.expected_dates ?? "")) { if (k !== "deadline") bad.push("expected_dates knows deadline only"); else if (!realDay(v)) bad.push(`“${v}” is not a real day written like 2027-01-15`); else set("deadline", v); }
  const kinds = pairs(r.expected_change ?? "").map(([k, v]) => [k, v.split("|").map(x => x.trim())]); let change;
  if (kinds.length) { const wrong = kinds.flatMap(x => x[1]).find(k => !KINDS.includes(k)); if (wrong) bad.push(`“${wrong}” is not a kind of change. Use: ${KINDS.join(", ")}`); if (chat.length !== 2) bad.push("a case about a later request has two lines: the agreed work, then the new message"); else change = { base: chat[0].replace(/^[^:]+: /, ""), msg: chat[1].replace(/^[^:]+: /, ""), kinds: Object.fromEntries(kinds) }; }
  if (!Object.keys(want).length && !change && !price.quote && !price.agreed) bad.push("nothing is labelled, so nothing could be scored");
  return bad.length ? { bad } : { bad, case: { id, group: r.source, lang: r.language, type: r.project_type, ...(change ? { change } : { chat, want }), ...(price.quote ? { quote: price.quote } : {}), ...(price.agreed ? { agreed: price.agreed } : {}), ...(r.notes ? { note: r.notes } : {}), reviewer: r.reviewer, annotation: r.annotation_status, split: r.split || "development" } };
}
/** All rows of a CSV or JSONL file. Nothing is imported when one row is wrong. */
export function readCases(text, name = "x.csv") {
  const rows = /\.jsonl$/i.test(name) ? text.split(/\r?\n/).filter(l => l.trim() && !l.startsWith("//")).map((l, i) => { try { return JSON.parse(l); } catch { throw new Error(`Line ${i + 1} is not valid JSON.`); } }) : readCsv(text);
  const seen = new Set(), errors = [], cases = [];
  rows.forEach((r, i) => { const row = Object.fromEntries(COLUMNS.map(c => [c, Array.isArray(r[c]) ? r[c].join("\n") : String(r[c] ?? "").trim()])), x = toCase(row), at = `Row ${i + 1}${row.id ? ` (${row.id})` : ""}`; if (seen.has(row.id)) x.bad.push("this id was used before"); seen.add(row.id); if (x.bad.length) errors.push(...x.bad.map(b => `${at}: ${b}`)); else cases.push(x.case); });
  return { cases, errors };
}
