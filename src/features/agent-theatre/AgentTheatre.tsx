/**
 * @file Agent theatre: three lanes (Mastermind, Workhorse, Devil's Advocate) filled live from the event stream,
 * with "sent back" stamps and code fixes shown as before → after.
 * Owns: turning stream events into lane entries, the live caption, elapsed time and the cancel control.
 * Does not: run the stream (use-plan-run.ts) or decide anything (server agents and src/domain do).
 * States: running, done, cancelled, error. A11y: one polite live region for major steps, status = icon + word,
 * lanes stack at 320 px, entries rise with transform only (none under reduced motion).
 */
import { useEffect, useState } from "react";
import { AGENTS, AGENT_LABELS, type AgentId, type StreamEvent } from "../../schemas/stream.ts";
import { Button } from "../../components/ui/Button.tsx";
import { LaneEntry } from "./LaneEntry.tsx";
import type { RunStatus } from "./use-plan-run.ts";

/** Most plans finish in 10–15 s (measured); past this the caption says the AI is slow. */
const SLOW_AFTER_SECONDS = 15;
const TICK_MS = 1000;

/** Props for {@link AgentTheatre}. */
export interface AgentTheatreProps {
  events: StreamEvent[];
  status: RunStatus;
  onCancel: () => void;
}

/**
 * Which lane an event belongs to.
 * @param event - Stream event.
 * @returns Agent id, or undefined for the final plan.
 */
function laneOf(event: StreamEvent): AgentId | undefined {
  if (event.type === "step") return event.agent;
  return event.type === "sent-back" || event.type === "fixed" ? "devils-advocate" : undefined;
}

/**
 * Seconds since the run started, ticking while it runs (the theatre is keyed per run, so it starts at 0).
 * @param running - Whether to tick.
 * @returns Elapsed seconds.
 */
function useElapsed(running: boolean): number {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!running) return undefined;
    const started = Date.now();
    const timer = setInterval(() => {
      setSeconds(Math.floor((Date.now() - started) / TICK_MS));
    }, TICK_MS);
    return () => {
      clearInterval(timer);
    };
  }, [running]);
  return seconds;
}

/**
 * The live agent view.
 * @param props - Events, status and cancel handler.
 * @returns Theatre markup.
 */
export function AgentTheatre({ events, status, onCancel }: AgentTheatreProps) {
  const running = status === "running";
  const seconds = useElapsed(running);
  const lastStep = [...events].reverse().find((e) => e.type === "step");
  const caption = running
    ? lastStep?.type === "step"
      ? lastStep.text
      : "Starting the agents…"
    : status === "done"
      ? "Plan ready."
      : status === "cancelled"
        ? "Cancelled. Finished steps are kept below."
        : "";
  return (
    <section
      aria-labelledby="theatre-title"
      className="rounded-[var(--radius-card)] border border-border bg-surface p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="theatre-title" className="text-lg font-semibold">
          The agents at work
        </h2>
        {running && (
          <div className="flex items-center gap-3 text-sm text-ink-muted">
            <span>
              {seconds < SLOW_AFTER_SECONDS
                ? `${seconds}s · usually 10–15 s`
                : `${seconds}s · taking longer than usual, the AI is busy`}
            </span>
            <Button type="button" onClick={onCancel} className="min-h-11">
              Cancel
            </Button>
          </div>
        )}
      </div>
      <p aria-live="polite" className="mt-2 min-h-6 text-sm">
        {caption}
      </p>
      <div className="mt-4 grid gap-3 md:grid-cols-3">
        {AGENTS.map((agent) => {
          const entries = events.filter((e) => laneOf(e) === agent);
          return (
            <div key={agent} className="min-h-32 rounded-lg border border-border p-3">
              <h3 className="text-sm font-semibold">{AGENT_LABELS[agent]}</h3>
              <ol className="mt-2 space-y-2">
                {entries.map((entry, index) => (
                  <LaneEntry key={index} event={entry} />
                ))}
                {entries.length === 0 && (
                  <li className="text-sm text-ink-muted">{running ? "Waiting…" : "Idle"}</li>
                )}
              </ol>
            </div>
          );
        })}
      </div>
    </section>
  );
}
