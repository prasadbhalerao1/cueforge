/**
 * @file App shell: skip link, header, hero promise, planner (or 404), offline banner and footer with API status.
 * Owns: page layout, today's local date, the route check and the live service status line.
 * Does not: contain feature logic (src/features does).
 * Why: one shell keeps navigation, offline feedback and route boundaries consistent.
 * States: API checking/ready/unreachable, offline, unknown path (404). A11y: skip link, landmarks, one h1,
 * status in live regions.
 */
import { lazy, Suspense, useEffect, useState, useSyncExternalStore } from "react";
import { api } from "./lib/api-client.ts";
import { ChunkErrorBoundary } from "./features/planner/ChunkErrorBoundary.tsx";
import { HowItWorks } from "./features/planner/HowItWorks.tsx";
import { Landing } from "./Landing.tsx";
import { SiteHeader, NotFound } from "./SiteChrome.tsx";
const Planner = lazy(() =>
  import("./features/planner/Planner.tsx").then((module) => ({ default: module.Planner })),
);

type ApiStatus = "checking" | "ready" | "unreachable";

const STATUS_TEXT: Record<ApiStatus, string> = {
  checking: "Checking the service…",
  ready: "Service ready",
  unreachable: "Service unreachable. You can still read your saved plan.",
};

/**
 * Today's date in the visitor's own calendar.
 * @returns "YYYY-MM-DD".
 */
function localToday(): string {
  return new Intl.DateTimeFormat("en-CA").format(new Date());
}

/**
 * Tracks the browser's online state.
 * @returns True while online.
 */
function useOnline(): boolean {
  return useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true,
  );
}

/**
 * Connect browser connectivity changes to the shell.
 * @param update - External store subscriber.
 * @returns Unsubscribe callback.
 */
function subscribeOnline(update: () => void) {
  window.addEventListener("offline", update);
  window.addEventListener("online", update);
  return () => {
    window.removeEventListener("offline", update);
    window.removeEventListener("online", update);
  };
}

/** Planner pages (setup and run); both are served by the same lazily loaded planner. */
const PLANNER_PATHS = new Set(["/plan", "/plan/run"]);

/**
 * Placeholder matching the workspace layout (/plan two-column or /plan/run single-column) while loading.
 * @param props - Route flag.
 * @param props.isRun - True on /plan/run.
 * @returns Fallback layout.
 */
function WorkspaceFallback({ isRun }: { isRun: boolean }) {
  if (isRun) {
    return (
      <section className="min-h-[14rem] pt-8">
        <h1 tabIndex={-1} className="text-4xl font-semibold">
          Your event plan
        </h1>
        <p role="status" className="mt-3 text-ink-muted">
          Opening your plan…
        </p>
      </section>
    );
  }
  return (
    <>
      <h1 tabIndex={-1} className="pt-8 pb-6 text-4xl font-semibold">
        Plan your event
      </h1>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="card min-h-[52rem] p-5 sm:p-6">
          <p role="status" className="text-sm text-ink-muted">
            Opening the planner…
          </p>
        </div>
        <div className="min-w-0 space-y-6">
          <HowItWorks />
        </div>
      </div>
    </>
  );
}

/** Root component. */
export function App() {
  const [status, setStatus] = useState<ApiStatus>("checking");
  const online = useOnline();
  const path = typeof window === "undefined" ? "/" : window.location.pathname;
  const planner = PLANNER_PATHS.has(path);
  useEffect(() => {
    // Planner pages set their own title and focus; this covers the 404 page.
    if (path !== "/" && !planner) {
      document.title = "Page not found · Cueforge";
      document.querySelector<HTMLElement>("main h1")?.focus();
    }
  }, [path, planner]);
  useEffect(() => {
    if (path === "/") return undefined;
    const controller = new AbortController();
    api.health(controller.signal).then(
      () => {
        setStatus("ready");
      },
      () => {
        if (!controller.signal.aborted) setStatus("unreachable");
      },
    );
    return () => {
      controller.abort();
    };
  }, [path]);

  return (
    <>
      <a href="#main" className="skip-link rounded bg-surface px-3 py-2 text-ink">
        Skip to content
      </a>
      <p
        hidden={online}
        data-offline=""
        role="status"
        className="bg-warn px-4 py-2 text-center text-sm text-surface"
      >
        You are offline. Your saved plan is still here; planning resumes when you reconnect.
      </p>
      <SiteHeader />
      <main id="main" tabIndex={-1} className="mx-auto max-w-6xl px-4 pb-16">
        {path === "/" ? (
          <Landing />
        ) : planner ? (
          <ChunkErrorBoundary>
            <Suspense fallback={<WorkspaceFallback isRun={path === "/plan/run"} />}>
              <Planner today={localToday()} />
            </Suspense>
          </ChunkErrorBoundary>
        ) : (
          <NotFound />
        )}
      </main>
      <footer className="mx-auto max-w-6xl px-4 py-8 text-sm text-ink-muted">
        {path === "/" ? (
          <p>Your saved plan stays in this browser.</p>
        ) : (
          <p role="status">{STATUS_TEXT[status]}</p>
        )}
      </footer>
    </>
  );
}
