/**
 * @file Agent theatre: three lanes (Mastermind, Workhorse, Devil's Advocate) filled live from the event stream,
 * with "sent back" stamps and code fixes shown as before → after.
 * Owns: turning stream events into lane entries, the live caption, elapsed time and the cancel control.
 * Does not: run the stream (use-plan-run.ts) or decide anything (server agents and src/domain do).
 * Why: each agent’s assignment, progress and review evidence should remain readable after the run.
 * States: running, done, cancelled, error. A11y: one polite live region for major steps, status = icon + word,
 * lanes stack at 320 px, entries rise with transform only (none under reduced motion).
 */
import { useEffect, useRef, useState } from "react";
import { AGENTS, AGENT_LABELS, type AgentId, type StreamEvent } from "../../schemas/stream.ts";
import { Button } from "../../components/ui/Button.tsx";
import { AGENT_META } from "./agent-meta.ts";
import { LaneEntry } from "./LaneEntry.tsx";
import { PipelineStrip } from "./PipelineStrip.tsx";
import type { RunStatus } from "./use-plan-run.ts";

/** Most plans finish in 10–15 s (measured); past this the caption says the AI is slow. */
const SLOW_AFTER_SECONDS = 15;
const TICK_MS = 1000;

/**
 * The agent's icon in its accent colour.
 * @param props - Agent id.
 * @param props.agent - Which agent.
 * @returns Decorative icon.
 */
function LaneIcon({ agent }: { agent: AgentId }) {
  const { Icon, tone } = AGENT_META[agent];
  return (
    <Icon aria-hidden="true" strokeWidth={1.5} className={`size-4 ${tone.split(" ")[1] ?? ""}`} />
  );
}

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
 * Hides transient "working" lines once a later completed step arrives or the run ends.
 * @param entries - Events belonging to one agent lane.
 * @param running - Whether the run is still active.
 * @returns Entries to display.
 */
function visibleEntries(entries: StreamEvent[], running: boolean): StreamEvent[] {
  return entries.filter((entry, index) => {
    if (entry.type !== "step" || entry.status !== "working") return true;
    if (!running) return false;
    return !entries
      .slice(index + 1)
      .some((later) => later.type === "step" && later.status === "done");
  });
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
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
  }, []);
  const running = status === "running";
  const seconds = useElapsed(running);
  const lastEvent = events.at(-1);
  const activeAgent = running && lastEvent ? laneOf(lastEvent) : undefined;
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
    <section aria-labelledby="theatre-title" className="card p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 ref={heading} tabIndex={-1} id="theatre-title" className="text-lg font-semibold">
          The agents at work
        </h2>
        {running && (
          <div className="flex items-center gap-3 text-sm text-ink-muted">
            <span>
              <span className="font-mono tabular-nums">{seconds}s</span>
              {seconds < SLOW_AFTER_SECONDS
                ? " · usually 10–15 s"
                : " · taking longer than usual, the AI is busy"}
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
      <PipelineStrip events={events} activeAgent={activeAgent} running={running} />
      <div className="mt-4 grid gap-3 xl:grid-cols-3">
        {AGENTS.map((agent) => {
          const raw = events.filter((e) => laneOf(e) === agent);
          const entries = visibleEntries(raw, running);
          return (
            <div
              key={agent}
              data-active={activeAgent === agent}
              className={`min-h-32 rounded-xl border border-t-4 border-border bg-bg/60 p-3 transition-shadow duration-150 ${AGENT_META[agent].tone.split(" ")[0] ?? ""}`}
            >
              <h3 className="flex items-center gap-2 text-sm font-semibold">
                <LaneIcon agent={agent} />
                {AGENT_LABELS[agent]}
              </h3>
              <ol className="mt-2 space-y-2">
                {entries.map((entry, index) => (
                  <LaneEntry key={index} event={entry} />
                ))}
                {entries.length === 0 && (
                  <li className="text-sm text-ink-muted">
                    {raw.length > 0 ? "Stopped" : running ? "Waiting…" : "Idle"}
                  </li>
                )}
              </ol>
            </div>
          );
        })}
      </div>
    </section>
  );
}
