/**
 * @file Tests for budget arithmetic, time maths, feasibility and quantities.
 * Owns: boundary cases for every number shown to the user.
 * Does not: test checks or repair (checks.test.ts).
 * Why: every rupee, date and quantity is decided here, so each rule has a table of cases.
 */
import { describe, expect, it } from "vitest";
import { TODAY, fest } from "../test/fixtures.ts";
import { allocate, contingencyOf, fitToBudget, distribute, totalOf } from "./budget.ts";
import { buildChecklist, countdownLabel, daysLeft } from "./checklist.ts";
import { checkFeasibility } from "./feasibility.ts";
import { mandatoryItems } from "./profiles.ts";
import { quantities } from "./quantities.ts";
import { addDays, daysBetween, formatMinutes, isWeekend, monthOf, toMinutes } from "./time.ts";

describe("time", () => {
  it.each([
    ["00:00", 0],
    ["09:30", 570],
    ["23:59", 1439],
  ])("toMinutes(%s) = %d and back", (time, minutes) => {
    expect(toMinutes(time)).toBe(minutes);
    expect(formatMinutes(minutes)).toBe(time);
  });
  it.each([
    ["2027-03-01", -1, "2027-02-28"],
    ["2028-03-01", -1, "2028-02-29"],
    ["2026-12-31", 1, "2027-01-01"],
  ])("addDays(%s, %d) = %s", (iso, days, expected) => {
    expect(addDays(iso, days)).toBe(expected);
    expect(daysBetween(iso, expected)).toBe(days);
  });
  it("reads month and weekend", () => {
    expect(monthOf("2027-07-15")).toBe(7);
    expect(isWeekend("2027-01-02")).toBe(true);
    expect(isWeekend("2027-01-03")).toBe(true);
    expect(isWeekend("2027-01-04")).toBe(false);
  });
});

describe("budget", () => {
  it.each([
    [100, [1, 1, 1], [34, 33, 33]],
    [10, [0, 0], [0, 0]],
    [7, [1, 2], [2, 5]],
  ])("distribute(%d, %j) = %j", (total, weights, expected) => {
    expect(distribute(total, weights, (weight) => weight).map((share) => share.amount)).toEqual(
      expected,
    );
  });
  it("allocates exactly with a 10% reserve", () => {
    const lines = allocate(50_000, [
      ["food", 0.5],
      ["venue", 0.5],
    ]);
    expect(totalOf(lines)).toBe(50_000);
    expect(contingencyOf(lines)).toBe(5000);
  });
  it("scales an overspending draft down to the cap", () => {
    const draft = [...allocate(60_000, [["food", 1]])].map((line) => ({
      ...line,
      amount: line.category === "contingency" ? 0 : 60_000,
    }));
    const fitted = fitToBudget(draft, 50_000);
    expect(totalOf(fitted)).toBe(50_000);
    expect(contingencyOf(fitted)).toBe(5000);
  });
  it("keeps an under-spending draft and moves the rest to contingency", () => {
    const draft = allocate(40_000, [["food", 1]]);
    const fitted = fitToBudget(draft, 50_000);
    expect(fitted.find((line) => line.category === "food")?.amount).toBe(36_000);
    expect(contingencyOf(fitted)).toBe(14_000);
  });
});

describe("feasibility", () => {
  it("passes a workable budget", () => {
    expect(checkFeasibility(fest())).toMatchObject({ feasible: true, perGuest: 166, options: [] });
  });
  it("offers trade-offs when the budget is too small", () => {
    const result = checkFeasibility(fest({ budget: 5000, guests: 500 }));
    expect(result.feasible).toBe(false);
    expect(result.options.map((o) => o.value)).toEqual([62, 40_000]);
  });
  it("only offers more budget when not even one guest fits", () => {
    expect(
      checkFeasibility(fest({ eventType: "birthday", budget: 200, guests: 10 })).options,
    ).toHaveLength(1);
  });
});

describe("mandatory items and quantities", () => {
  it.each([
    [fest(), ["water", "first-aid", "permission", "security"]],
    [fest({ eventType: "birthday", guests: 15 }), ["water", "first-aid", "cake"]],
    [
      fest({ eventType: "workshop", guests: 40, venue: "outdoor", date: "2027-07-10" }),
      ["water", "first-aid", "rain-plan"],
    ],
  ])("mandatory tags %#", (input, tags) => {
    expect(mandatoryItems(input).map((item) => item.tag)).toEqual(tags);
  });
  it("scales quantities with guests, hours and venue", () => {
    const indoor = quantities(fest({ durationHours: 6 }));
    expect(indoor.find((q) => q.id === "water")?.amount).toBe(360);
    expect(indoor.find((q) => q.id === "food")?.amount).toBe(660);
    const small = quantities(fest({ guests: 10, durationHours: 2, venue: "outdoor" }));
    expect(small.find((q) => q.id === "bins")?.amount).toBe(2);
    expect(small.find((q) => q.id === "food")?.amount).toBe(11);
    expect(small.find((q) => q.id === "water")?.amount).toBe(8);
  });
});

describe("checklist", () => {
  const context = { eventDate: "2027-01-22", today: TODAY, teamSize: 2 };
  it("dates tasks back from the event, balances owners and flags late ones", () => {
    const tasks = buildChecklist(
      [
        { title: "Book venue", tag: "general", leadDays: 30 },
        { title: "Water", tag: "water", leadDays: 2 },
        { title: "Cake", tag: "cake", leadDays: 2 },
      ],
      context,
    );
    expect(tasks.map((task) => [task.dueDate, task.owner, task.late])).toEqual([
      ["2026-12-23", "Organiser 1", true],
      ["2027-01-20", "Organiser 2", false],
      ["2027-01-20", "Organiser 1", false],
    ]);
    expect(countdownLabel(tasks[0] ?? { dueDate: "" }, "2027-01-22")).toBe("D-30");
    expect(countdownLabel({ dueDate: "2027-01-22" }, "2027-01-22")).toBe("D-day");
    expect(daysLeft(TODAY, "2027-01-22")).toBe(21);
  });
});
