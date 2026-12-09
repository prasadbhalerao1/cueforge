/**
 * @file The run page (/plan/run): the event at a glance, the agents working full width, then the finished plan.
 * Owns: layout of the run page, its empty state and the run feedback (theatre, cached note, errors).
 * Does not: start runs or hold state (use-planner.ts), or render plan sections (plan-view).
 * States: no event yet, running, done, cancelled, error (retry), restored from storage, cached plan.
 * A11y: one h1; the theatre and plan headings take focus as they appear; actions are real buttons.
 */
import { lazy, Suspense, useEffect, useRef } from "react";
import { Button } from "../../components/ui/Button.tsx";
import { rupees } from "../../lib/format.ts";
import { EVENT_TYPE_LABELS, type EventInput } from "../../schemas/event.ts";
import { AgentTheatre } from "../agent-theatre/AgentTheatre.tsx";
import { ChunkErrorBoundary } from "./ChunkErrorBoundary.tsx";
import { RunError } from "./Notices.tsx";
import type { Planning } from "./use-planner.ts";

/** The plan document is the heaviest view (tabs, exports), so it loads only when a plan exists. */
const PlanView = lazy(() =>
  import("../plan-view/PlanView.tsx").then((m) => ({ default: m.PlanView })),
);

/**
 * One line describing the event being planned.
 * @param input - Event.
 * @returns e.g. "College fest · 22 Jan 2027 · 300 guests · ₹50,000 · 10:00 for 8 h · indoor".
 */
function eventSummary(input: EventInput): string {
  const date = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(
    new Date(`${input.date}T00:00:00`),
  );
  return [
    EVENT_TYPE_LABELS[input.eventType],
    date,
    `${input.guests} guests`,
    rupees(input.budget),
    `${input.startTime} for ${input.durationHours} h`,
    input.venue,
  ].join(" · ");
}

/**
 * Stream feedback and recovery actions for an attempted run.
 * @param props - Run state and optional retry.
 * @param props.run - Active run.
 * @param props.onRetry - Restarts a failed request.
 * @returns Theatre and error notice.
 */
function RunActivity({
  run,
  onRetry,
}: {
  run: Planning["run"];
  onRetry: (() => void) | undefined;
}) {
  if (run.result?.stats.cached)
    return (
      <p role="status" className="card p-4">
        Opened a previously checked plan for this event.
      </p>
    );
  return (
    <>
      {run.status !== "idle" && (
        <AgentTheatre
          key={run.runId}
          events={run.events}
          status={run.status}
          onCancel={run.cancel}
        />
      )}
      {run.error && <RunError message={run.error} onRetry={onRetry} />}
    </>
  );
}

/**
 * Shown when /plan/run is opened without an event (e.g. a bookmarked link in a fresh browser).
 * @param props - Navigation back to setup.
 * @param props.onSetup - Opens the setup page.
 * @returns Empty state.
 */
function NoEvent({ onSetup }: { onSetup: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  return (
    <section className="min-h-[14rem] pt-8">
      <h1 ref={heading} tabIndex={-1} className="text-4xl font-semibold">
        No event to plan yet
      </h1>
      <p className="mt-3 text-ink-muted">
        Describe your event first, then the agents plan it here.
      </p>
      <Button type="button" className="mt-5" onClick={onSetup}>
        Set up an event
      </Button>
    </section>
  );
}

/**
 * Run page.
 * @param props - Journey state and today's date.
 * @param props.planning - Journey state and actions.
 * @param props.today - Today's date.
 * @returns Run page.
 */
export function RunPage({ planning, today }: { planning: Planning; today: string }) {
  const { input, restored, run, result, force, remove, go } = planning;
  if (!input)
    return (
      <NoEvent
        onSetup={() => {
          go("setup");
        }}
      />
    );
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4 pt-8 pb-6">
        <div className="min-w-0">
          <h1 className="text-4xl font-semibold">Your event plan</h1>
          <p className="mt-2 text-ink-muted">{eventSummary(input)}</p>
        </div>
        <Button
          type="button"
          variant="secondary"
          onClick={() => {
            go("setup");
          }}
        >
          Edit event
        </Button>
      </div>
      <div className="space-y-6">
        <RunActivity run={run} onRetry={run.status === "error" ? force : undefined} />
        {result && (
          <ChunkErrorBoundary>
            {restored && run.status === "idle" && (
              <div
                role="status"
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3 text-sm"
              >
                <span className="text-ink-muted">Restored your saved plan from this browser.</span>
                <Button type="button" variant="secondary" onClick={remove}>
                  Start a fresh event
                </Button>
              </div>
            )}
            <Suspense fallback={<p className="text-sm text-ink-muted">Opening your plan…</p>}>
              <PlanView result={result} input={input} today={today} onDelete={remove} />
            </Suspense>
          </ChunkErrorBoundary>
        )}
      </div>
    </>
  );
}
