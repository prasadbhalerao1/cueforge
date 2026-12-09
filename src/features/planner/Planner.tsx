/**
 * @file The planning journey across two pages: setup (/plan: form, instant facts, feasibility gate) and the run
 * page (/plan/run: agents at work, then the plan document).
 * Owns: choosing the page, the setup page layout and the page title.
 * Does not: run the stream (use-plan-run.ts), compute anything (src/domain) or render the run page (RunPage.tsx).
 * States: setup (empty, filled, gated, run in progress elsewhere, plan ready to reopen) and the run page states.
 * A11y: each page has one h1; errors use role="alert"; the setup heading takes focus when the page opens.
 */
import { useEffect, useRef } from "react";
import { Button } from "../../components/ui/Button.tsx";
import { InstantFacts } from "../instant/InstantFacts.tsx";
import { PlanForm } from "../plan-form/PlanForm.tsx";
import { HowItWorks } from "./HowItWorks.tsx";
import { GateNotice } from "./Notices.tsx";
import { RunPage } from "./RunPage.tsx";
import { usePlanner, type Planning } from "./use-planner.ts";

/** Document title per page. */
const TITLES = { setup: "Plan your event · Cueforge", run: "Your event plan · Cueforge" };

/**
 * Link back to the run page when a run is in progress or a plan is ready.
 * @param props - Journey state.
 * @param props.planning - Journey state and actions.
 * @returns Card, or nothing when there is nothing to reopen.
 */
function ResumeCard({ planning }: { planning: Planning }) {
  const running = planning.run.status === "running";
  if (!running && !planning.result) return null;
  return (
    <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
      <p className="text-sm">
        {running ? "The agents are still planning your event." : "Your checked plan is ready."}
      </p>
      <Button
        type="button"
        onClick={() => {
          planning.go("run");
        }}
      >
        {running ? "Watch the agents" : "Open your plan"}
      </Button>
    </div>
  );
}

/**
 * Setup page: the form on the left, instant code facts (or how it works) on the right.
 * @param props - Journey state and today's date.
 * @param props.planning - Journey state and actions.
 * @param props.today - Today's date.
 * @returns Setup page.
 */
function SetupPage({ planning, today }: { planning: Planning; today: string }) {
  const { input, gated, restored, run, start, force, tradeOff } = planning;
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  return (
    <>
      <h1 ref={heading} tabIndex={-1} className="pt-8 pb-6 text-4xl font-semibold">
        Plan your event
      </h1>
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
          {!gated && <ResumeCard planning={planning} />}
          {input ? (
            <InstantFacts input={input} onTradeOff={gated ? tradeOff : undefined} />
          ) : (
            <HowItWorks />
          )}
          {gated && input && <GateNotice guests={input.guests} onForce={force} />}
        </div>
      </div>
    </>
  );
}

/** Props for {@link Planner}. */
export interface PlannerProps {
  today: string;
}

/**
 * Planner: shows the setup or run page for the current URL.
 * @param props - Today's date.
 * @returns The current planner page.
 */
export function Planner({ today }: PlannerProps) {
  const planning = usePlanner(today);
  useEffect(() => {
    document.title = TITLES[planning.view];
  }, [planning.view]);
  return planning.view === "run" ? (
    <RunPage planning={planning} today={today} />
  ) : (
    <SetupPage planning={planning} today={today} />
  );
}
