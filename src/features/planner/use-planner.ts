/**
 * @file State of the planning journey: current input, feasibility gate, the run and the saved session.
 * Owns: starting (with or without the gate), trade-offs, saving on success and deleting saved data.
 * Does not: render (Planner.tsx) or stream (use-plan-run.ts).
 * Why: keeps the screen component declarative and each decision in one place.
 */
import { useEffect, useState } from "react";
import { applyTradeOff, checkFeasibility, type TradeOff } from "../../domain/feasibility.ts";
import { clearSession, loadSession, saveSession } from "../../lib/storage.ts";
import type { EventInput } from "../../schemas/event.ts";
import type { PlanEvent } from "../../schemas/stream.ts";
import { usePlanRun, type PlanRun } from "../agent-theatre/use-plan-run.ts";

import { buildExamples } from "../plan-form/examples.ts";

/** Journey state and actions. */
export interface Planning {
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
 * Journey hook.
 * @param today - Today's date.
 * @returns State and actions.
 */
export function usePlanner(today: string): Planning {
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
    if (!blocked) run.start(next);
  };
  return {
    input,
    gated,
    restored: saved !== undefined,
    run,
    result,
    start: (next) => {
      begin(next, { force: false });
    },
    force: () => {
      if (input) begin(input, { force: true });
    },
    tradeOff: (option) => {
      if (input) begin(applyTradeOff(input, option), { force: false });
    },
    remove: () => {
      clearSession();
      setSaved(undefined);
      run.cancel();
      setInput(undefined);
    },
  };
}
