import { fileURLToPath } from "node:url";
import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";

const root = fileURLToPath(new URL("./", import.meta.url));

export default defineConfig({
  resolve: {
    alias: { "@": root },
  },
  test: {
    // shortcut: passes with zero unit tests, remove once lib/*.test.ts exist (T1.1)
    passWithNoTests: true,
    projects: [
      {
        extends: true,
        test: { name: "unit", include: ["lib/**/*.test.ts"] },
      },
      {
        extends: true,
        test: {
          name: "db",
          include: ["tests/db/**/*.test.ts"],
          env: loadEnv("test", root, ""),
        },
      },
    ],
  },
});
