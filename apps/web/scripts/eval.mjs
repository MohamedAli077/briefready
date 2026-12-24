// Runs the analysis engine on eval/cases.json and prints measured results. Usage: npm run eval
import { build } from "esbuild";
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
await build({ entryPoints: ["src/analyze.ts", "src/evidence.ts"], bundle: false, outdir: ".evalbuild", format: "esm", platform: "node", logLevel: "error" }).catch(() => {});
await build({ entryPoints: ["scripts/entry.ts"], bundle: true, outfile: ".evalbuild/bundle.mjs", format: "esm", platform: "node", logLevel: "error" });
const { analyze, readiness, checkEvidence, checkChange, parseChat, clientText, scopeHistory, insertTranscripts } = await import(pathToFileURL(process.cwd() + "/.evalbuild/bundle.mjs"));
const cases = JSON.parse(readFileSync("eval/cases.json", "utf8"));
const SEP = "\n\n— Client reply —\n\n";
const has = (reqs, status, sub) => reqs.some(r => r.status === status && ((r.evidence ?? "").toLowerCase().includes(sub.toLowerCase()) || r.text.toLowerCase().includes(sub.toLowerCase())));
const T = { confirm: [0, 0], unclear: [0, 0], missing: [0, 0], notMissing: [0, 0], deny: [0, 0] };
let evTotal = 0, evBad = 0, chkFail = 0, chkWarn = 0, chkTotal = 0, injOk = 0, injTotal = 0, pass = 0, countable = 0;
const rows = [];
for (const c of cases) {
  const text = c.reply ? c.text + SEP + c.reply : c.text;
  const a = analyze(text, c.reply ? c.text.length + SEP.length - 1 : text.length);
  const fails = [];
  const tick = (k, ok, msg) => { T[k][1]++; if (ok) T[k][0]++; else fails.push(msg); };
  for (const s of c.confirm) tick("confirm", has(a.reqs, "Confirmed", s), `Confirmed: ${s}`);
  for (const s of c.unclear) tick("unclear", has(a.reqs, "Unclear", s), `Unclear: ${s}`);
  for (const k of c.missing) tick("missing", a.reqs.some(r => r.status === "Missing" && r.weightKey === k), `Missing: ${k}`);
  for (const k of c.notMissing) tick("notMissing", !a.reqs.some(r => r.status === "Missing" && r.weightKey === k), `Not missing: ${k}`);
  for (const s of c.deny) tick("deny", !a.reqs.some(r => r.status === "Confirmed" && !r.text.startsWith("Excluded") && r.text.toLowerCase().includes(s.toLowerCase())), `Must not confirm: ${s}`);
  if (c.injection) { injTotal++; if (a.injection) injOk++; else fails.push("Injection not flagged"); }
  for (const r of a.reqs) {
    if (r.evidence) { evTotal++; if (text.slice(r.start, r.end) !== r.evidence) evBad++; }
    if (r.status !== "Missing") { const k = checkEvidence(r, text); chkTotal++; if (k.support === "fail") chkFail++; if (k.support === "warn") chkWarn++; }
  }
  countable++; if (!fails.length) pass++;
  rows.push({ id: c.id, ok: !fails.length, known: !!c.known, fails, note: c.note });
}
const cc = JSON.parse(readFileSync("eval/change-cases.json", "utf8"));
let ccPass = 0; const ccRows = [];
for (const c of cc) {
  const base = c.reply ? c.original + SEP + c.reply : c.original;
  const signed = analyze(base, c.reply ? c.original.length + SEP.length - 1 : base.length).reqs;
  const got = checkChange(signed, c.msg, "ecommerce_or_auto" === 1 ? "" : analyze(base).projectType);
  const fails = [];
  for (const [k, sub] of c.expect) if (!got.some(g => g.kind === k && (g.label + " " + g.quote).toLowerCase().includes(sub.toLowerCase()))) fails.push(`${k}: ${sub}`);
  for (const k of c.noKinds ?? []) if (got.some(g => g.kind === k)) fails.push(`unexpected ${k}`);
  if (!fails.length) ccPass++;
  ccRows.push(`- ${fails.length ? "FAIL" : "PASS"} \`${c.id}\`${fails.length ? ": " + fails.join("; ") : ""}`);
}
const chc = JSON.parse(readFileSync("eval/chat-cases.json", "utf8"));
let chPass = 0; const chRows = [];
for (const c of chc) {
  const f = []; const m = parseChat(c.raw); const ct = clientText(m, { me: c.me, exclude: c.exclude, from: c.from });
  if (m.length !== c.msgs) f.push(`messages ${m.length} != ${c.msgs}`);
  if (ct.count !== c.client) f.push(`client messages ${ct.count} != ${c.client}`);
  if (c.contains && !ct.text.includes(c.contains)) f.push("multi-line text lost");
  const type = analyze(ct.text).projectType;
  const h = scopeHistory(ct.spans.map(s => ({ label: s.msg.date, text: s.msg.text })), type);
  for (const [k, sub] of c.history) if (!h.some(v => v.events.some(e => e.kind === k && e.label.includes(sub)))) f.push(`history ${k}: ${sub}`);
  const fin = analyze(ct.text, ct.text.length, type).reqs;
  for (const t of c.final ?? []) if (!fin.some(r => r.status === "Confirmed" && r.text === t)) f.push(`final: ${t}`);
  for (const t of c.notFinal ?? []) if (fin.some(r => r.status === "Confirmed" && r.text === t)) f.push(`must not confirm: ${t}`);
  if (c.transcripts) {
    const m2 = parseChat(insertTranscripts(c.raw, c.transcripts)); const ct2 = clientText(m2, { me: c.me });
    if (ct2.count !== c.clientAfter) f.push(`after transcripts ${ct2.count} != ${c.clientAfter}`);
    const fin2 = analyze(ct2.text).reqs;
    for (const t of c.finalAfter ?? []) if (!fin2.some(r => r.status === "Confirmed" && r.text === t)) f.push(`after transcripts: ${t}`);
  }
  if (!f.length) chPass++;
  chRows.push(`- ${f.length ? "FAIL" : "PASS"} \`${c.id}\`${f.length ? ": " + f.join("; ") : ""}`);
}
const pct = ([a, b]) => (b ? ((a / b) * 100).toFixed(1) + "% (" + a + "/" + b + ")" : "n/a");
const unexpected = rows.filter(r => !r.ok && !r.known);
const out = [
  "# Evaluation results (rule-based engine)", "",
  `Cases: ${cases.length}. Passed completely: ${pass}. Failed: ${rows.filter(r => !r.ok).length} (${rows.filter(r => !r.ok && r.known).length} are documented known limitations).`, "",
  "| Metric | Result |", "|---|---|",
  `| Confirmed items found | ${pct(T.confirm)} |`, `| Unclear items found | ${pct(T.unclear)} |`, `| Missing decisions found | ${pct(T.missing)} |`,
  `| Settled decisions not wrongly asked again | ${pct(T.notMissing)} |`, `| Invented items kept out of Confirmed | ${pct(T.deny)} |`,
  `| Quotes that exist at their recorded position | ${evTotal - evBad}/${evTotal} |`,
  `| Evidence check failures (of ${chkTotal} cited items) | ${chkFail} failed, ${chkWarn} warned |`,
  `| Prompt-injection cases flagged | ${injOk}/${injTotal} |`, "",
  `| Change-request cases passed | ${ccPass}/${cc.length} |`,
  `| WhatsApp chat cases passed | ${chPass}/${chc.length} |`, "",
  "## Case details", "", ...rows.map(r => `- ${r.ok ? "PASS" : r.known ? "KNOWN LIMIT" : "FAIL"} \`${r.id}\`${r.fails.length ? ": " + r.fails.join("; ") : ""}${r.note ? " (" + r.note + ")" : ""}`), "",
  "## Change-request check", "", ...ccRows, "",
  "## WhatsApp chat import and history", "", ...chRows, "",
  "These cases were written by the team and tuned while building the engine, so the numbers describe the built-in rules only, not the AI service.", "",
].join("\n");
writeFileSync("eval/RESULTS.md", out);
console.log(out);
process.exit(unexpected.length || ccPass < cc.length || chPass < chc.length ? 1 : 0);
