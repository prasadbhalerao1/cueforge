/**
 * @file Shopping list view: what to buy, how many, unit price and amount, with a total that matches the budget.
 * Owns: presenting the shopping list as one readable table.
 * Does not: size or price items (src/domain/shopping.ts does).
 * States: populated; empty for plans saved before shopping lists existed (explained in words).
 * A11y: one table with a caption and column headers; numbers use tabular figures.
 */
import { CATEGORY_LABELS } from "../../domain/budget.ts";
import { rupees } from "../../lib/format.ts";
import type { Plan, ShoppingBasis } from "../../schemas/plan.ts";

/** How each quantity basis reads in a sentence. */
const BASIS_LABEL: Record<ShoppingBasis, string> = {
  "per-guest": "per guest",
  "per-organiser": "per organiser",
  "per-event": "for the event",
};

/**
 * Shopping list table.
 * @param props - Plan.
 * @param props.plan - Plan whose shopping list to show.
 * @returns Shopping list.
 */
export function ShoppingView({ plan }: { plan: Pick<Plan, "shopping"> }) {
  if (plan.shopping.length === 0)
    return (
      <p className="text-sm text-ink-muted">
        This saved plan was made before shopping lists existed. Plan the event again to get one.
      </p>
    );
  const total = plan.shopping.reduce((sum, entry) => sum + entry.amount, 0);
  return (
    <div>
      <p className="text-sm text-ink-muted">
        Quantities scale with your guests and team. Each budget line is split exactly across its
        items, so this list adds up to {rupees(total)}: your budget minus the contingency reserve.
      </p>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[32rem] text-sm">
          <caption className="sr-only">Shopping list</caption>
          <thead>
            <tr className="text-left text-ink-muted">
              <th scope="col" className="py-1">
                Item
              </th>
              <th scope="col" className="py-1 text-right">
                Qty
              </th>
              <th scope="col" className="py-1 text-right">
                Unit price
              </th>
              <th scope="col" className="py-1 text-right">
                Amount
              </th>
            </tr>
          </thead>
          <tbody>
            {plan.shopping.map((entry) => (
              <tr key={entry.id} className="border-t border-border align-top">
                <td className="py-1.5">
                  <span className="block font-medium">{entry.item}</span>
                  <span className="block text-xs text-ink-muted">
                    {CATEGORY_LABELS[entry.category]} · {entry.perUnit} {entry.unit}{" "}
                    {BASIS_LABEL[entry.basis]}
                  </span>
                </td>
                <td className="py-1.5 text-right font-mono tabular-nums">
                  {entry.qty} {entry.unit}
                </td>
                <td className="py-1.5 text-right font-mono tabular-nums">
                  ~{rupees(entry.unitPrice)}
                </td>
                <td className="py-1.5 text-right font-mono tabular-nums">{rupees(entry.amount)}</td>
              </tr>
            ))}
            <tr className="border-t-2 border-border font-semibold">
              <td className="py-1.5" colSpan={3}>
                Total
              </td>
              <td className="py-1.5 text-right font-mono tabular-nums">{rupees(total)}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
