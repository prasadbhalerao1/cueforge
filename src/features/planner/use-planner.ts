/**
 * @file State of the planning journey: current input, feasibility gate, the run, the saved session and the page.
 * Owns: starting (with or without the gate), moving to the run page when a run starts, trade-offs, saving on success
 * and deleting saved data.
 * Does not: render (Planner.tsx, RunPage.tsx) or stream (use-plan-run.ts).
 * Why: keeps the screen components declarative and each decision in one place.
 */
import { useEffect, useState } from "react";
import { applyTradeOff, checkFeasibility, type TradeOff } from "../../domain/feasibility.ts";
import { clearSession, loadSession, saveSession } from "../../lib/storage.ts";
import type { EventInput } from "../../schemas/event.ts";
import type { PlanEvent } from "../../schemas/stream.ts";
import { usePlanRun, type PlanRun } from "../agent-theatre/use-plan-run.ts";
import { buildExamples } from "../plan-form/examples.ts";
import { usePlannerView, type PlannerView } from "./use-planner-view.ts";

/** Journey state and actions. */
export interface Planning {
  view: PlannerView;
  go: (next: PlannerView) => void;
  input: EventInput | undefined;
  gated: boolean;
  restored: boolean;
  run: PlanRun;
  result: PlanEvent | undefined;
  start: (next: EventInput) => void;
  force: () => void;
  tradeOff: (option: TradeOff) => void;
  remove: () => void;
}

/**
 * Look up a public example link.
 * @param today - Local calendar date.
 * @returns Matching ticket when present.
 */
function selectedExample(today: string) {
  const id = new URLSearchParams(location.search).get("example");
  return id ? buildExamples(today).find((ticket) => ticket.id === id) : undefined;
}

/**
 * Persist only completed plans and their matching inputs.
 * @param result - Completed plan.
 * @param input - Corresponding event.
 * @param today - Local calendar date.
 */
function useSaveResult(
  result: PlanEvent | undefined,
  input: EventInput | undefined,
  today: string,
) {
  useEffect(() => {
    if (result && input) saveSession({ input, result, today });
  }, [result, input, today]);
}

/**
 * The three ways to start a run: a new event, "plan anyway" past the gate, or an accepted trade-off.
 * @param input - Current event.
 * @param begin - Starts a run (or gates it).
 * @returns Start actions.
 */
function startActions(
  input: EventInput | undefined,
  begin: (next: EventInput, options: { force: boolean }) => void,
): Pick<Planning, "start" | "force" | "tradeOff"> {
  return {
    start: (next) => {
      begin(next, { force: false });
    },
    force: () => {
      if (input) begin(input, { force: true });
    },
    tradeOff: (option) => {
      if (input) begin(applyTradeOff(input, option), { force: false });
    },
  };
}

/**
 * Journey hook.
 * @param today - Today's date.
 * @returns State and actions.
 */
export function usePlanner(today: string): Planning {
  const { view, go } = usePlannerView();
  const [example] = useState(() => selectedExample(today));
  const [saved, setSaved] = useState(() => (example ? undefined : loadSession()));
  const [input, setInput] = useState<EventInput | undefined>(example?.input ?? saved?.input);
  const [gated, setGated] = useState(false);
  const run = usePlanRun();
  const result = gated
    ? undefined
    : (run.result ?? (run.status === "idle" ? saved?.result : undefined));

  useSaveResult(gated ? undefined : run.result, input, today);

  const begin = (next: EventInput, options: { force: boolean }) => {
    if (example) window.history.replaceState({}, "", "/plan");
    setInput(next);
    const blocked = !options.force && !checkFeasibility(next).feasible;
    setGated(blocked);
    if (blocked) return;
    run.start(next);
    go("run");
  };
  return {
    view,
    go,
    input,
    gated,
    restored: saved !== undefined,
    run,
    result,
    ...startActions(input, begin),
    remove: () => {
      clearSession();
      setSaved(undefined);
      run.cancel();
      setInput(undefined);
      go("setup");
    },
  };
}
