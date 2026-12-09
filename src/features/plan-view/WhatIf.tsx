/**
 * @file What-if sliders for guests and budget; every change is recomputed in code with zero AI calls.
 * Owns: slider state and showing which checks flipped.
 * Does not: recompute anything itself (src/domain/what-if.ts does).
 * States: unchanged, changed (with flipped checks). A11y: native range inputs with visible values, polite live list.
 */
import { useId } from "react";
import { TickingValue } from "./TickingValue.tsx";
import type { WhatIfChange } from "../../domain/what-if.ts";

/** Sliders cover half to double the planned numbers, the range organisers usually negotiate in. */
const MIN_FACTOR = 0.5;
const MAX_FACTOR = 2;
const BUDGET_STEP = 500;

/** Props for {@link WhatIf}. */
export interface WhatIfProps {
  base: WhatIfChange;
  value: WhatIfChange;
  changed: string[];
  onChange: (value: WhatIfChange) => void;
}

/**
 * What-if panel.
 * @param props - Planned numbers, current values, flipped checks and change handler.
 * @returns Panel markup.
 */
export function WhatIf({ base, value, changed, onChange }: WhatIfProps) {
  const guestsId = useId();
  const budgetId = useId();
  const modified = value.guests !== base.guests || value.budget !== base.budget;
  return (
    <section aria-labelledby="whatif-title" className="rounded-lg border border-border p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 id="whatif-title" className="font-semibold">
          What if?
        </h3>
        {modified && (
          <button
            type="button"
            onClick={() => {
              onChange(base);
            }}
            className="min-h-11 rounded-lg border border-border px-3 text-xs text-ink-muted transition-colors duration-150 hover:border-accent hover:text-ink"
          >
            Reset
          </button>
        )}
      </div>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={guestsId} className="text-sm">
            Guests: <TickingValue value={value.guests} unit="guests" />
          </label>
          <input
            id={guestsId}
            type="range"
            className="block min-h-11 w-full accent-[var(--color-accent)]"
            min={Math.max(1, Math.floor(base.guests * MIN_FACTOR))}
            max={Math.ceil(base.guests * MAX_FACTOR)}
            value={value.guests}
            onChange={(e) => {
              onChange({ ...value, guests: Number(e.target.value) });
            }}
          />
        </div>
        <div>
          <label htmlFor={budgetId} className="text-sm">
            Budget: <TickingValue value={value.budget} unit="rupees" />
          </label>
          <input
            id={budgetId}
            type="range"
            step={BUDGET_STEP}
            className="block min-h-11 w-full accent-[var(--color-accent)]"
            min={Math.floor(base.budget * MIN_FACTOR)}
            max={Math.ceil(base.budget * MAX_FACTOR)}
            value={value.budget}
            onChange={(e) => {
              onChange({ ...value, budget: Number(e.target.value) });
            }}
          />
        </div>
      </div>
      <ul aria-live="polite" className="mt-3 space-y-1 text-sm">
        {changed.map((line) => (
          <li key={line} className={line.startsWith("Now failing") ? "text-danger" : "text-ok"}>
            {line}
          </li>
        ))}
      </ul>
    </section>
  );
}
