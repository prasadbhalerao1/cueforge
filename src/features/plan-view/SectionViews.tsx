/**
 * @file Schedule timeline and budget split views of a plan.
 * Owns: presenting schedule and budget sections as a readable document (with a table alternative for the bar).
 * Does not: compute amounts or times (src/domain does).
 * States: populated (plans always have content). A11y: list and table with headers; stacked bar is decorative.
 */
import { totalOf } from "../../domain/budget.ts";
import { rupees, timeRange } from "../../lib/format.ts";
import type { Plan } from "../../schemas/plan.ts";

/** Bar segment colours cycle through accent tints; the table carries the meaning. */
const BAR_TINTS = [
  "bg-accent",
  "bg-accent/80",
  "bg-accent/60",
  "bg-accent/45",
  "bg-accent/30",
  "bg-accent/20",
];

/**
 * Event-day timeline.
 * @param props - Plan.
 * @param props.plan - Plan to show.
 * @returns Timeline list.
 */
export function ScheduleView({ plan }: { plan: Pick<Plan, "schedule"> }) {
  // Run-of-show: time and lead, then what happens and what must be ready before the block starts.
  return (
    <ol className="relative ml-2 border-l-2 border-border">
      {plan.schedule.map((item) => (
        <li
          key={item.id}
          className="relative ml-5 py-2 before:absolute before:top-4 before:-left-[27px] before:size-3 before:rounded-full before:border-2 before:border-accent before:bg-surface"
        >
          <span className="flex flex-wrap items-baseline justify-between gap-x-3">
            <span className="font-mono text-sm text-ink-muted tabular-nums">{timeRange(item)}</span>
            {item.owner && <span className="text-xs text-ink-muted">Lead: {item.owner}</span>}
          </span>
          <span className="font-medium">{item.title}</span>
          {item.detail && <span className="block text-sm">{item.detail}</span>}
          {item.needs && (
            <span className="block text-sm text-ink-muted">Ready before: {item.needs}</span>
          )}
        </li>
      ))}
    </ol>
  );
}

/**
 * Budget split: stacked bar plus a table that sums to the total.
 * @param props - Plan.
 * @param props.plan - Plan to show.
 * @returns Budget view.
 */
export function BudgetView({ plan }: { plan: Plan }) {
  const total = totalOf(plan.budget);
  return (
    <div>
      <div aria-hidden="true" className="flex h-4 overflow-hidden rounded-full bg-bg">
        {plan.budget.map((line, index) => (
          <span
            key={line.id}
            style={{ width: `${(line.amount / Math.max(total, 1)) * 100}%` }}
            className={
              line.category === "contingency"
                ? "bg-[repeating-linear-gradient(45deg,var(--color-warn)_0_4px,transparent_4px_8px)]"
                : (BAR_TINTS[index % BAR_TINTS.length] ?? "bg-accent")
            }
          />
        ))}
      </div>
      <table className="mt-4 w-full text-sm">
        <caption className="sr-only">Budget split</caption>
        <thead>
          <tr className="text-left text-ink-muted">
            <th scope="col" className="py-1">
              Item
            </th>
            <th scope="col" className="py-1 text-right">
              Amount
            </th>
            <th scope="col" className="py-1 text-right">
              Share
            </th>
          </tr>
        </thead>
        <tbody>
          {plan.budget.map((line) => (
            <tr key={line.id} className="border-t border-border">
              <td className="py-1.5">{line.label}</td>
              <td className="py-1.5 text-right font-mono tabular-nums">{rupees(line.amount)}</td>
              <td className="py-1.5 text-right font-mono tabular-nums">
                {Math.round((line.amount / Math.max(total, 1)) * 100)}%
              </td>
            </tr>
          ))}
          <tr className="border-t-2 border-border font-semibold">
            <td className="py-1.5">Total</td>
            <td className="py-1.5 text-right font-mono tabular-nums">{rupees(total)}</td>
            <td className="py-1.5 text-right font-mono tabular-nums">100%</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
