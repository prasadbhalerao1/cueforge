/**
 * @file Numbers code knows before any agent answers: feasibility, rupees per guest and the quantity sheet.
 * Owns: showing the feasibility gate with trade-offs and the per-guest quantity formulas.
 * Does not: compute anything (src/domain/feasibility.ts and quantities.ts do).
 * States: feasible, infeasible (trade-off buttons). A11y: list markup, status in words, buttons ≥ 44 px.
 */
import { CircleCheck, TriangleAlert } from "lucide-react";
import { checkFeasibility, type TradeOff } from "../../domain/feasibility.ts";
import { quantities } from "../../domain/quantities.ts";
import { rupees } from "../../lib/format.ts";
import type { EventInput } from "../../schemas/event.ts";

/** Props for {@link InstantFacts}. */
export interface InstantFactsProps {
  input: EventInput;
  onTradeOff: ((option: TradeOff) => void) | undefined;
}

/**
 * Instant, code-computed facts.
 * @param props - Event input and an optional trade-off handler.
 * @returns Facts panel.
 */
export function InstantFacts({ input, onTradeOff }: InstantFactsProps) {
  const feasibility = checkFeasibility(input);
  const Icon = feasibility.feasible ? CircleCheck : TriangleAlert;
  return (
    <section aria-labelledby="facts-title" className="card p-5 sm:p-6">
      <h2 id="facts-title" className="text-lg font-semibold">
        At a glance
      </h2>
      <p
        className={`mt-2 flex items-start gap-2 ${feasibility.feasible ? "text-ok" : "text-warn"}`}
      >
        <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
        <span>
          {feasibility.feasible ? "Feasible: " : "Tight budget: "}
          <span className="font-mono tabular-nums">{rupees(feasibility.perGuest)}</span> per guest
          vs a planning floor of{" "}
          <span className="font-mono tabular-nums">{rupees(feasibility.floor)}</span> for this event
          type.
        </span>
      </p>
      {!feasibility.feasible && onTradeOff && (
        <div className="mt-3 flex flex-wrap gap-2">
          {feasibility.options.map((option) => (
            <button
              key={option.kind}
              type="button"
              onClick={() => {
                onTradeOff(option);
              }}
              className="min-h-11 rounded-lg border border-warn px-3 text-sm transition-colors duration-150 hover:bg-bg"
            >
              {option.text}
            </button>
          ))}
        </div>
      )}
      <h3 className="mt-4 text-sm font-semibold">What {input.guests} guests need</h3>
      <ul className="mt-2 grid gap-2 sm:grid-cols-2">
        {quantities(input).map((item) => (
          <li key={item.id} className="rounded-lg border border-border bg-bg/60 px-3 py-2">
            <span className="font-medium">
              {item.label}:{" "}
              <span className="font-mono tabular-nums">
                {item.amount.toLocaleString("en-IN")} {item.unit}
              </span>
            </span>
            <span className="block text-xs text-ink-muted">{item.formula}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-ink-muted">
        Ratios are planning assumptions, not vendor quotes.
      </p>
    </section>
  );
}
