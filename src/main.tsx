/**
 * @file Browser entry: mounts the app.
 * Owns: the React root and global styles.
 * Does not: contain UI (App.tsx does).
 * Why: a single entry keeps the initial bundle small; later routes should be lazy-loaded.
 */
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App.tsx";

const root = document.getElementById("root");
if (root) {
  const app = (
    <StrictMode>
      <App />
    </StrictMode>
  );
  createRoot(root).render(app);
}
