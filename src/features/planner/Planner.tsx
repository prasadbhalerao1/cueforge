/**
 * @file The planning journey: form → instant code facts (and feasibility gate) → agent theatre → plan document.
 * Owns: which step is visible, the gate decision, saving/deleting the session.
 * Does not: run the stream (use-plan-run.ts), compute anything (src/domain) or render sections (plan-view).
 * States: empty, gated (infeasible), running, done, cancelled, error (inputs kept, retry), restored from storage.
 * A11y: each step is a headed section; errors use role="alert"; the plan heading takes focus when ready.
 */
import { lazy, Suspense } from "react";
import { Button } from "../../components/ui/Button.tsx";
import { AgentTheatre } from "../agent-theatre/AgentTheatre.tsx";
import { InstantFacts } from "../instant/InstantFacts.tsx";
import { PlanForm } from "../plan-form/PlanForm.tsx";
import { ChunkErrorBoundary } from "./ChunkErrorBoundary.tsx";
import { HowItWorks } from "./HowItWorks.tsx";
import { GateNotice, RunError } from "./Notices.tsx";
import { usePlanner, type Planning } from "./use-planner.ts";

/** The plan document is the heaviest view (tabs, exports), so it loads after the landing renders. */
const PlanView = lazy(() =>
  import("../plan-view/PlanView.tsx").then((m) => ({ default: m.PlanView })),
);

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

/** Props for {@link Planner}. */
export interface PlannerProps {
  today: string;
}

/**
 * Planner screen.
 * @param props - Today's date.
 * @returns Planner.
 */
export function Planner({ today }: PlannerProps) {
  const { input, gated, restored, run, result, start, force, tradeOff, remove } = usePlanner(today);
  const retry = run.status === "error" ? force : undefined;
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div className="lg:sticky lg:top-20">
        <PlanForm
          key={restored ? "restored" : "fresh"}
          today={today}
          initial={input}
          busy={run.status === "running"}
          onSubmit={start}
        />
      </div>
      <div className="min-w-0 space-y-6">
        {!gated && <RunActivity run={run} onRetry={retry} />}
        {input ? (
          <InstantFacts input={input} onTradeOff={gated ? tradeOff : undefined} />
        ) : (
          <HowItWorks />
        )}
        {gated && input && <GateNotice guests={input.guests} onForce={force} />}
        {result && input && (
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
    </div>
  );
}
