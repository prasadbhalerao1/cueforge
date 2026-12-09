/**
 * @file Tests for the code checks, repairs, schedule maths and the template plan.
 * Owns: one failing and one passing case per rule, and the repair → re-check loop.
 * Does not: test the AI agents (server tests use a fake transport).
 * Why: these rules are the Devil's Advocate's proof; each must fail and pass for the right reason.
 */
import { describe, expect, it } from "vitest";
import type { Finding } from "../schemas/plan.ts";
import { TODAY, fest } from "../test/fixtures.ts";
import { runChecks, type Draft } from "./checks.ts";
import { finalizePlan, templateDraft } from "./plan-builder.ts";
import { rebalanceFood, repairDraft } from "./repair.ts";
import { findOverlaps, layout, repack } from "./schedule.ts";

const context = { input: fest(), today: TODAY };
const failing = (findings: Finding[]) => findings.filter((f) => f.status === "fail");
const rulesOf = (findings: Finding[]) => [...new Set(failing(findings).map((f) => f.rule))];

/**
 * Template draft with some fields replaced.
 * @param patch - Fields to replace.
 * @returns Draft.
 */
const broken = (patch: Partial<Draft>): Draft => ({ ...templateDraft(fest()), ...patch });

describe("template plan", () => {
  it.each([
    fest(),
    fest({ eventType: "workshop", guests: 40, budget: 15_000 }),
    fest({ eventType: "birthday", guests: 15, budget: 8000 }),
  ])("passes every blocking check for %#", (input) => {
    const findings = runChecks(templateDraft(input), { input, today: "2027-01-10" });
    expect(failing(findings).filter((f) => f.severity === "blocking")).toEqual([]);
  });
  it("finalises with dated tasks and the source label", () => {
    const plan = finalizePlan(templateDraft(fest()), {
      input: fest(),
      today: TODAY,
      findings: [],
      source: "template",
      shopping: [],
    });
    expect(plan.checklist.every((task) => task.dueDate <= "2027-01-22")).toBe(true);
    expect(plan.source).toBe("template");
    // Every schedule block gets an owner, and the shopping list spends exactly the non-reserve budget.
    expect(plan.schedule.every((block) => block.owner?.startsWith("Organiser "))).toBe(true);
    const reserve = plan.budget.find((line) => line.category === "contingency")?.amount ?? 0;
    const spent = plan.shopping.reduce((sum, item) => sum + item.amount, 0);
    expect(spent).toBe(fest().budget - reserve);
  });
});

describe("code checks", () => {
  it("flags overspend, low contingency and short food", () => {
    const budget = [
      { id: "f", category: "food" as const, label: "Food", amount: 1000 },
      { id: "d", category: "decor" as const, label: "Decor", amount: 51_400 },
    ];
    const findings = runChecks(broken({ budget }), context);
    expect(rulesOf(findings)).toEqual([
      "budget.within-cap",
      "budget.contingency",
      "budget.food-per-guest",
    ]);
    expect(findings[0]?.message).toContain("₹2,400 over");
  });
  it("flags clashes, blocks outside hours, missing and late tasks", () => {
    const schedule = [
      { id: "a", title: "Opening", startMin: 600, endMin: 700 },
      { id: "b", title: "Talks", startMin: 650, endMin: 1200 },
    ];
    const tasks = [{ title: "Book venue", tag: "general" as const, leadDays: 30 }];
    expect(rulesOf(runChecks(broken({ schedule, tasks }), context))).toEqual([
      "schedule.no-overlap",
      "schedule.in-window",
      "checklist.mandatory",
      "checklist.on-time",
    ]);
  });
});

describe("repair", () => {
  it("fixes every repairable rule so the re-check passes", () => {
    const draft = broken({
      budget: [{ id: "f", category: "food", label: "Food", amount: 60_000 }],
      schedule: [
        { id: "a", title: "A", startMin: 600, endMin: 900 },
        { id: "b", title: "B", startMin: 800, endMin: 1300 },
      ],
      tasks: [],
    });
    const { draft: fixed, fixes } = repairDraft(draft, failing(runChecks(draft, context)), context);
    expect(fixes.map((f) => f.rule)).toEqual([
      "budget.within-cap",
      "schedule.no-overlap",
      "checklist.mandatory",
    ]);
    expect(rulesOf(runChecks(fixed, context))).toEqual([]);
  });
  it("leaves a passing draft alone", () => {
    expect(repairDraft(templateDraft(fest()), [], context).fixes).toEqual([]);
  });
  it("moves money from optional lines into short food, creating the line if needed", () => {
    const budget = [
      { id: "d", category: "decor" as const, label: "Decor", amount: 40_000 },
      { id: "c", category: "contingency" as const, label: "Reserve", amount: 10_000 },
    ];
    const { draft, fixes } = rebalanceFood(broken({ budget }), context);
    expect(draft.budget.find((l) => l.category === "food")?.amount).toBe(12_000);
    expect(fixes[0]?.message).toContain("₹12,000");
    expect(rebalanceFood(templateDraft(fest()), context).fixes).toEqual([]);
    const nothingToCut = [
      { id: "c", category: "contingency" as const, label: "Reserve", amount: 50_000 },
    ];
    expect(rebalanceFood(broken({ budget: nothingToCut }), context).fixes).toEqual([]);
  });
});

describe("food rebalance with an existing line", () => {
  it("tops up the food line from decor", () => {
    const budget = [
      { id: "f", category: "food" as const, label: "Food", amount: 1000 },
      { id: "d", category: "decor" as const, label: "Decor", amount: 39_000 },
    ];
    const { draft } = rebalanceFood(broken({ budget }), context);
    expect(draft.budget.find((l) => l.category === "food")?.amount).toBe(12_000);
  });
  it("orders same-start blocks by end time", () => {
    const same = [
      { id: "a", title: "A", startMin: 600, endMin: 700 },
      { id: "b", title: "B", startMin: 600, endMin: 650 },
    ];
    expect(findOverlaps(same)[0]?.first.id).toBe("b");
  });
});

describe("schedule maths", () => {
  it("lays segments to fill the window and repacks clashes in order", () => {
    const blocks = layout(
      [
        { title: "A", weight: 1 },
        { title: "B", weight: 1 },
      ],
      { start: 600, end: 720 },
    );
    expect(blocks.map((b) => [b.startMin, b.endMin])).toEqual([
      [600, 660],
      [660, 720],
    ]);
    const clashing = [{ ...blocks[1], id: "x", title: "X", startMin: 610, endMin: 700 }, ...blocks];
    const packed = repack(clashing, { start: 600, end: 720 });
    expect(findOverlaps(packed)).toEqual([]);
    expect(packed.at(-1)?.endMin).toBeLessThanOrEqual(720);
  });
});
