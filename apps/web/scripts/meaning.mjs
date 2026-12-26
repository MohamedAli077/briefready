// Tests only the meaning check, on points that were labelled before any check saw them. See eval/meaning/README.md.
//   node scripts/meaning.mjs read            the AI reads the chats once, and the points are saved
//   node scripts/meaning.mjs check <tag>     the check answers for every chat, saved under that name (goes on where it stopped)
//   node scripts/meaning.mjs report          counts, without asking an AI
import { build } from "esbuild";
import { spawn } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { pathToFileURL } from "node:url";
const dir = "eval/meaning/", [, , step, tag] = process.argv;
await build({ entryPoints: ["scripts/meaning.ts"], bundle: true, outfile: ".evalbuild/meaning.mjs", format: "esm", platform: "node", logLevel: "error", define: { "import.meta.env": "{}" }, banner: { js: "globalThis.location ??= { origin: '' };" } });
const { pointsOf, read, afterCheck, claimKey } = await import(pathToFileURL(process.cwd() + "/.evalbuild/meaning.mjs"));
const cases = readFileSync(dir + "new-chats.jsonl", "utf8").split(/\r?\n/).filter(Boolean).map(l => JSON.parse(l)), J = (f, d) => (existsSync(dir + f) ? JSON.parse(readFileSync(dir + f, "utf8")) : d), save = (f, x) => writeFileSync(dir + f, JSON.stringify(x, null, 1) + "\n");
const wait = ms => new Promise(r => setTimeout(r, ms));
function ai() {
  const py = spawn("../../services/api/.venv/Scripts/python.exe", ["../../services/api/eval_ai.py"], { stdio: ["pipe", "pipe", "inherit"], env: { ...process.env, PYTHONUTF8: "1", EVAL_READER: "gemini-flash-lite-latest", EVAL_CHECKER: "openai/gpt-oss-120b" } }), it = createInterface({ input: py.stdout })[Symbol.asyncIterator]();
  return { ask: async q => { py.stdin.write(JSON.stringify(q) + "\n"); return JSON.parse((await it.next()).value); }, end: () => py.stdin.end() };
}
async function each(file, make) {
  const got = J(file, {}), a = ai();
  for (const c of cases) {
    if (got[c.id]) continue; const q = make(c); if (!q) continue;
    let r; for (let i = 0; i < 4; i++) { r = await a.ask(q); if (!r.error) break; const l = r.calls?.at(-1); console.log(c.id, r.error); if (l?.day) { a.end(); process.exit(1); } await wait(Math.max(6000, (l?.retryAfter ?? 0) * 1000 + 500)); }
    if (r.error) continue; got[c.id] = r; save(file, got); await wait(q.op === "read" ? 4500 : 9000);
  }
  a.end(); console.log(file, Object.keys(got).length, "of", cases.length);
}
if (step === "read") { await each("reads.json", c => ({ op: "read", text: read(c).ct.text })); const r = J("reads.json", {}); save("points.json", Object.fromEntries(cases.filter(c => r[c.id]).map(c => [c.id, pointsOf(c, r[c.id])]))); }
if (step === "check") { const p = J("points.json", {}); await each(`check-${tag}.json`, c => ({ op: "meaning", text: read(c).ct.text, points: p[c.id] })); }
if (step === "place") { const p = J("points.json", {}); for (const c of cases) for (const x of p[c.id]) if (x.start < 0) { x.start = read(c).ct.text.indexOf(x.quote); if (x.start < 0) throw new Error(c.id + " " + x.quote); } save("points.json", p); }
if (step === "report") {
  // The app's own afterCheck decides what happens to a point, so this counts what a user would see.
  const p = J("points.json", {}), reads = J("reads.json", {});
  for (const t of process.argv.slice(3)) {
    const g = J(`check-${t}.json`, {}), n = { chats: 0, skipped: 0, natural: [0, 0], planted: [0, 0], moved: 0, asked: 0, other: 0, right: [0, 0] }, left = [], lost = [];
    for (const c of cases) {
      if (!g[c.id]) continue; n.chats++;
      const made = new Map(pointsOf(c, reads[c.id]).map(x => [x.id, x])), by = new Map(g[c.id].checks.map(v => [v.id, v]));
      for (const x of p[c.id]) {
        const v = by.get(x.id), r = { id: x.id, category: x.category, text: x.text, status: "Confirmed", evidence: x.quote, start: x.start, end: x.start + x.quote.length, weightKey: x.key ?? undefined, ai: made.get(x.id)?.ai, why: "" };
        const after = afterCheck([r], new Map(v ? [[claimKey(r), v]] : []))[0], asked = after.status !== "Confirmed", moved = !asked && r.weightKey && !after.weightKey;
        const say = `${c.id} ${x.key ?? "-"} | ${x.text} | ${v?.says}${v?.fits === false ? ", other decision" : ""} | ${v?.reason ?? ""}`;
        if (!v) n.skipped++;
        if (x.label === "wrong") { const k = n[x.planted ? "planted" : "natural"]; k[1]++; if (asked) k[0]++; else left.push(say); }
        else if (x.label === "other") { n.other++; if (asked) n.asked++; else if (moved) n.moved++; else left.push(say); }
        else { n.right[1]++; if (asked || moved) { n.right[0]++; lost.push(say + (moved ? " (moved)" : "")); } }
      }
    }
    console.log(`\n## ${t}: ${n.chats} chats, points without an answer ${n.skipped}\nwrong points the app had made, caught: ${n.natural.join(" of ")}\nplanted wrong points, caught: ${n.planted.join(" of ")}\ntrue, but under the wrong decision: ${n.moved} moved, ${n.asked} asked, of ${n.other}\nright points doubted by mistake: ${n.right.join(" of ")}\n-- not caught\n${left.join("\n")}\n-- doubted by mistake\n${lost.join("\n")}`);
  }
}
