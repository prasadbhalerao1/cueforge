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
 * Journey hook.
 * @param today - Today's date.
 * @returns State and actions.
 */
export function usePlanner(today: string): Planning {
  const [saved, setSaved] = useState(loadSession);
  const [input, setInput] = useState<EventInput | undefined>(saved?.input);
  const [gated, setGated] = useState(false);
  const run = usePlanRun();
  const result = run.result ?? (run.status === "idle" ? saved?.result : undefined);

  useEffect(() => {
    if (run.result && input) saveSession({ input, result: run.result, today });
  }, [run.result, input, today]);

  const begin = (next: EventInput, options: { force: boolean }) => {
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
