// Vitest launcher.
//  1. Normalises the Windows drive letter: Vitest loads itself twice when the
//     cwd is "c:\..." but files resolve to "C:\...", which fails every suite
//     with "failed to find the current suite".
//  2. `run` without --project runs the "unit" and "db" projects one after the
//     other, so PGlite's WASM compile never competes with unit workers for
//     memory (see vitest.config.mts).
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const upperDrive = (p) => p.replace(/^[a-z]:/, (d) => d.toUpperCase());
const cwd = upperDrive(process.cwd());
const bin = upperDrive(fileURLToPath(new URL("../node_modules/vitest/vitest.mjs", import.meta.url)));
const args = process.argv.slice(2);

const vitest = (extra) => spawnSync(process.execPath, [bin, ...extra], { cwd, stdio: "inherit" }).status ?? 1;

const sequential = args[0] === "run" && !args.some((a) => a === "--project" || a.startsWith("--project="));
if (!sequential) process.exit(vitest(args));

for (const project of ["unit", "db"]) {
  const status = vitest([...args, "--project", project]);
  if (status !== 0) process.exit(status);
}
process.exit(0);
