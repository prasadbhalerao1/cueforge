/**
 * @file Which planner page is showing: event setup (/plan) or the run and plan (/plan/run).
 * Owns: reading the page from the URL, moving between the two with history entries, and Back/Forward support.
 * Does not: decide when to move (use-planner.ts does) or render pages (Planner.tsx, RunPage.tsx).
 * Why: setup and results are separate pages with their own URLs, so Back returns to the form and a reload keeps
 * the user on the page they were looking at.
 */
import { useCallback, useSyncExternalStore } from "react";

/** The two planner pages. */
export type PlannerView = "setup" | "run";

/** URL of each page. */
const VIEW_PATH: Record<PlannerView, string> = { setup: "/plan", run: "/plan/run" };

/** Fired after an in-app navigation, because pushState does not fire popstate. */
const NAVIGATE_EVENT = "cueforge:navigate";

/**
 * The page the current URL points at.
 * @returns Planner view.
 */
function currentView(): PlannerView {
  return window.location.pathname === VIEW_PATH.run ? "run" : "setup";
}

/**
 * Subscribes to URL changes from Back/Forward and in-app navigation.
 * @param update - Store subscriber.
 * @returns Unsubscribe callback.
 */
function subscribe(update: () => void) {
  window.addEventListener("popstate", update);
  window.addEventListener(NAVIGATE_EVENT, update);
  return () => {
    window.removeEventListener("popstate", update);
    window.removeEventListener(NAVIGATE_EVENT, update);
  };
}

/**
 * Current planner page and a function to move to another one.
 * @returns The view and `go`.
 */
export function usePlannerView(): { view: PlannerView; go: (next: PlannerView) => void } {
  const view = useSyncExternalStore(subscribe, currentView, () => "setup" as const);
  const go = useCallback((next: PlannerView) => {
    if (currentView() === next) return;
    window.history.pushState({}, "", VIEW_PATH[next]);
    window.dispatchEvent(new Event(NAVIGATE_EVENT));
  }, []);
  return { view, go };
}
