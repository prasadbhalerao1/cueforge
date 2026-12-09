/**
 * @file Vite build configuration for the SPA.
 * Owns: plugins (React, Tailwind v4) and build target. Run the full stack locally with `npx vercel dev`.
 * Does not: configure tests (vitest.config.ts does).
 * Why: the SPA and /api share one origin on Vercel, so there is no CORS and one security policy.
 */
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: { target: "es2022", sourcemap: false },
});
