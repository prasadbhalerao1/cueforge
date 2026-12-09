/**
 * @file Shared test inputs: realistic events for each type.
 * Owns: fixture builders used by domain, server and UI tests.
 * Does not: ship in the app bundle (test-only folder).
 * Why: one fixture source keeps tests short and stops them drifting apart.
 */
import type { EventInput } from "../schemas/event.js";

/** "Today" for every test so dates are reproducible. */
export const TODAY = "2027-01-01";

/**
 * A 300-guest college fest three weeks out; override any field.
 * @param overrides - Fields to change.
 * @returns Valid event input.
 */
export function fest(overrides: Partial<EventInput> = {}): EventInput {
  return {
    eventType: "fest",
    date: "2027-01-22",
    budget: 50_000,
    guests: 300,
    startTime: "10:00",
    durationHours: 8,
    venue: "indoor",
    teamSize: 5,
    notes: "",
    ...overrides,
  };
}
