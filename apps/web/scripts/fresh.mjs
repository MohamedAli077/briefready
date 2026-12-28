// Reads a frozen file of messages (language, message, what must be there, what must not be there) with the rules only.
// node scripts/fresh.mjs <file.tsv> <bundle with run()> : prints every row, and the counts for each language.
import fs from "node:fs"; import { pathToFileURL } from "node:url";
const [file, bundle] = process.argv.slice(2), { run } = await import(pathToFileURL(bundle)), sum = {};
for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/).filter(Boolean)) {
  const [lang, msg, must = "", never = ""] = line.split("\t"), got = run(msg).reqs.filter(r => r.status !== "Missing").map(r => (r.status === "Confirmed" ? "C " : "U ") + r.text);
  const hit = (p, start) => got.some(g => new RegExp((start ? "^" : "") + p.trim(), "i").test(g));
  const wrong = never.split(";").filter(Boolean).filter(p => hit(p, /^[CU\[]/.test(p))), missed = must.split(";").filter(Boolean).filter(p => !hit(p, true));
  const kind = wrong.length ? "serious" : missed.length ? "missed" : "right";
  for (const k of [lang, "all"]) { sum[k] ??= { right: 0, missed: 0, serious: 0 }; sum[k][kind]++; }
  console.log(`${kind}\t${lang}\t${msg}\n\t${got.join(" ; ")}${missed.length ? "\n\tmissing: " + missed.join(" ; ") : ""}${wrong.length ? "\n\twrong: " + wrong.join(" ; ") : ""}`);
}
console.log(JSON.stringify(sum));
