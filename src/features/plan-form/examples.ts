/**
 * @file One-click example events (a fest, a workshop, a birthday) dated relative to today.
 * Owns: the demo inputs shown as tickets on the landing page.
 * Does not: special-case anything downstream; examples go through the same path as typed input.
 * Why: a first-time visitor sees a full plan in one click, and dates never go stale.
 */
import { addDays } from "../../domain/time.ts";
import type { EventInput } from "../../schemas/event.ts";

/** An example ticket. */
export interface Example {
  id: string;
  title: string;
  summary: string;
  input: EventInput;
}

/** Example data; `daysOut` keeps each date in the future whenever the page is opened. */
const EXAMPLES: (Omit<Example, "input"> & { daysOut: number; input: Omit<EventInput, "date"> })[] =
  [
    {
      id: "fest",
      title: "Tech fest",
      summary: "300 guests · ₹50,000 · 8 h · indoor",
      daysOut: 21,
      input: {
        eventType: "fest",
        budget: 50_000,
        guests: 300,
        startTime: "10:00",
        durationHours: 8,
        venue: "indoor",
        teamSize: 5,
        notes: "Hackathon finals plus a music night.",
      },
    },
    {
      id: "workshop",
      title: "Workshop",
      summary: "40 guests · ₹15,000 · 5 h · indoor",
      daysOut: 14,
      input: {
        eventType: "workshop",
        budget: 15_000,
        guests: 40,
        startTime: "10:00",
        durationHours: 5,
        venue: "indoor",
        teamSize: 3,
        notes: "Intro to Git for first-years.",
      },
    },
    {
      id: "birthday",
      title: "Birthday party",
      summary: "15 guests · ₹8,000 · 4 h · outdoor",
      daysOut: 10,
      input: {
        eventType: "birthday",
        budget: 8000,
        guests: 15,
        startTime: "17:00",
        durationHours: 4,
        venue: "outdoor",
        teamSize: 2,
        notes: "Terrace party, vegetarian food.",
      },
    },
  ];

/**
 * Builds the three examples.
 * @param today - Today's date.
 * @returns Examples dated 3 weeks, 2 weeks and 10 days out.
 */
export function buildExamples(today: string): Example[] {
  return EXAMPLES.map(({ daysOut, input, ...rest }) => ({
    ...rest,
    input: { ...input, date: addDays(today, daysOut) },
  }));
}
