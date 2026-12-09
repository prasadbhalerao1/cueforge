/**
 * @file Tests for the shopping list: quantities per basis and exact rupee splits per budget category.
 * Owns: the guarantee that the shopping list always sums to the spending budget.
 * Does not: test the AI prompt (server/agents/plan.test.ts does).
 * Why: shopping numbers are shown as facts, so every rule behind them needs a failing-case test.
 */
import { describe, expect, it } from "vitest";
import type { BudgetLine, ShoppingItem } from "../schemas/plan.ts";
import { fest } from "../test/fixtures.ts";
import { buildShopping, draftsOf, quantityFor, type ShoppingDraft } from "./shopping.ts";

const line = (
  category: BudgetLine["category"],
  amount: number,
  id: string = category,
): BudgetLine => ({
  id,
  category,
  label: category,
  amount,
});

const water: ShoppingDraft = {
  category: "food",
  item: "Water bottles",
  unit: "bottle",
  basis: "per-guest",
  perUnit: 2,
  weight: 1,
};

const sum = (items: readonly ShoppingItem[]) => items.reduce((acc, item) => acc + item.amount, 0);

describe("quantityFor", () => {
  it.each([
    ["per-guest", 3, 900],
    ["per-organiser", 2, 10],
    ["per-event", 4, 4],
  ] as const)("scales %s by %i", (basis, perUnit, expected) => {
    expect(quantityFor({ basis, perUnit }, { guests: 300, teamSize: 5 })).toBe(expected);
  });
});

describe("buildShopping", () => {
  it("splits each category exactly and skips the contingency reserve", () => {
    const budget = [line("food", 10_001), line("venue", 5000), line("contingency", 2000)];
    const meals = { ...water, item: "Meals", unit: "plate", perUnit: 1, weight: 3 };
    const items = buildShopping(budget, [water, meals], fest());
    expect(sum(items)).toBe(15_001);
    expect(items.map((item) => item.item)).toEqual([
      "Water bottles",
      "Meals",
      "Venue booking and setup",
    ]);
    expect(items[0]).toMatchObject({ qty: 600, amount: 2500, unitPrice: 4 });
  });

  it("merges repeated categories and drops categories with no money", () => {
    const budget = [line("food", 3000, "a"), line("food", 2000, "b"), line("decor", 0)];
    const items = buildShopping(budget, [], fest());
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ category: "food", amount: 5000, qty: 300 });
  });

  it("rebuilds the same split from a finished list (what-if)", () => {
    const first = buildShopping([line("food", 9000)], [water], fest());
    const reserveItem: ShoppingItem = {
      id: "buy-reserve",
      category: "contingency",
      item: "Reserve",
      unit: "lot",
      basis: "per-event",
      perUnit: 1,
      qty: 1,
      unitPrice: 0,
      amount: 0,
    };
    const drafts = draftsOf([...first, reserveItem]);
    expect(drafts).toHaveLength(1);
    expect(buildShopping([line("food", 9000)], drafts, fest())).toEqual(first);
  });
});
