// Runs every check, one after the other: node verify.mjs
// Stops with an error code when one of them fails. No AI key and no internet are needed once the packages are installed.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url)), web = join(root, "apps", "web"), api = join(root, "services", "api"), win = process.platform === "win32";
const python = join(api, ".venv", win ? "Scripts/python.exe" : "bin/python");
if (!existsSync(join(web, "node_modules"))) { console.error("First run `npm install` in apps/web, or start.bat."); process.exit(1); }
if (!existsSync(python)) { console.error("First make the Python environment in services/api (see README), or run start.bat."); process.exit(1); }

const bin = (...p) => join(web, "node_modules", ...p);
const steps = [
  ["Website: types", process.execPath, [bin("typescript", "bin", "tsc"), "--noEmit"], web],
  ["Website: tests", process.execPath, [bin("vitest", "vitest.mjs"), "run", "--minWorkers=1", "--maxWorkers=2"], web],
  ["Website: rule cases", process.execPath, [join("scripts", "eval.mjs")], web],
  ["Website: build", process.execPath, [bin("vite", "bin", "vite.js"), "build"], web],
  ["Server: tests", python, ["-m", "pytest", "-q"], api],
];
const result = steps.map(([name, cmd, args, cwd]) => {
  console.log(`\n=== ${name}`);
  const r = spawnSync(cmd, args, { cwd, stdio: ["ignore", "inherit", "inherit"] });
  return [name, r.status === 0];
});
console.log("\n--- Result");
for (const [name, ok] of result) console.log(`${ok ? "PASS" : "FAIL"}  ${name}`);
console.log("Not checked here: code style (no linter is set up), the live AI, and the pages in a browser.");
process.exit(result.every(([, ok]) => ok) ? 0 : 1);
