/**
 * @file Navigation shared by the public page, workspace and missing-page view.
 * Owns: access to home, the planner and the theme switch.
 * Does not: resolve routes or start requests.
 * Why: an unfamiliar address should still give organisers a way back to their plan.
 * States: shared header and missing page. A11y: native navigation links and a focusable heading.
 */
import { ThemeToggle } from "./ThemeToggle.tsx";
/**
 * Site header with home navigation and the theme switch.
 * @returns Header.
 */
export function SiteHeader() {
  return (
    <header className="site-header sticky top-0 z-10 flex items-center justify-between border-b border-border py-2">
      <a href="/" className="flex items-center gap-2 text-lg font-semibold">
        <span
          aria-hidden="true"
          className="grid size-8 place-items-center rounded-lg bg-accent text-accent-ink"
        >
          C
        </span>
        Cueforge
      </a>
      <ThemeToggle />
    </header>
  );
}

/**
 * 404 view for unknown paths.
 * @returns Not-found content.
 */
export function NotFound() {
  return (
    <div className="py-12">
      <h1 tabIndex={-1} className="text-3xl font-semibold">
        Page not found
      </h1>
      <p className="mt-3 text-ink-muted">
        This address does not exist. Your saved plan is in the planner.
      </p>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <a
          href="/plan"
          className="inline-flex min-h-11 items-center rounded-lg bg-accent px-4 font-medium text-accent-ink transition-opacity duration-150 hover:opacity-90"
        >
          Go to the planner
        </a>
        <a
          href="/"
          className="inline-flex min-h-11 items-center rounded-lg border border-border px-4 transition-colors duration-150 hover:border-accent"
        >
          Home
        </a>
      </div>
    </div>
  );
}
