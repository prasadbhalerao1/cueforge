/**
 * @file App shell: skip link, header, hero promise, planner (or 404), offline banner and footer with API status.
 * Owns: page layout, today's local date, the route check and the live service status line.
 * Does not: contain feature logic (src/features does).
 * States: API checking/ready/unreachable, offline, unknown path (404). A11y: skip link, landmarks, one h1,
 * status in live regions.
 */
import { lazy, Suspense, useEffect, useState } from "react";
import { api } from "./lib/api-client.ts";
import { ChunkErrorBoundary } from "./features/planner/ChunkErrorBoundary.tsx";
import { Landing } from "./Landing.tsx";
import { ThemeToggle } from "./ThemeToggle.tsx";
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
  const [online, setOnline] = useState(() => navigator.onLine);
  useEffect(() => {
    const update = () => {
      setOnline(navigator.onLine);
    };
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  return online;
}

/**
 * Site header with the brand and the three agent names.
 * @returns Header.
 */
function SiteHeader() {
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
function NotFound() {
  return (
    <>
      <h1 tabIndex={-1} className="text-3xl font-semibold">
        Page not found
      </h1>
      <p className="mt-3 text-ink-muted">
        This address does not exist. Your saved plan is in the planner.
      </p>
      <a
        href="/plan"
        className="mt-6 inline-flex min-h-11 items-center rounded-lg bg-accent px-4 text-accent-ink"
      >
        Go to the planner
      </a>{" "}
      <a href="/" className="inline-flex min-h-11 items-center px-4 underline">
        Home
      </a>
    </>
  );
}

/** Root component. */
export function App() {
  const [status, setStatus] = useState<ApiStatus>("checking");
  const online = useOnline();
  const path = window.location.pathname;
  useEffect(() => {
    if (path !== "/") {
      document.title =
        path === "/plan" ? "Plan your event · Cueforge" : "Page not found · Cueforge";
      document.querySelector<HTMLElement>("main h1")?.focus();
    }
  }, [path]);
  useEffect(() => {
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
  }, []);

  return (
    <>
      <a href="#main" className="skip-link rounded bg-surface px-3 py-2 text-ink">
        Skip to content
      </a>
      {!online && (
        <p role="status" className="bg-warn px-4 py-2 text-center text-sm text-surface">
          You are offline. Your saved plan is still here; planning resumes when you reconnect.
        </p>
      )}
      <SiteHeader />
      <main id="main" tabIndex={-1} className="mx-auto max-w-6xl px-4 pb-16">
        {path === "/" ? (
          <Landing />
        ) : path === "/plan" ? (
          <>
            <h1 tabIndex={-1} className="pt-8 pb-6 text-4xl font-semibold">
              Plan your event
            </h1>
            <ChunkErrorBoundary>
              <Suspense fallback={<p role="status">Opening the planner…</p>}>
                <Planner today={localToday()} />
              </Suspense>
            </ChunkErrorBoundary>
          </>
        ) : (
          <NotFound />
        )}
      </main>
      <footer className="mx-auto max-w-6xl px-4 py-8 text-sm text-ink-muted">
        <p role="status">{STATUS_TEXT[status]}</p>
      </footer>
    </>
  );
}
