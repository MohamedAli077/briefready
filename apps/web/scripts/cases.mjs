// Checks test cases that people wrote in a spreadsheet, and turns them into a file the chat test reads.
//   npm run eval:cases -- eval/human/mine.csv          checks and saves eval/human/mine.cases.jsonl
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { readCases } from "./cases-lib.mjs";
const file = process.argv[2]; if (!file || !existsSync(file)) { console.log("Say which file to check: npm run eval:cases -- eval/human/mine.csv"); process.exit(1); }
try {
  const { cases, errors } = readCases(readFileSync(file, "utf8"), file);
  if (errors.length) { console.log(errors.join("\n") + `\n\n${errors.length} problem${errors.length === 1 ? "" : "s"}. Nothing was saved.`); process.exit(1); }
  const to = file.replace(/\.(?:csv|jsonl)$/i, "") + ".cases.jsonl"; writeFileSync(to, cases.map(c => JSON.stringify(c)).join("\n") + "\n");
  const n = f => cases.filter(f).length; console.log(`${cases.length} cases are fine: ${n(c => c.annotation === "checked")} checked, ${n(c => c.annotation === "draft")} draft (drafts are not scored), ${n(c => c.split === "held-out")} held out.\nSaved in ${to}\nScore them with: npm run eval:chats -- --file ${to}`);
} catch (e) { console.log(e.message + " Nothing was saved."); process.exit(1); }
