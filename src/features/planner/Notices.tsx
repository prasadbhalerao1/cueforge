/**
 * @file Planner notices: the feasibility gate and a failed run, each with its next action.
 * Owns: the wording and actions of these two states.
 * Does not: decide feasibility (src/domain/feasibility.ts) or retry by itself (Planner does).
 * States: gated, failed (with or without retry). A11y: role="alert" so the message is announced, real buttons.
 */
import { Button } from "../../components/ui/Button.tsx";

/**
 * Shown when the budget is below the planning floor.
 * @param props - Guest count and the "plan anyway" handler.
 * @param props.guests - Guests in the event.
 * @param props.onForce - Starts planning despite the gate.
 * @returns Alert.
 */
export function GateNotice({ guests, onForce }: { guests: number; onForce: () => void }) {
  return (
    <div role="alert" className="rounded-lg border border-warn p-4">
      <p>
        This budget is below the planning floor for {guests} guests. Pick a trade-off above, or plan
        anyway and the agents will flag what cannot be covered.
      </p>
      <Button type="button" className="mt-3" onClick={onForce}>
        Plan anyway
      </Button>
    </div>
  );
}

/**
 * Shown when a run fails; the inputs stay in the form.
 * @param props - Message and optional retry handler.
 * @param props.message - User-safe message.
 * @param props.onRetry - Retries with the same inputs.
 * @returns Alert.
 */
export function RunError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: (() => void) | undefined;
}) {
  return (
    <div role="alert" className="rounded-lg border border-danger p-4">
      <p>{message}</p>
      {onRetry && (
        <Button type="button" className="mt-3" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}
