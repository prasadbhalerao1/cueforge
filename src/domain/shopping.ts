/**
 * @file Shopping list: turns item ideas into quantities and prices that sum exactly to each budget category.
 * Owns: quantity per basis, splitting each category's rupees across its items, and default items per category.
 * Does not: choose items for AI plans (Workhorse does) or check the budget (checks.ts does).
 * Why: the AI may suggest what to buy, but only code decides how many and how much, so the list matches the budget.
 */
import type { EventInput } from "../schemas/event.js";
import type { BudgetCategory, BudgetLine, ShoppingBasis, ShoppingItem } from "../schemas/plan.js";
import { distribute } from "./budget.js";

/** Categories money is spent on; the contingency reserve is deliberately not shopped for. */
export type SpendCategory = Exclude<BudgetCategory, "contingency">;

/** An item idea before code sizes and prices it. */
export interface ShoppingDraft {
  category: SpendCategory;
  item: string;
  unit: string;
  basis: ShoppingBasis;
  /** Units per guest, organiser or event (1–10). */
  perUnit: number;
  /** Relative share of the category's rupees (any positive scale). */
  weight: number;
}

/** Purchases used for the template plan and for any category the AI left without items. */
const DEFAULT_ITEMS: Record<SpendCategory, Omit<ShoppingDraft, "category" | "weight">> = {
  venue: { item: "Venue booking and setup", unit: "booking", basis: "per-event", perUnit: 1 },
  food: { item: "Meals and snacks", unit: "plate", basis: "per-guest", perUnit: 1 },
  sound: { item: "PA system and microphones", unit: "set", basis: "per-event", perUnit: 1 },
  decor: { item: "Decoration and signage", unit: "lot", basis: "per-event", perUnit: 1 },
  publicity: { item: "Posters and printed passes", unit: "lot", basis: "per-event", perUnit: 1 },
  prizes: { item: "Prizes and certificates", unit: "lot", basis: "per-event", perUnit: 1 },
  logistics: { item: "Transport and runners", unit: "trip", basis: "per-event", perUnit: 1 },
  safety: { item: "First-aid kit and supplies", unit: "kit", basis: "per-event", perUnit: 1 },
};

/**
 * How many units to buy for a basis.
 * @param draft - Basis and units per basis.
 * @param input - Event (guests and team size).
 * @returns Whole units, at least 1.
 * @example quantityFor({ basis: "per-guest", perUnit: 2 }, { guests: 40, teamSize: 3 }) // 80
 */
export function quantityFor(
  draft: Pick<ShoppingDraft, "basis" | "perUnit">,
  input: Pick<EventInput, "guests" | "teamSize">,
): number {
  const base =
    draft.basis === "per-guest"
      ? input.guests
      : draft.basis === "per-organiser"
        ? input.teamSize
        : 1;
  return Math.max(1, draft.perUnit * base);
}

/**
 * Sizes and prices one category's items so their amounts sum exactly to the category total.
 * @param category - Spending category.
 * @param total - Rupees budgeted for it.
 * @param context - Item ideas and the event.
 * @param context.drafts - All item ideas (only this category's are used).
 * @param context.input - Event.
 * @returns Shopping items (none when nothing is budgeted).
 */
function itemsFor(
  category: SpendCategory,
  total: number,
  context: { drafts: readonly ShoppingDraft[]; input: EventInput },
): ShoppingItem[] {
  if (total <= 0) return [];
  const own = context.drafts.filter((draft) => draft.category === category);
  const ideas = own.length ? own : [{ ...DEFAULT_ITEMS[category], category, weight: 1 }];
  return distribute(total, ideas, (idea) => idea.weight).map(({ item: idea, amount }, index) => {
    const qty = quantityFor(idea, context.input);
    return {
      id: `buy-${category}-${index + 1}`,
      category,
      item: idea.item,
      unit: idea.unit,
      basis: idea.basis,
      perUnit: idea.perUnit,
      qty,
      unitPrice: Math.round(amount / qty),
      amount,
    };
  });
}

/**
 * Builds the shopping list for a budget: every spending category's rupees are split across its items.
 * @param budget - Final budget lines.
 * @param drafts - Item ideas from Workhorse (may be empty).
 * @param input - Event.
 * @returns Items whose amounts sum to the budget minus the contingency reserve.
 * @example buildShopping([{ category: "food", amount: 6000, ... }], [], workshop)[0] // 40 plates at ₹150
 */
export function buildShopping(
  budget: readonly BudgetLine[],
  drafts: readonly ShoppingDraft[],
  input: EventInput,
): ShoppingItem[] {
  const totals = new Map<SpendCategory, number>();
  for (const line of budget) {
    if (line.category === "contingency") continue;
    totals.set(line.category, (totals.get(line.category) ?? 0) + line.amount);
  }
  return [...totals].flatMap(([category, total]) => itemsFor(category, total, { drafts, input }));
}

/**
 * Turns a finished shopping list back into ideas, weighted by their current amounts (used by what-if).
 * @param items - Shopping items.
 * @returns Drafts that rebuild the same split at the same totals.
 */
export function draftsOf(items: readonly ShoppingItem[]): ShoppingDraft[] {
  return items.flatMap((entry) =>
    entry.category === "contingency"
      ? []
      : [
          {
            category: entry.category,
            item: entry.item,
            unit: entry.unit,
            basis: entry.basis,
            perUnit: entry.perUnit,
            weight: entry.amount,
          },
        ],
  );
}
