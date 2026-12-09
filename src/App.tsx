/**
 * @file App shell: skip link, header, main landmark with the page heading, footer with API status.
 * Owns: page layout and the live API status line.
 * Does not: contain feature logic (src/features does).
 * States: API checking, ready, unreachable. A11y: skip link, landmarks, one h1, status in a live region.
 */
import { useEffect, useState } from "react";
import { api } from "./lib/api-client.ts";
import { Button } from "./components/ui/Button.tsx";

type ApiStatus = "checking" | "ready" | "unreachable";

const STATUS_TEXT: Record<ApiStatus, string> = {
  checking: "Checking the service…",
  ready: "Service ready",
  unreachable: "Service unreachable. Some features may not work.",
};

/** Root component. */
export function App() {
  const [status, setStatus] = useState<ApiStatus>("checking");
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
      <header className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
        <span className="font-semibold">&lt;APP NAME&gt;</span>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto max-w-5xl px-4 py-16">
        <h1 className="text-4xl font-semibold tracking-tight">
          &lt;One-line value for the user&gt;
        </h1>
        <p className="mt-4 max-w-2xl text-ink-muted">
          &lt;Who it is for and what problem it solves.&gt;
        </p>
        <Button
          className="mt-8"
          onClick={() => {
            document.getElementById("main")?.focus();
          }}
        >
          Get started
        </Button>
      </main>
      <footer className="mx-auto max-w-5xl px-4 py-8 text-sm text-ink-muted">
        <p role="status">{STATUS_TEXT[status]}</p>
      </footer>
    </>
  );
}
