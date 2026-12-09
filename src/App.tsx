/**
 * @file App shell: skip link, header, hero promise, planner (or 404), offline banner and footer with API status.
 * Owns: page layout, today's local date, the route check and the live service status line.
 * Does not: contain feature logic (src/features does).
 * States: API checking/ready/unreachable, offline, unknown path (404). A11y: skip link, landmarks, one h1,
 * status in live regions.
 */
import { useEffect, useState } from "react";
import { api } from "./lib/api-client.ts";
import { ChunkErrorBoundary } from "./features/planner/ChunkErrorBoundary.tsx";
import { Planner } from "./features/planner/Planner.tsx";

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
    <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
      <a href="/" className="flex items-center gap-2 text-lg font-semibold">
        <span
          aria-hidden="true"
          className="grid size-8 place-items-center rounded-lg bg-accent text-accent-ink"
        >
          C
        </span>
        Cueforge
      </a>
      <span className="hidden text-sm text-ink-muted sm:inline">
        Mastermind · Workhorse · Devil's Advocate
      </span>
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
      <h1 className="text-3xl font-semibold">Page not found</h1>
      <p className="mt-3 text-ink-muted">
        This address does not exist. Your saved plan is on the home page.
      </p>
      <a
        href="/"
        className="mt-6 inline-flex min-h-11 items-center rounded-lg bg-accent px-4 text-accent-ink"
      >
        Go to the planner
      </a>
    </>
  );
}

/** Root component. */
export function App() {
  const [status, setStatus] = useState<ApiStatus>("checking");
  const online = useOnline();
  const known = window.location.pathname === "/";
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
        {known ? (
          <>
            <p className="eyebrow mt-6">AI event planner for fests, workshops and parties</p>
            <h1 className="mt-2 max-w-3xl text-[clamp(2.2rem,5.5vw,3.75rem)] leading-[1.05] font-semibold">
              Three agents plan your event.{" "}
              <span className="text-accent">Every number is checked.</span>
            </h1>
            <p className="mt-4 max-w-2xl text-lg text-ink-muted">
              Get a schedule, a budget split and a dated checklist. Mistakes are fixed or sent back
              before you see the plan, and every check shows its numbers.
            </p>
            <div className="mt-10">
              <ChunkErrorBoundary>
                <Planner today={localToday()} />
              </ChunkErrorBoundary>
            </div>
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
