import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const alias = { "@": fileURLToPath(new URL("./src", import.meta.url)) };

export default defineConfig({
  resolve: { alias },
  test: {
    environment: "node",
    coverage: {
      provider: "v8",
      include: ["src/lib/**", "scripts/lib/**"],
    },
    projects: [
      {
        resolve: { alias },
        test: {
          name: "unit",
          environment: "node",
          include: ["tests/unit/**/*.test.ts"],
        },
      },
      {
        resolve: { alias },
        test: {
          name: "db",
          environment: "node",
          include: ["tests/db/**/*.test.ts"],
          // PGlite compiles a ~20 MB Postgres WASM module. V8's optimising tier
          // can exhaust the worker's memory ("Fatal process out of memory: Zone")
          // on memory-constrained machines; baseline-only compilation avoids it.
          execArgv: ["--liftoff-only"],
          maxWorkers: 1,
          testTimeout: 30_000,
          hookTimeout: 120_000,
        },
      },
    ],
  },
});
