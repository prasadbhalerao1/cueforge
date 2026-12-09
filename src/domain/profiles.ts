/**
 * @file Planning assumptions per event type: budget weights, cost floors and mandatory checklist items.
 * Owns: every per-type number the engine uses, each with the reason it was chosen.
 * Does not: build plans or run checks (budget.ts, checks.ts do).
 * Why: one table of named, explained assumptions keeps every rule traceable and easy to adjust.
 */
import type { EventInput, EventType } from "../schemas/event.js";
import type { BudgetCategory, MandatoryTag } from "../schemas/plan.js";
import { monthOf } from "./time.js";

/** Share of the budget kept back for surprises; 10% is a common planning reserve. */
export const CONTINGENCY_RATE = 0.1;

/** Below 5% a single late vendor change can overspend the event, so less is flagged. */
export const MIN_CONTINGENCY_RATE = 0.05;

/** Guests above this need written permission and crowd marshals at most Indian campuses and venues. */
const CROWD_THRESHOLD = 100;

/** June–September is the south-west monsoon across most of India, so outdoor events need a rain plan. */
const MONSOON_MONTHS = new Set([6, 7, 8, 9]);

/** A spending category with its relative weight. */
export type CategoryWeight = readonly [BudgetCategory, number];

/** Spending weights for the non-contingency budget (each row sums to 1). */
export const BUDGET_WEIGHTS: Record<EventType, readonly CategoryWeight[]> = {
  // Fests are crowd events: food, sound and prizes dominate.
  fest: [
    ["venue", 0.12],
    ["food", 0.33],
    ["sound", 0.15],
    ["decor", 0.1],
    ["publicity", 0.08],
    ["prizes", 0.12],
    ["logistics", 0.06],
    ["safety", 0.04],
  ],
  // Workshops spend on the room, refreshments and handouts.
  workshop: [
    ["venue", 0.3],
    ["food", 0.35],
    ["sound", 0.1],
    ["publicity", 0.1],
    ["logistics", 0.12],
    ["safety", 0.03],
  ],
  // Birthdays spend mostly on food, cake and decoration.
  birthday: [
    ["venue", 0.15],
    ["food", 0.5],
    ["decor", 0.2],
    ["prizes", 0.1],
    ["logistics", 0.05],
  ],
  other: [
    ["venue", 0.25],
    ["food", 0.4],
    ["sound", 0.1],
    ["decor", 0.1],
    ["publicity", 0.05],
    ["logistics", 0.07],
    ["safety", 0.03],
  ],
};

/**
 * Lowest workable spend per guest in rupees (snacks, water and a share of venue costs).
 * These are planning assumptions, shown to the user as such, not market prices.
 */
export const PER_GUEST_FLOOR: Record<EventType, number> = {
  fest: 80,
  workshop: 120,
  birthday: 250,
  other: 100,
};

/** Food below this share of the per-guest floor means guests go hungry; checked on every draft. */
export const MIN_FOOD_SHARE_OF_FLOOR = 0.5;

/** Mandatory checklist tags with the reason shown when one is missing. */
export interface MandatoryItem {
  tag: MandatoryTag;
  reason: string;
}

/**
 * Checklist items code requires for this event.
 * @param input - The validated event.
 * @returns Mandatory tags with reasons.
 * @example mandatoryItems({ ...fest, guests: 300 }).map((m) => m.tag) // ["water", "first-aid", "permission", "security"]
 */
export function mandatoryItems(input: EventInput): MandatoryItem[] {
  const items: MandatoryItem[] = [
    { tag: "water", reason: "Every event needs drinking water." },
    { tag: "first-aid", reason: "A first-aid kit is needed at any gathering." },
  ];
  if (input.eventType === "fest" || input.guests > CROWD_THRESHOLD) {
    items.push({
      tag: "permission",
      reason: `Fests and events over ${CROWD_THRESHOLD} guests need written permission.`,
    });
  }
  if (input.guests > CROWD_THRESHOLD) {
    items.push({ tag: "security", reason: `Over ${CROWD_THRESHOLD} guests need crowd marshals.` });
  }
  if (input.venue === "outdoor" && MONSOON_MONTHS.has(monthOf(input.date))) {
    items.push({
      tag: "rain-plan",
      reason: "Outdoor event in monsoon months (June–September) needs a rain plan.",
    });
  }
  if (input.eventType === "birthday")
    items.push({ tag: "cake", reason: "A birthday needs the cake ordered." });
  return items;
}
