/**
 * @file Feasibility gate: can this budget cover this many guests for this kind of event?
 * Owns: the per-guest verdict and the trade-offs offered when the answer is no.
 * Does not: block planning (the user may continue with a warning) or price individual items.
 * Why: an impossible brief should get an honest answer and options, not a confident fake plan (SRS U4).
 */
import type { EventInput } from "../schemas/event.js";
import { formatRupees } from "./budget.js";
import { PER_GUEST_FLOOR } from "./profiles.js";

/** A concrete change that would make the plan workable. */
export interface TradeOff {
  kind: "fewer-guests" | "more-budget";
  value: number;
  text: string;
}

/** The feasibility verdict. */
export interface Feasibility {
  feasible: boolean;
  perGuest: number;
  floor: number;
  options: TradeOff[];
}

/**
 * Compares rupees per guest with the planning floor for the event type.
 * @param input - Validated event.
 * @returns Verdict, figures and trade-offs (empty when feasible).
 * @example checkFeasibility({ ...fest, budget: 5000, guests: 500 }).options[0].text // "Invite up to 62 guests"
 */
export function checkFeasibility(input: EventInput): Feasibility {
  const floor = PER_GUEST_FLOOR[input.eventType];
  const perGuest = Math.floor(input.budget / input.guests);
  if (perGuest >= floor) return { feasible: true, perGuest, floor, options: [] };
  const maxGuests = Math.floor(input.budget / floor);
  const neededBudget = input.guests * floor;
  const options: TradeOff[] = [];
  if (maxGuests >= 1) {
    options.push({
      kind: "fewer-guests",
      value: maxGuests,
      text: `Invite up to ${maxGuests} guests`,
    });
  }
  options.push({
    kind: "more-budget",
    value: neededBudget,
    text: `Raise the budget to ${formatRupees(neededBudget)}`,
  });
  return { feasible: false, perGuest, floor, options };
}

/**
 * Applies a trade-off to the event.
 * @param input - Event.
 * @param option - Chosen trade-off.
 * @returns Event with fewer guests or a higher budget.
 * @example applyTradeOff(fest, { kind: "fewer-guests", value: 62, text: "" }).guests // 62
 */
export function applyTradeOff(input: EventInput, option: TradeOff): EventInput {
  return option.kind === "fewer-guests"
    ? { ...input, guests: option.value }
    : { ...input, budget: option.value };
}
