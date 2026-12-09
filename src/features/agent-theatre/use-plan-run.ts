/**
 * @file Hook that runs one plan request and collects its streamed events.
 * Owns: run status, the event list, cancellation and the final plan event.
 * Does not: render anything or interpret events (components do).
 * Why: one owner for the stream keeps cancel/retry race-free (a new run aborts the previous one).
 */
import { useCallback, useRef, useState } from "react";
import { ApiError, api } from "../../lib/api-client.ts";
import type { EventInput } from "../../schemas/event.ts";
import type { PlanEvent, StreamEvent } from "../../schemas/stream.ts";

/** Lifecycle of a run. */
export type RunStatus = "idle" | "running" | "done" | "error" | "cancelled";

/** Everything the UI needs about the current run. */
export interface PlanRun {
  status: RunStatus;
  /** Increments per run so views can reset. */
  runId: number;
  events: StreamEvent[];
  result: PlanEvent | undefined;
  error: string | undefined;
  start: (input: EventInput) => void;
  cancel: () => void;
}

/**
 * Runs plans against the streaming API.
 * @returns Run state and controls.
 */
export function usePlanRun(): PlanRun {
  const controller = useRef<AbortController | undefined>(undefined);
  const [status, setStatus] = useState<RunStatus>("idle");
  const [runId, setRunId] = useState(0);
  const [events, setEvents] = useState<StreamEvent[]>([]);
  const [result, setResult] = useState<PlanEvent | undefined>(undefined);
  const [error, setError] = useState<string | undefined>(undefined);

  const start = useCallback((input: EventInput) => {
    controller.current?.abort();
    const current = new AbortController();
    controller.current = current;
    setStatus("running");
    setRunId((id) => id + 1);
    setEvents([]);
    setResult(undefined);
    setError(undefined);
    const onEvent = (event: StreamEvent) => {
      setEvents((previous) => [...previous, event]);
      if (event.type === "plan") setResult(event);
      if (event.type === "error") setError(event.message);
    };
    api.streamPlan(input, { signal: current.signal, onEvent }).then(
      () => {
        if (!current.signal.aborted) setStatus((s) => (s === "running" ? "done" : s));
      },
      (failure: unknown) => {
        if (current.signal.aborted) return;
        setError(
          failure instanceof ApiError ? failure.message : "Something went wrong. Please try again.",
        );
        setStatus("error");
      },
    );
  }, []);

  const cancel = useCallback(() => {
    controller.current?.abort();
    // Only an in-flight run is "cancelled"; resetting after a finished or idle run returns to a clean idle state.
    setStatus((s) => (s === "running" ? "cancelled" : "idle"));
  }, []);

  return { status, runId, events, result, error, start, cancel };
}
