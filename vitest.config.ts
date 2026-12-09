/**
 * @file Vitest configuration: environments, setup and coverage thresholds.
 * Owns: test projects (node for server/domain, jsdom for UI) and the coverage gates CI enforces.
 * Does not: define tests.
 * Why: coverage floors make "tested" a checked fact, and the domain is held to 100% because it makes every decision.
 */
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: "node",
          environment: "node",
          include: [
            "server/**/*.test.ts",
            "src/domain/**/*.test.ts",
            "src/schemas/**/*.test.ts",
            "src/styles/**/*.test.ts",
          ],
        },
      },
      {
        plugins: [react()],
        test: {
          name: "ui",
          environment: "jsdom",
          include: ["src/**/*.test.tsx", "src/lib/**/*.test.ts", "src/features/**/*.test.ts"],
          setupFiles: ["src/test/setup.ts"],
        },
      },
    ],
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}", "server/**/*.ts"],
      exclude: ["**/*.test.*", "src/test/**", "src/main.tsx", "server/app.ts"],
      thresholds: {
        statements: 90,
        branches: 85,
        functions: 90,
        lines: 90,
        "src/domain/**": { statements: 100, branches: 95, functions: 100, lines: 100 },
      },
    },
  },
});
