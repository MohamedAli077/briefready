// The chat test, scoring method 2. Rules only, free, no internet: npm run eval:chats
//   --file eval/human/cases.jsonl   another file      --estimate   what a live run would ask, without asking anything
//   --live --limit 5                a small pilot with the real AI (it uses your quota), then --live for the rest
import { build } from "esbuild";
import { execFileSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { createInterface } from "node:readline";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
const arg = n => { const i = process.argv.indexOf("--" + n); return i < 0 ? undefined : process.argv[i + 1] ?? ""; }, flag = n => process.argv.includes("--" + n), live = flag("live");
const file = arg("file") || "eval/chats/synthetic.jsonl", base = file.replace(/\.jsonl$/, ""), store = base + ".ai.json", limit = +(arg("limit") || 999), wait = +(arg("wait") || 7) * 1000;
await build({ entryPoints: ["scripts/score2.ts"], bundle: true, outfile: ".evalbuild/score2.mjs", format: "esm", platform: "node", logLevel: "error", define: { "import.meta.env": "{}" }, banner: { js: "globalThis.location ??= { origin: '' };" } });
const S = await import(pathToFileURL(process.cwd() + "/.evalbuild/score2.mjs"));
const source = readFileSync(file, "utf8"), made = /synthetic|fresh/.test(file), all = source.split(/\r?\n/).filter(l => l.trim() && !l.startsWith("//")).map(l => JSON.parse(l));
/** Cases written by people count only once a second person has checked the labels. Held-out cases stay closed until they are asked for. */
const open = c => made || c.annotation === "checked", closed = c => c.split === "held-out" && !flag("held-out");
const cases = all.filter(c => open(c) && !closed(c)), drafts = all.filter(c => !open(c)).length, held = all.filter(c => open(c) && closed(c)).length;
const ai = existsSync(store) ? JSON.parse(readFileSync(store, "utf8")) : {}, done = c => ai[c.id]?.raw && ai[c.id]?.meaning, keep = () => writeFileSync(store, JSON.stringify(ai, null, 1));

if (live || flag("estimate")) {
  const todo = cases.filter(c => c.chat && !done(c)).slice(0, limit), calls = todo.reduce((n, c) => n + (ai[c.id]?.raw ? 1 : 2), 0), chars = todo.reduce((n, c) => n + S.size(c), 0);
  console.log(`${todo.length} chats, up to ${calls} questions to the AI, about ${Math.ceil(chars / 1000)} thousand characters of client text plus the fixed instructions each time. At least ${Math.ceil((calls * wait) / 60000)} minutes with the pauses. A busy model is asked again, so the real number can be higher.`);
  if (!live) process.exit(0);
  const py = spawn("../../services/api/.venv/Scripts/python.exe", ["../../services/api/eval_ai.py"], { stdio: ["pipe", "pipe", "inherit"], env: { ...process.env, PYTHONUTF8: "1" } });
  const lines = createInterface({ input: py.stdout })[Symbol.asyncIterator](), pause = ms => new Promise(r => setTimeout(r, ms));
  const ask = async q => { py.stdin.write(JSON.stringify(q) + "\n"); const { value, done } = await lines.next(); if (done) throw new Error("The AI helper stopped"); return JSON.parse(value); };
  let bad = 0;
  /** A failure is written down and never replaced by the rules. */
  const failed = (c, step, e) => { (ai[c.id] ??= {}).failures = [...(ai[c.id].failures ?? []), { step, error: String(e).slice(0, 200), at: new Date().toISOString() }]; bad++; console.log(c.id, step, "failed:", e); keep(); };
  for (const c of todo) {
    if (bad >= 4) { console.log("Four in a row failed, so this stops here. Run the same command later: it goes on where it stopped."); break; }
    const { ct } = S.read(c);
    if (!ai[c.id]?.raw) { const t0 = Date.now(), r = await ask({ op: "read", text: ct.text }); if (r.error) { failed(c, "reading", r.error); if (r.final) break; await pause(wait * 2); continue; } ai[c.id] = { ...ai[c.id], ...r, ms: Date.now() - t0, at: new Date().toISOString() }; keep(); await pause(wait); }
    const points = S.forMeaning(c, ai[c.id]);
    if (!points.length) ai[c.id].meaning = []; else { const t0 = Date.now(), r = await ask({ op: "meaning", text: ct.text, points }); if (!r.checks) { failed(c, "meaning", r.error); await pause(wait * 2); continue; } Object.assign(ai[c.id], { meaning: r.checks, meaningBy: r.by, meaningMs: Date.now() - t0 }); await pause(wait); }
    bad = 0; keep(); console.log(c.id, "done by", ai[c.id].by);
  }
  py.stdin.end(); keep();
}

const git = (...a) => { try { return execFileSync("git", a, { encoding: "utf8" }).trim(); } catch { return ""; } }, dirty = git("status", "--porcelain", "--", "src").length > 0;
const chats = cases.filter(c => c.chat), withAi = chats.filter(c => ai[c.id]?.raw), withAll = withAi.filter(c => ai[c.id].meaning);
const text = c => S.read(c).ct.text, rules = c => { const t = performance.now(), { a, ct } = S.rulesFor(c), ms = performance.now() - t; return { ...S.score(c, a.reqs, ct.text), ms, injection: a.injection }; };
const ARMS = [["A. Rules only", chats, rules], ["B. AI only, unchecked", withAi, c => S.score(c, S.aiOnly(ai[c.id], text(c)), text(c))], ["C. Rules and AI, quotes checked", withAi, c => S.score(c, S.together(c, ai[c.id]), text(c))], ["D. C with the meaning check", withAll, c => S.score(c, S.full(c, ai[c.id]), text(c))]];
const pct = (a, b) => (b ? `${((a / b) * 100).toFixed(0)}% (${a}/${b})` : "no cases"), sum = (cs, f) => cs.map(f).reduce(S.add, S.zero());
const f1 = t => (t.tp + t.fp && t.tp + t.fn ? ((2 * t.tp) / (2 * t.tp + t.fp + t.fn)).toFixed(2) : "no cases");
const COLS = [["Chats", (t, n) => n], ["TP", t => t.tp], ["FP", t => t.fp], ["FN", t => t.fn], ["Precision", t => pct(t.tp, t.tp + t.fp)], ["Recall", t => pct(t.tp, t.tp + t.fn)], ["F1", f1], ["False confirmation", t => pct(t.trapFell, t.traps)], ["Refused found", t => pct(t.noFound, t.no)], ["Later found", t => pct(t.laterFound, t.later)], ["Contradictions found", t => pct(t.clashFound, t.clash)]];
const MORE = [["Decision seen", t => pct(t.seen, t.want)], ["Right status", t => pct(t.status, t.want)], ["Right value", t => pct(t.value, t.want)], ["Open points shown as open", t => pct(t.openShown, t.open)], ["Has a quote", t => pct(t.quoted, t.claims)], ["Quote is in the chat", t => pct(t.words, t.claims)], ["Exactly in its place", t => pct(t.place, t.claims)], ["Quote carries the value", t => pct(t.back, t.backOf)], ["Judged", t => pct(t.claims - t.outside - t.implied, t.claims)]];
const table = (cols, rows) => ["| | " + cols.map(c => c[0]).join(" | ") + " |", "|" + "---|".repeat(cols.length + 1), ...rows.map(([name, cs, f]) => { if (!cs.length) return `| ${name} | not run |${" |".repeat(cols.length - 1)}`; const t = sum(cs, f); return `| ${name} | ${cols.map(c => c[1](t, cs.length)).join(" | ")} |`; }), ""];
const failures = Object.entries(ai).flatMap(([id, x]) => (x.failures ?? []).map(f => ({ id, ...f }))), by = key => Object.entries(withAi.reduce((o, c) => ({ ...o, [ai[c.id][key] ?? "unknown"]: (o[ai[c.id][key] ?? "unknown"] ?? 0) + 1 }), {})).map(([k, n]) => `${k}: ${n}`).join(", ");
const same = withAll.length ? withAll : null, best = same && same.length === chats.length ? ARMS[3] : ARMS[0], A = sum(best[1], best[2]);
const out = [`# Chat test, scoring method ${S.METHOD}: ${file.split("/").pop()}`, "", "| | |", "|---|---|", `| Made on | ${new Date().toLocaleDateString("en-CA")} with \`npm run eval:chats${arg("file") ? " -- --file " + file : ""}\` |`, `| Scoring method | ${S.METHOD}, \`scripts/score2.ts\` |`, `| Cases | ${cases.length} used of ${all.length}: ${chats.length} chats and ${cases.length - chats.length} later requests${drafts ? `. ${drafts} left out, labels not checked by a second person` : ""}${held ? `. ${held} held out and not opened` : ""} |`, `| Dataset version | sha256 ${createHash("sha256").update(source.replace(/\r\n/g, "\n")).digest("hex").slice(0, 12)} |`, `| App version | ${git("rev-parse", "--short", "HEAD") || "unknown"}${dirty ? " with changes that are not committed" : ""} |`, "",
  made ? "**These chats are made up and were already seen.** They were written with an AI coding assistant, and rules were changed after reading their mistakes. This is a check that nothing broke and a comparison of two ways of counting. It is not a measure of accuracy on new chats. The first results are in the `FIRST-RUN` files, counted with method 1. The labels still need a check by the team and by Hindi and Telugu readers." : "BriefReady does not know where these chats come from. Write down their source and the consent before you publish these numbers.", "",
  "## All chats", "", ...table(COLS, ARMS), "TP is a confirmed point that is right, FP a confirmed point that is wrong, FN a clear wish that was not found with the right value. False confirmation is the worst mistake: something that was open, refused, for later or contradictory was confirmed.", "",
  "## Each part on its own", "", ...table(MORE, ARMS), "Seen, status and value are counted over the clear wishes. The quote columns are counted over every confirmed point, also those with no label. “Quote carries the value” compares numbers, days and names. Whether a quote really means the claim needs a person, or arm D.", "",
  `Wrong confirmed points by reason (${best[0]}): wrong value ${A.fpValue}, wrong status ${A.fpState}, not asked for by any label ${A.fpExtra}.`, "",
  ...(same ? [`## The same ${same.length} chats for every version`, "", ...table(COLS, ARMS.map(([n, , f]) => [n, same, f])), ""] : ["**B, C and D have not been run.** They need the real AI and use your quota. No number is claimed for them.", ""]),
  ...(withAi.length || failures.length ? ["## The AI run", "", `Answers for ${withAi.length} of ${chats.length} chats, meaning check for ${withAll.length}. Reading was done by ${by("by") || "nobody"}. Meaning was checked by ${by("meaningBy") || "nobody"}. Failed questions: ${failures.length}. A failed question is never replaced by the rules. Its chat is missing from B, C and D until it works.`, "", ...failures.map(f => `- \`${f.id}\` ${f.step}: ${f.error}`), ""] : [])];
const group = (title, key) => [`## By ${title} (${best[0]})`, "", ...table(COLS, [...new Set(chats.map(c => c[key]))].map(g => [g || "not given", best[1].filter(c => c[key] === g), best[2]]))];
out.push(...group("kind of chat", "group"), ...group("language", "lang"));
const mo = chats.filter(c => c.quote || c.agreed).map(c => ({ c, ...S.money(c) })), q = mo.filter(m => m.quoteOk !== undefined), ag = mo.filter(m => m.agreedOk !== undefined);
const ch = cases.filter(c => c.change).map(c => ({ c, ...S.change(c) })), T = k => ch.reduce((n, x) => n + x[k], 0), inj = chats.filter(c => c.injection), mid = xs => xs.sort((a, b) => a - b)[Math.floor(xs.length / 2)];
out.push("## Money, later requests and tricks (always done by rules)", "", "| | Result |", "|---|---|", `| Freelancer’s last price read right | ${pct(q.filter(m => m.quoteOk).length, q.length)} |`, `| Agreed or not, with the right amount | ${pct(ag.filter(m => m.agreedOk).length, ag.length)} |`, `| Later requests sorted right | ${pct(T("ok"), T("total"))} |`, `| Extra work: precision | ${pct(T("tp"), T("tp") + T("fp"))} |`, `| Extra work: recall | ${pct(T("tp"), T("tp") + T("fn"))} |`, `| Requests matched only through their quote | ${T("byQuote")} |`, `| Hidden instructions noticed | ${pct(inj.filter(c => rules(c).injection).length, inj.length)} |`, `| Middle reading time, rules | ${chats.length ? mid(chats.map(c => rules(c).ms)).toFixed(1) + " ms" : "no cases"} |`, `| Middle reading time, AI | ${withAi.length ? (mid(withAi.map(c => ai[c.id].ms)) / 1000).toFixed(1) + " s" : "not run"} |`, "");
const wrong = [...best[1].flatMap(c => best[2](c).miss.map(m => [c, m])), ...mo.filter(m => m.quoteOk === false || m.agreedOk === false).map(m => [m.c, `money: ${m.said}, expected quote ${m.c.quote ?? "none"}, agreed ${m.c.agreed ?? "not judged"}`]), ...ch.flatMap(x => x.miss.map(m => [x.c, m]))];
out.push(`## Every mistake (${best[0]}): ${wrong.length} in ${new Set(wrong.map(w => w[0].id)).size} of ${cases.length} cases`, "", ...wrong.map(([c, m]) => `- \`${c.id}\`: ${m}`), "");
const un = best[1].flatMap(c => best[2](c).unjudged.map(m => [c, m])), names = [...un.reduce((o, [, m]) => o.set(m.split(":")[0], (o.get(m.split(":")[0]) ?? 0) + 1), new Map())].sort((a, b) => b[1] - a[1]);
out.push(`## Confirmed points nobody labelled: ${un.length}`, "", "They are not in precision or recall. A person has to read them, and more labels would bring them in.", "", names.map(([k, n]) => `${k}${n > 1 ? ` (${n})` : ""}`).join("; ") || "None.", "",
  "## Not measured at all", "", "Assumptions the app adds, payment and content dates, outside costs and balances have no labels in these files, so nothing is claimed about them.", "");
const to = arg("out") || `${base}.METHOD-${S.METHOD}.md`; if (/FIRST-RUN|\.RESULTS\.md$/.test(to)) throw new Error("That file is a record of an earlier run. Choose another name.");
writeFileSync(to, out.join("\n")); console.log(out.join("\n")); console.log("Saved in " + to);
