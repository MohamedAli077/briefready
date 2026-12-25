// The chat test, scoring method 2. Rules only, free, no internet: npm run eval:chats
//   --file eval/human/cases.jsonl   another file      --estimate   what a live run would ask, without asking anything
//   --live --limit 5                a small pilot with the real AI (it uses your quota), then --live for the rest
//   --reader M --checker M          hold the run to one model for reading and one for the meaning check   --ids a,b   --budget 250   --tag name
import { build } from "esbuild";
import { execFileSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { createInterface } from "node:readline";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
const arg = n => { const i = process.argv.indexOf("--" + n); return i < 0 ? undefined : process.argv[i + 1] ?? ""; }, flag = n => process.argv.includes("--" + n), live = flag("live");
// Only our own made-up files may leave results in folders that git keeps. Anything else can be a private chat: its answers and report go to eval/human, which git ignores.
const file = (arg("file") || "eval/chats/synthetic.jsonl").replace(/\\/g, "/").replace(/^\.\//, ""), made = ["eval/chats/synthetic.jsonl", "eval/chats/fresh.jsonl", "eval/chats/round3-new.jsonl"].includes(file), name = file.split("/").pop().replace(/\.jsonl$/, ""), base = made ? `eval/chats/${name}` : `eval/human/${name}`, store = `${made ? "eval/ai-comparison" : "eval/human"}/${name}${arg("tag") ? "." + arg("tag") : ""}.answers.json`, limit = +(arg("limit") || 999), wait = +(arg("wait") || 20) * 1000;
await build({ entryPoints: ["scripts/score2.ts"], bundle: true, outfile: ".evalbuild/score2.mjs", format: "esm", platform: "node", logLevel: "error", define: { "import.meta.env": "{}" }, banner: { js: "globalThis.location ??= { origin: '' };" } });
const S = await import(pathToFileURL(process.cwd() + "/.evalbuild/score2.mjs"));
const source = readFileSync(file, "utf8"), all = source.split(/\r?\n/).filter(l => l.trim() && !l.startsWith("//")).map(l => JSON.parse(l));
/** Cases written by people count only once a second person has checked the labels. Held-out cases stay closed until they are asked for. */
const open = c => made || c.annotation === "checked", closed = c => c.split === "held-out" && !flag("held-out");
const cases = all.filter(c => open(c) && !closed(c)), drafts = all.filter(c => !open(c)).length, held = all.filter(c => open(c) && closed(c)).length;
const ai = existsSync(store) ? JSON.parse(readFileSync(store, "utf8")) : {}, done = c => ai[c.id]?.raw && ai[c.id]?.meaning, keep = () => { mkdirSync(made ? "eval/ai-comparison" : "eval/human", { recursive: true }); writeFileSync(store, JSON.stringify(ai, null, 1)); };

const sha = s => createHash("sha256").update(s).digest("hex").slice(0, 12), git = (...a) => { try { return execFileSync("git", a, { encoding: "utf8" }).trim(); } catch { return ""; } }, dirty = git("status", "--porcelain", "--", "src", "../../services/api/app").length > 0;
/** The app's own code, as it is on the disk. A run that goes on later must meet the same code. */
const code = () => sha(git("ls-files", "-co", "--exclude-standard", "--", "src", "../../services/api/app").split("\n").filter(f => /\.(?:tsx?|py)$/.test(f)).sort().map(f => f + readFileSync(f, "utf8").replace(/\r\n/g, "\n")).join("\n"));
if (live || flag("estimate")) {
  const ids = arg("ids")?.split(","), todo = cases.filter(c => c.chat && !done(c) && !(flag("read-only") && ai[c.id]?.raw) && (!ids || ids.includes(c.id))).slice(0, limit), asks = todo.reduce((n, c) => n + (ai[c.id]?.raw ? 1 : 2), 0), chars = todo.reduce((n, c) => n + S.size(c), 0), budget = +(arg("budget") || 250);
  console.log(`${todo.length} chats, up to ${asks} questions to the AI, about ${Math.ceil(chars / 1000)} thousand characters of client text plus the fixed instructions each time. At least ${Math.ceil((asks * wait) / 60000)} minutes with the pauses. It never sends more than ${budget} requests in one go.`);
  if (!live) process.exit(0);
  const now = { app: code(), data: sha(source.replace(/\r\n/g, "\n")), reader: arg("reader") ?? "app order", checker: arg("checker") ?? "app order" }, first = ai._runs?.[0];
  for (const k of Object.keys(now)) if (first && first[k] !== now[k]) { console.log(`This run was started with another ${k} (${first[k]}, now ${now[k]}). Use --tag to keep a new run on its own.`); process.exit(1); }
  const run = { ...now, commit: git("rev-parse", "--short", "HEAD"), uncommitted: dirty, method: S.METHOD, node: process.version, started: new Date().toISOString(), requests: 0, pausesMs: 0 }; ai._runs = [...(ai._runs ?? []), run];
  const py = spawn("../../services/api/.venv/Scripts/python.exe", ["../../services/api/eval_ai.py"], { stdio: ["pipe", "pipe", "inherit"], env: { ...process.env, PYTHONUTF8: "1", EVAL_READER: arg("reader") ?? "", EVAL_CHECKER: arg("checker") ?? "" } });
  const lines = createInterface({ input: py.stdout })[Symbol.asyncIterator](), pause = async ms => { run.pausesMs += ms; await new Promise(r => setTimeout(r, ms)); };
  let bad = 0, stop = "";
  /** One question, at most three tries. A failure is written down and never replaced by the rules. */
  const ask = async (c, op, q) => {
    for (let turn = 0; turn < 3 && !stop; turn++) {
      if (run.requests >= budget) { stop = `The limit of ${budget} requests is reached.`; break; }
      py.stdin.write(JSON.stringify({ op, ...q }) + "\n"); const { value, done } = await lines.next(); if (done) throw new Error("The AI helper stopped");
      const r = JSON.parse(value), at = new Date().toISOString(); run.requests += r.calls.length; run.ended = at;
      if (!r.error) { bad = 0; return { ...r, at, tries: turn + 1 }; }
      (ai[c.id] ??= {}).failures = [...(ai[c.id].failures ?? []), { step: op, error: String(r.error).replace(/org_\w+/g, "org").slice(0, 300), ms: r.ms, calls: r.calls, at }]; bad++; keep(); console.log(c.id, op, "failed:", String(r.error).slice(0, 160));
      if (r.final || r.calls.some(x => x.day)) stop = "The free limit for today is used up."; else if (bad >= 4) stop = "Four in a row failed.";
      else await pause(Math.min(90000, Math.max(wait * 2, ...r.calls.map(x => (x.retryAfter ?? 0) * 1000 + 1000))));
    }
  };
  for (const c of todo) {
    const { ct } = S.read(c);
    if (!ai[c.id]?.raw) { const r = await ask(c, "read", { text: ct.text }); if (stop) break; if (!r) continue; const { calls, tries, ...x } = r; ai[c.id] = { ...ai[c.id], ...x, readCalls: calls, readTries: tries }; keep(); }
    if (flag("read-only")) { console.log(c.id, "read by", ai[c.id].by); await pause(wait); continue; } // the second check comes on another day, with the same code
    const points = S.forMeaning(c, ai[c.id]);
    if (!points.length) Object.assign(ai[c.id], { points: [], meaning: [] }); else { const r = await ask(c, "meaning", { text: ct.text, points }); if (stop) break; if (!r) { await pause(wait); continue; } Object.assign(ai[c.id], { points, meaning: r.checks, meaningBy: r.by, meaningMs: r.ms, meaningCalls: r.calls, meaningTries: r.tries, meaningAt: r.at }); }
    keep(); console.log(c.id, "done by", ai[c.id].by, "and", ai[c.id].meaningBy ?? "no check needed"); await pause(wait);
  }
  if (stop) console.log(stop, "Run the same command later: it goes on where it stopped."); py.stdin.end(); keep();
}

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
const to = arg("out") || `${arg("tag") ? store.replace(/\.answers\.json$/, "") : base}.METHOD-${S.METHOD}.md`; if (/FIRST-RUN|\.RESULTS\.md$/.test(to)) throw new Error("That file is a record of an earlier run. Choose another name.");
writeFileSync(to, out.join("\n")); console.log(out.join("\n")); console.log("Saved in " + to);
