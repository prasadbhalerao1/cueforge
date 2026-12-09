/**
 * @file Workhorse revision node: answers a Devil's Advocate send-back with a small budget patch.
 * Owns: asking for the patch and applying it through the domain.
 * Does not: decide what failed (devils-advocate.ts) or fix it by code (src/domain/repair.ts).
 * Why: only failing items and rule messages are sent, and only changed lines come back (SRS §11).
 */
import { applyChanges, totalOf } from "../../src/domain/budget.js";
import { runPrompt } from "../ai/run-prompt.js";
import type { AgentDeps } from "./deps.js";
import { budgetPatchPrompt } from "./prompts/critic.js";
import type { PlanState, PlanUpdate } from "./state.js";

/**
 * Workhorse revision: patches the budget lines Devil's Advocate sent back.
 * @param state - Graph state with open issues.
 * @param deps - Agent dependencies.
 * @returns Patched draft (unchanged when the patch failed).
 */
export async function workhorseReviseNode(state: PlanState, deps: AgentDeps): Promise<PlanUpdate> {
  const text = `Revising the budget (round ${state.revisions})…`;
  deps.emit({ type: "step", agent: "workhorse", status: "working", text, mode: "ai" });
  const issues = state.issues;
  const result = await runPrompt(deps.run, budgetPatchPrompt, {
    event: deps.input,
    lines: state.draft.budget,
    issues,
  });
  if (!result.ok) {
    const failed = "Revision failed; Devil's Advocate will decide.";
    deps.emit({ type: "step", agent: "workhorse", status: "done", text: failed, mode: "template" });
    return {};
  }
  const budget = applyChanges(state.draft.budget, result.value.changes);
  const foodAmount = (lines: typeof budget) =>
    totalOf(lines.filter((line) => line.category === "food")).toLocaleString("en-IN");
  const done = `Food allocation: \u20b9${foodAmount(state.draft.budget)} \u2192 \u20b9${foodAmount(budget)}.`;
  deps.emit({ type: "step", agent: "workhorse", status: "done", text: done, mode: "ai" });
  return { draft: { ...state.draft, budget } };
}
