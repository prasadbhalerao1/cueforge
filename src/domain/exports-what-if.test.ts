/**
 * @file Tests for exports (CSV, iCalendar), what-if recomputation and trade-offs.
 * Owns: export formats, formula-injection guard, flipped checks.
 * Does not: test downloads (browser concern).
 * Why: exported files are what organisers actually use; they must be exact and safe.
 */
import { describe, expect, it } from "vitest";
import { TODAY, fest } from "../test/fixtures.ts";
import { applyChanges } from "./budget.ts";
import { runChecks } from "./checks.ts";
import { budgetCsv, checklistIcs, shoppingCsv } from "./exports.ts";
import { applyTradeOff } from "./feasibility.ts";
import { finalizePlan, templateDraft } from "./plan-builder.ts";
import { whatIf } from "./what-if.ts";

const input = fest();
const draft = templateDraft(input);
const plan = finalizePlan(draft, {
  input,
  today: TODAY,
  findings: runChecks(draft, { input, today: TODAY }),
  source: "template",
  shopping: [],
});

describe("exports", () => {
  it("exports the shopping list with a total and neutralised formulas", () => {
    const csv = shoppingCsv([
      {
        id: "a",
        category: "food",
        item: "=HYPERLINK()",
        unit: "plate, veg",
        basis: "per-guest",
        perUnit: 1,
        qty: 40,
        unitPrice: 150,
        amount: 6000,
      },
      {
        id: "b",
        category: "decor",
        item: "Banner",
        unit: "piece",
        basis: "per-event",
        perUnit: 2,
        qty: 2,
        unitPrice: 500,
        amount: 1000,
      },
    ]);
    expect(csv.split("\n")).toEqual([
      "Category,Item,Qty,Unit,Unit price (INR),Amount (INR)",
      'food,\'=HYPERLINK(),40,"plate, veg",150,6000',
      "decor,Banner,2,piece,500,1000",
      ",Total,,,,7000",
      "",
    ]);
  });
  it("writes a CSV that sums and neutralises formulas", () => {
    const csv = budgetCsv([
      { id: "a", category: "food", label: "Food, snacks", amount: 100 },
      { id: "b", category: "decor", label: '=HYPERLINK("x")', amount: 50 },
    ]);
    expect(csv).toBe(
      'Category,Item,Amount (INR)\nfood,"Food, snacks",100\ndecor,"\'=HYPERLINK(""x"")",50\n,Total,150\n',
    );
  });
  it("writes an all-day event per task with escaped text", () => {
    const ics = checklistIcs(
      [
        {
          ...plan.checklist[0],
          id: "t1",
          title: "Book hall; confirm, pay",
          dueDate: "2027-01-01",
          owner: "Organiser 1",
          tag: "general",
          leadDays: 21,
          late: false,
        },
      ],
      "20270101T000000Z",
    );
    expect(ics).toContain("DTSTART;VALUE=DATE:20270101\r\n");
    expect(ics).toContain("SUMMARY:Book hall\\; confirm\\, pay\r\n");
    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
  });
});

describe("what-if", () => {
  it("rescales the budget exactly and reports flipped checks", () => {
    const result = whatIf(plan, { input, change: { guests: 900, budget: 50_000 }, today: TODAY });
    expect(result.plan.budget.reduce((sum, line) => sum + line.amount, 0)).toBe(50_000);
    expect(result.changed.some((line) => line.startsWith("Now failing"))).toBe(true);
    const back = whatIf(result.plan, {
      input: result.input,
      change: { guests: 300, budget: 50_000 },
      today: TODAY,
    });
    expect(back.changed.some((line) => line.startsWith("Now passing"))).toBe(true);
  });
  it("patches budget lines, adding a missing category", () => {
    const patched = applyChanges(
      [{ id: "f", category: "food", label: "Food", amount: 10 }],
      [
        { category: "food", amount: 20 },
        { category: "decor", amount: 5 },
      ],
    );
    expect(patched.map((line) => [line.category, line.amount])).toEqual([
      ["food", 20],
      ["decor", 5],
    ]);
    expect(budgetCsv([{ id: "a", category: "venue", label: "Hall", amount: 1 }])).toContain(
      "venue,Hall,1",
    );
  });
  it("reports checks that did not exist before as changes", () => {
    const bare = { ...plan, findings: [] };
    expect(
      whatIf(bare, { input, change: { guests: 300, budget: 50_000 }, today: TODAY }).changed,
    ).toEqual([]);
    expect(
      whatIf(bare, { input, change: { guests: 3000, budget: 50_000 }, today: TODAY }).changed
        .length,
    ).toBeGreaterThan(0);
  });
  it("applies trade-offs", () => {
    expect(applyTradeOff(input, { kind: "fewer-guests", value: 62, text: "" }).guests).toBe(62);
    expect(applyTradeOff(input, { kind: "more-budget", value: 90_000, text: "" }).budget).toBe(
      90_000,
    );
  });
});
