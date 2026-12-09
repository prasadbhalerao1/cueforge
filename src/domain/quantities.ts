/**
 * @file Per-guest quantity sheet: water, food, seating, bins, volunteers and first-aid kits.
 * Owns: every quantity the product shows, with the formula that produced it.
 * Does not: price items (budget.ts) or call AI.
 * Why: guessed quantities are where hand-made plans fail on the day; ratios are named planning assumptions.
 */
import type { EventInput, EventType } from "../schemas/event.js";

/** Litres of drinking water per guest per hour; heat and sun outdoors roughly double intake. */
const WATER_L_PER_GUEST_HOUR = { indoor: 0.2, outdoor: 0.4 } as const;

/** 10% extra food covers walk-ins and second helpings. */
const FOOD_BUFFER = 1.1;

/** Events of 5+ hours span a meal time, so a second serving (meal + snack) is planned. */
const HOURS_FOR_TWO_SERVINGS = 5;

/** Share of guests seated at once: workshops are fully seated, fests mostly move around. */
const SEATED_SHARE: Record<EventType, number> = {
  fest: 0.4,
  workshop: 1,
  birthday: 0.8,
  other: 0.6,
};

/** One bin per 50 guests keeps walking distance short; never fewer than 2. */
const GUESTS_PER_BIN = 50;
const MIN_BINS = 2;

/** One volunteer per 25 guests at crowd events, per 40 elsewhere; at least 2 for any event. */
const GUESTS_PER_VOLUNTEER: Record<EventType, number> = {
  fest: 25,
  workshop: 40,
  birthday: 40,
  other: 30,
};
const MIN_VOLUNTEERS = 2;

/** One kit per 100 guests so a kit is always nearby. */
const GUESTS_PER_FIRST_AID_KIT = 100;

/** One quantity row with its explanation. */
export interface Quantity {
  id: string;
  label: string;
  amount: number;
  unit: string;
  formula: string;
}

/**
 * Water, food and seating for the event.
 * @param input - Validated event.
 * @returns Supply rows.
 */
function supplies(input: EventInput): Quantity[] {
  const { guests, durationHours: hours, venue, eventType } = input;
  const waterRate = WATER_L_PER_GUEST_HOUR[venue];
  const servings = hours >= HOURS_FOR_TWO_SERVINGS ? 2 : 1;
  const seated = SEATED_SHARE[eventType];
  return [
    {
      id: "water",
      label: "Drinking water",
      unit: "L",
      amount: Math.ceil(guests * hours * waterRate),
      formula: `${guests} guests × ${hours} h × ${waterRate} L (${venue})`,
    },
    {
      id: "food",
      label: "Food servings",
      unit: "servings",
      amount: Math.ceil(guests * servings * FOOD_BUFFER),
      formula: `${guests} × ${servings} serving(s) + 10% buffer`,
    },
    {
      id: "chairs",
      label: "Chairs",
      unit: "chairs",
      amount: Math.ceil(guests * seated),
      formula: `${guests} × ${Math.round(seated * 100)}% seated at once`,
    },
  ];
}

/**
 * Bins, volunteers and first-aid kits for the event.
 * @param input - Validated event.
 * @returns Facility rows.
 */
function facilities(input: EventInput): Quantity[] {
  const { guests, eventType } = input;
  const perVolunteer = GUESTS_PER_VOLUNTEER[eventType];
  return [
    {
      id: "bins",
      label: "Dustbins",
      unit: "bins",
      amount: Math.max(MIN_BINS, Math.ceil(guests / GUESTS_PER_BIN)),
      formula: `1 per ${GUESTS_PER_BIN} guests, min ${MIN_BINS}`,
    },
    {
      id: "volunteers",
      label: "Volunteers on the day",
      unit: "people",
      amount: Math.max(MIN_VOLUNTEERS, Math.ceil(guests / perVolunteer)),
      formula: `1 per ${perVolunteer} guests, min ${MIN_VOLUNTEERS}`,
    },
    {
      id: "first-aid",
      label: "First-aid kits",
      unit: "kits",
      amount: Math.ceil(guests / GUESTS_PER_FIRST_AID_KIT),
      formula: `1 per ${GUESTS_PER_FIRST_AID_KIT} guests`,
    },
  ];
}

/**
 * Computes the quantity sheet for an event.
 * @param input - Validated event (guests, hours, venue, type).
 * @returns Quantities with formulas.
 * @example quantities({ ...fest, guests: 300, durationHours: 6, venue: "indoor" })[0].amount // 360 (litres)
 */
export function quantities(input: EventInput): Quantity[] {
  return [...supplies(input), ...facilities(input)];
}
