/**
 * @file Budget arithmetic: exact allocation in whole rupees, totals, contingency and scaling to a cap.
 * Owns: every rupee figure the product shows.
 * Does not: choose categories for AI drafts (Workhorse does) or decide pass/fail (checks.ts does).
 * Why: an LLM's sums cannot be trusted; this code makes lines add up exactly and explains each figure.
 */
import type { BudgetCategory, BudgetLine } from "../schemas/plan.js";
import { CONTINGENCY_RATE, MIN_CONTINGENCY_RATE, type CategoryWeight } from "./profiles.js";

/**
 * Formats whole rupees with Indian digit grouping.
 * @param amount - Rupees.
 * @returns e.g. "₹1,50,000".
 */
export function formatRupees(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

/** Readable label per category. */
export const CATEGORY_LABELS: Record<BudgetCategory, string> = {
  venue: "Venue and setup",
  food: "Food and water",
  sound: "Sound and AV",
  decor: "Decoration",
  publicity: "Publicity and printing",
  prizes: "Prizes and gifts",
  logistics: "Transport and logistics",
  safety: "Safety and first aid",
  contingency: "Contingency reserve",
};

/** An item and its share in rupees. */
export interface Share<T> {
  item: T;
  amount: number;
}

/**
 * Splits `total` across items by weight in whole rupees that sum exactly to `total` (largest-remainder method).
 * @param total - Rupees to split.
 * @param items - Items to receive a share.
 * @param weightOf - Non-negative weight of an item (any scale).
 * @returns Each item with its integer amount, in input order.
 * @example distribute(100, ["a", "b", "c"], () => 1).map((s) => s.amount) // [34, 33, 33]
 */
export function distribute<T>(
  total: number,
  items: readonly T[],
  weightOf: (item: T) => number,
): Share<T>[] {
  const sum = items.reduce((acc, item) => acc + weightOf(item), 0);
  if (sum <= 0) return items.map((item) => ({ item, amount: 0 }));
  const parts = items.map((item, index) => {
    const raw = (total * weightOf(item)) / sum;
    return { item, index, amount: Math.floor(raw), rest: raw - Math.floor(raw) };
  });
  const left = total - parts.reduce((acc, part) => acc + part.amount, 0);
  const bonus = new Set(
    [...parts]
      .sort((x, y) => y.rest - x.rest)
      .slice(0, left)
      .map((part) => part.index),
  );
  return parts.map((part) => ({
    item: part.item,
    amount: part.amount + (bonus.has(part.index) ? 1 : 0),
  }));
}

/**
 * Sum of all budget lines.
 * @param lines - Budget lines.
 * @returns Total rupees.
 */
export function totalOf(lines: readonly BudgetLine[]): number {
  return lines.reduce((acc, line) => acc + line.amount, 0);
}

/**
 * Rupees in the contingency line(s).
 * @param lines - Budget lines.
 * @returns Contingency rupees.
 */
export function contingencyOf(lines: readonly BudgetLine[]): number {
  return totalOf(lines.filter((line) => line.category === "contingency"));
}

/**
 * Builds a budget from category weights, reserving the contingency first.
 * @param budget - Total rupees.
 * @param weights - [category, weight] pairs for spending categories.
 * @returns Lines that sum exactly to `budget`.
 * @example allocate(50000, [["food", 1]]) // food 45000 + contingency 5000
 */
export function allocate(budget: number, weights: readonly CategoryWeight[]): BudgetLine[] {
  const reserve = Math.round(budget * CONTINGENCY_RATE);
  const shares = distribute(budget - reserve, weights, ([, weight]) => weight);
  return [
    ...shares.map(({ item: [category], amount }) => line(category, amount)),
    line("contingency", reserve),
  ];
}

/**
 * Repairs a draft budget: keeps at least the minimum contingency and scales spending lines to fit the cap.
 * @param lines - Draft lines (may overspend or lack contingency).
 * @param budget - Cap in rupees.
 * @returns Lines summing exactly to `budget` with a healthy contingency.
 */
export function fitToBudget(lines: readonly BudgetLine[], budget: number): BudgetLine[] {
  const spending = lines.filter((entry) => entry.category !== "contingency");
  const draftReserve = contingencyOf(lines);
  const reserve =
    draftReserve >= budget * MIN_CONTINGENCY_RATE
      ? Math.min(draftReserve, budget)
      : Math.round(budget * CONTINGENCY_RATE);
  const spendable = budget - reserve;
  // Under-spending drafts keep their amounts; the unspent rupees join the reserve instead of inflating lines.
  if (totalOf(spending) <= spendable)
    return [...spending, line("contingency", budget - totalOf(spending))];
  const fitted = distribute(spendable, spending, (entry) => entry.amount).map(
    ({ item, amount }) => ({ ...item, amount }),
  );
  return [...fitted, line("contingency", reserve)];
}

/**
 * Creates a budget line with a stable id.
 * @param category - Category.
 * @param amount - Rupees.
 * @returns Budget line.
 */
function line(category: BudgetCategory, amount: number): BudgetLine {
  return { id: `budget-${category}`, category, label: CATEGORY_LABELS[category], amount };
}

/** A replacement amount for one category, as proposed in a Workhorse patch. */
export interface BudgetChange {
  category: BudgetCategory;
  amount: number;
}

/**
 * Applies a patch: replaces the amount of each named category, adding a line when it is missing.
 * @param lines - Current lines.
 * @param changes - Category amounts to set.
 * @returns New lines (input untouched).
 * @example applyChanges([food 1000], [{ category: "food", amount: 9000 }])[0].amount // 9000
 */
export function applyChanges(
  lines: readonly BudgetLine[],
  changes: readonly BudgetChange[],
): BudgetLine[] {
  const next = lines.map((entry) => ({ ...entry }));
  for (const change of changes) {
    const existing = next.find((entry) => entry.category === change.category);
    if (existing) existing.amount = change.amount;
    else next.push(line(change.category, change.amount));
  }
  return next;
}
