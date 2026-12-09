/**
 * @file Browser interactions shared by the static landing and React workspace.
 * Owns: theme preference and the one-time review animation.
 * Does not: load React, plan data or contact the API.
 * Why: public visitors need links and a theme switch before they need a planner.
 */
const THEME_KEY = "cueforge.theme";

/**
 * Read the applied theme, defaulting to light during static rendering.
 * @returns Whether the current document uses dark mode.
 */
export function isDark(): boolean {
  return typeof document !== "undefined" && document.documentElement.dataset.theme === "dark";
}

/** Restores the visitor's theme when browser storage is available. */
export function restoreTheme(): void {
  try {
    if (localStorage.getItem(THEME_KEY) === "dark") document.documentElement.dataset.theme = "dark";
  } catch {
    /* A storage restriction leaves the default light theme in place. */
  }
}

/**
 * Applies and remembers the opposite theme.
 * @returns Whether dark mode is now active.
 */
export function toggleTheme(): boolean {
  const dark = !isDark();
  const next = dark ? "dark" : "light";
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {
    /* The current page still updates. */
  }
  return dark;
}

/**
 * Starts the illustrative handoff when the reader reaches it.
 * @param list - Review steps, if present.
 * @returns Cleanup for a React unmount. Static documents keep their observer until first view.
 */
export function observeReview(list: HTMLElement | null) {
  if (!list || typeof IntersectionObserver === "undefined") return undefined;
  const observer = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) {
      list.dataset.visible = "true";
      observer.disconnect();
    }
  });
  observer.observe(list);
  return () => {
    observer.disconnect();
  };
}
