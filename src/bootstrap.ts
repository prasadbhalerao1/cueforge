/**
 * @file Enhance the prerendered public page or start the interactive workspace.
 * Owns: choosing the browser entry point and wiring the static page's controls.
 * Does not: rebuild public markup, validate events or fetch a plan.
 * Why: reading an example should cost one HTML document and a small script.
 * States: static home or interactive route. A11y: native links, pressed state and offline status.
 */
import "./styles/globals.css";
import { isDark, observeReview, restoreTheme, toggleTheme } from "./lib/public-page.ts";

restoreTheme();
if (location.pathname === "/" && document.getElementById("root")?.dataset.prerender === "home") {
  const button = document.querySelector<HTMLButtonElement>("[data-theme-toggle]");
  button?.setAttribute("aria-pressed", String(isDark()));
  button?.addEventListener("click", () => {
    button.setAttribute("aria-pressed", String(toggleTheme()));
  });
  observeReview(document.querySelector("[data-review]"));
  const banner = document.querySelector<HTMLElement>("[data-offline]");
  const updateOnline = () => {
    if (banner) banner.hidden = navigator.onLine;
  };
  updateOnline();
  window.addEventListener("online", updateOnline);
  window.addEventListener("offline", updateOnline);
} else {
  void import("./main.tsx").catch(() => {
    const root = document.getElementById("root");
    if (!root) return;
    const message = document.createElement("p");
    message.textContent = "The planner could not load. Check your connection and try again.";
    message.setAttribute("role", "alert");
    const retry = document.createElement("button");
    retry.textContent = "Reload planner";
    retry.className = "min-h-11 rounded-lg bg-accent px-4 text-accent-ink";
    retry.onclick = () => {
      location.reload();
    };
    root.replaceChildren(message, retry);
  });
}
