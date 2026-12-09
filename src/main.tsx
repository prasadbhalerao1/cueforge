/**
 * @file Browser entry: mounts the app.
 * Owns: the React root and global styles.
 * Does not: contain UI (App.tsx does).
 * Why: a single entry keeps the initial bundle small; later routes should be lazy-loaded.
 */
// Must stay first: configures zod before any schema module is evaluated.
import "./zod-config.ts";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App.tsx";

import "./styles/globals.css";

try {
  if (localStorage.getItem("cueforge.theme") === "dark")
    document.documentElement.dataset.theme = "dark";
} catch {
  /* Storage is optional. */
}
const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
