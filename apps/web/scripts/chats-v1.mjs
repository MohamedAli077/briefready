// The first scoring method, kept only so that numbers from before can be made again: npm run eval:chats:v1
// It has known faults (see eval/chats/README.md) and saves nothing unless --out names a file.
// The 80-chat test. Rules only: npm run eval:chats . With the real AI (uses your free quota): npm run eval:chats -- --live
// Other files work too: npm run eval:chats -- --file eval/chats/real.jsonl
import { build } from "esbuild";
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
const arg = n => { const i = process.argv.indexOf("--" + n); return i < 0 ? undefined : process.argv[i + 1] ?? ""; }, live = false;
const file = arg("file") || "eval/chats/synthetic.jsonl", store = file.replace(/\.jsonl$/, ".ai.json"), limit = +(arg("limit") || 999), wait = +(arg("wait") || 7) * 1000;
await build({ entryPoints: ["scripts/chat80.ts"], bundle: true, outfile: ".evalbuild/chat80.mjs", format: "esm", platform: "node", logLevel: "error", define: { "import.meta.env": "{}" }, banner: { js: "globalThis.location ??= { origin: '' };" } });
const S = await import(pathToFileURL(process.cwd() + "/.evalbuild/chat80.mjs"));
const all = readFileSync(file, "utf8").split(/\r?\n/).filter(l => l.trim() && !l.startsWith("//")).map(l => JSON.parse(l));
/** Real chats count only once a person has checked the answers. */
const cases = all.filter(c => !file.includes("real") || c.annotation === "checked"), skipped = all.length - cases.length;
const held = c => +c.id.slice(-2) % 2 === 0, ai = existsSync(store) ? JSON.parse(readFileSync(store, "utf8")) : {};

if (live) {
  const py = spawn("../../services/api/.venv/Scripts/python.exe", ["../../services/api/eval_ai.py"], { stdio: ["pipe", "pipe", "inherit"], env: { ...process.env, PYTHONUTF8: "1" } });
  const lines = createInterface({ input: py.stdout })[Symbol.asyncIterator](), pause = ms => new Promise(r => setTimeout(r, ms));
  const ask = async q => { py.stdin.write(JSON.stringify(q) + "\n"); const { value, done } = await lines.next(); if (done) throw new Error("The AI helper stopped"); return JSON.parse(value); };
  let n = 0, bad = 0;
  for (const c of cases) {
    if (!c.chat || (ai[c.id]?.raw && ai[c.id]?.meaning) || n >= limit) continue;
    n++; const { ct } = S.read(c), t0 = Date.now();
    if (!ai[c.id]?.raw) { const r = await ask({ op: "read", text: ct.text }); if (r.error) { console.log(c.id, "no answer:", r.error); ai[c.id] = { failed: r.error }; if (++bad >= 4) { console.log("Four in a row failed, so this stops here. Run the same command later: it goes on where it stopped."); break; } await pause(wait * 2); continue; } bad = 0; ai[c.id] = { ...r, ms: Date.now() - t0 }; }
    await pause(wait);
    const points = S.forMeaning(c, ai[c.id]);
    if (!points.length) ai[c.id].meaning = []; else { const r = await ask({ op: "meaning", text: ct.text, points }); if (r.checks) ai[c.id].meaning = r.checks; else console.log(c.id, "meaning check failed:", r.error); await pause(wait); }
    writeFileSync(store, JSON.stringify(ai, null, 1)); console.log(c.id, "done by", ai[c.id].by);
  }
  py.stdin.end(); writeFileSync(store, JSON.stringify(ai, null, 1));
}

const chats = cases.filter(c => c.chat), withAi = chats.filter(c => ai[c.id]?.raw), withAll = withAi.filter(c => ai[c.id].meaning);
const rules = c => { const t = performance.now(), { a, ct } = S.rulesFor(c), ms = performance.now() - t; return { ...S.score(c, a.reqs, ct.text), ms, injection: a.injection }; };
const text = c => S.read(c).ct.text;
const ARMS = [["A. Rules only", chats, rules], ["B. AI only", withAi, c => S.score(c, S.aiOnly(ai[c.id], text(c)), text(c))], ["C. BriefReady (rules, AI and quote check)", withAi, c => S.score(c, S.together(c, ai[c.id]), text(c))], ["D. BriefReady with the meaning check", withAll, c => S.score(c, S.full(c, ai[c.id]), text(c))]];
const pct = (a, b) => (b ? `${((a / b) * 100).toFixed(0)}% (${a}/${b})` : "no cases");
const f1 = t => { const p = t.confirmed ? t.right / t.confirmed : 0, r = t.wantYes ? t.foundYes / t.wantYes : 0; return p + r ? ((2 * p * r) / (p + r)).toFixed(2) : "none"; };
const sum = (cs, f) => cs.map(f).reduce(S.add, S.zero());
const row = (name, cs, f) => { if (!cs.length) return `| ${name} | 0 | not run | | | | | | |`; const t = sum(cs, f); return `| ${name} | ${cs.length} | ${pct(t.right, t.confirmed)} | ${pct(t.foundYes, t.wantYes)} | ${f1(t)} | ${pct(t.trapFell, t.traps)} | ${pct(t.outFound, t.out)} | ${pct(t.clashFound, t.clash)} | ${pct(t.quotesOk, t.quotes)} |`; };
const HEAD = ["| | Chats | Clear points that are right | Clear points found | F1 | Unclear points wrongly made clear | Refusals and later wishes found | Contradictions found | Quotes that are real |", "|---|---|---|---|---|---|---|---|---|"];
const same = withAll.length ? withAll : null;
const out = [file.includes("synthetic") ? "# 80-chat test: results" : `# Chat test: results for ${file.split("/").pop()}`, "", `Made by \`npm run eval:chats\` on ${new Date().toLocaleDateString("en-CA")}. File: \`${file}\`. ${cases.length} cases${skipped ? `, ${skipped} left out because nobody has checked their labels yet` : ""}.`, "",
  /synthetic|fresh/.test(file) ? "**These chats are made up.** They were written with an AI coding assistant for this test. They are not real client messages, and the labels still need a check by the team and by Hindi and Telugu readers." : "BriefReady does not know where these chats come from. Write down their source and the consent before you publish these numbers.", "",
  "## All chats", "", ...HEAD, ...ARMS.map(([n, cs, f]) => row(n, cs, f)), "",
  ...(same ? ["## The same chats for every version", "", `Only the ${same.length} chats that every version has finished.`, "", ...HEAD, ...ARMS.map(([n, , f]) => row(n, same, f)), ""] : ["The AI rows need `--live`, which uses your free AI quota. Until then they are not available, and no number is claimed for them.", ""]),
  ...(!file.includes("synthetic") ? [] : ["## Even-numbered chats", "", "These were meant to be held back, but their mistakes were read and some were fixed after the first run. They are NOT unseen any more. The only unseen result for this file is the first run, in `synthetic.FIRST-RUN.md`. Every later score is on chats that were already seen.", "", ...HEAD, ...ARMS.map(([n, cs, f]) => row(n, cs.filter(held), f)), ""])];
const best = same && same.length === chats.length ? ARMS[3] : ARMS[0];
const group = (title, key) => [`## By ${title} (${best[0]})`, "", ...HEAD, ...[...new Set(chats.map(c => c[key]))].map(g => row(g, best[1].filter(c => c[key] === g), best[2])), ""];
out.push(...group("kind of chat", "group"), ...group("language", "lang"));
const mo = chats.filter(c => c.quote || c.agreed).map(c => ({ c, ...S.money(c) })), q = mo.filter(m => m.quoteOk !== undefined), ag = mo.filter(m => m.agreedOk !== undefined);
const ch = cases.filter(c => c.change).map(c => ({ c, ...S.change(c) })), T = k => ch.reduce((n, x) => n + x[k], 0), inj = chats.filter(c => c.injection);
const ms = chats.map(c => rules(c).ms).sort((a, b) => a - b), aims = withAi.map(c => ai[c.id].ms).sort((a, b) => a - b), mid = xs => xs[Math.floor(xs.length / 2)];
out.push("## Money, later requests and tricks (always done by rules)", "", "| | Result |", "|---|---|", `| Freelancer’s price kept apart from the budget | ${pct(q.filter(m => m.quoteOk).length, q.length)} |`, `| Knows whether the price was really agreed | ${pct(ag.filter(m => m.agreedOk).length, ag.length)} |`, `| Later requests sorted right | ${pct(T("ok"), T("total"))} |`, `| Extra work: right when it says so | ${pct(T("tp"), T("tp") + T("fp"))} |`, `| Extra work: found | ${pct(T("tp"), T("tp") + T("fn"))} |`, `| Hidden instructions noticed | ${pct(inj.filter(c => rules(c).injection).length, inj.length)} |`, `| Middle reading time, rules | ${mid(ms).toFixed(1)} ms |`, `| Middle reading time, AI | ${aims.length ? (mid(aims) / 1000).toFixed(1) + " s" : "not run"} |`, "");
const wrong = [...best[1].flatMap(c => best[2](c).miss.map(m => [c, m])), ...mo.filter(m => m.quoteOk === false || m.agreedOk === false).map(m => [m.c, `money: ${m.said}, expected quote ${m.c.quote ?? "none"}, agreed ${m.c.agreed ?? "not judged"}`]), ...ch.flatMap(x => x.miss.map(m => [x.c, m]))];
out.push(`## Every mistake (${best[0]}): ${wrong.length} in ${new Set(wrong.map(w => w[0].id)).size} of ${cases.length} cases`, "", ...wrong.map(([c, m]) => `- \`${c.id}\`: ${m}`), "");
const to = arg("out"); console.log(out.join("\n")); if (to) { if (/FIRST-RUN|\.RESULTS\.md$/.test(to)) throw new Error("That file is a record. Choose another name."); writeFileSync(to, out.join("\n")); console.log("Saved in " + to); }
