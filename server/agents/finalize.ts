/**
 * @file Finalize node: last-resort code repair, the single AI risk review, and plan assembly.
 * Owns: the final findings list (code lane + AI lane) and the plan's source label.
 * Does not: run the revision loop (graph.ts) or define rules (src/domain).
 * Why: whatever happened upstream, the user gets a plan whose numbers passed code checks, with any remaining issue
 * listed honestly and AI opinions labelled as not verified.
 */
import { runChecks } from "../../src/domain/checks.js";
import { finalizePlan } from "../../src/domain/plan-builder.js";
import { rebalanceFood } from "../../src/domain/repair.js";
import type { Finding, Plan } from "../../src/schemas/plan.js";
import { runPrompt } from "../ai/run-prompt.js";
import { canUseAi, type AgentDeps } from "./deps.js";
import { clip } from "./previews.js";
import { reviewPrompt, type ReviewItem } from "./prompts/critic.js";
import type { PlanState, PlanUpdate } from "./state.js";

/**
 * Items the reviewer may reference, as short id: text lines, using the final plan's ids.
 * @param plan - Assembled plan.
 * @returns Review items.
 */
function reviewItems(plan: Plan): ReviewItem[] {
  return [
    ...plan.schedule.map((item) => ({ id: item.id, text: item.title })),
    ...plan.budget.map((line) => ({ id: line.id, text: `${line.label} ₹${line.amount}` })),
    ...plan.checklist.map((task) => ({ id: task.id, text: `${task.title} (due ${task.dueDate})` })),
  ];
}

/**
 * Asks Devil's Advocate (AI) for soft risks once; returns them as unverified AI-lane findings.
 * @param plan - Assembled plan.
 * @param deps - Agent dependencies.
 * @returns AI findings (empty when AI is unavailable).
 */
async function aiConcerns(plan: Plan, deps: AgentDeps): Promise<Finding[]> {
  if (!canUseAi(deps)) return [];
  const result = await runPrompt(deps.run, reviewPrompt, {
    event: deps.input,
    items: reviewItems(plan),
  });
  if (!result.ok) return [];
  return result.value.concerns.map((concern, index) => ({
    id: `ai-${index + 1}`,
    lane: "ai",
    rule: "ai.review",
    severity: "info",
    status: "open",
    message: concern.text,
    itemId: concern.itemId,
  }));
}

/**
 * Builds the final plan.
 * @param state - Graph state.
 * @param deps - Agent dependencies.
 * @returns The plan.
 */
export async function finalizeNode(state: PlanState, deps: AgentDeps): Promise<PlanUpdate> {
  const context = { input: deps.input, today: deps.today };
  const { draft, fixes } = state.issues.length
    ? rebalanceFood(state.draft, context)
    : { draft: state.draft, fixes: [] };
  for (const fix of fixes)
    deps.emit({ type: "fixed", round: state.revisions, rule: fix.rule, message: fix.message });
  const findings = fixes.length ? runChecks(draft, context) : state.findings;
  deps.emit({
    type: "step",
    agent: "devils-advocate",
    status: "working",
    text: "Reviewing the final plan for practical risks…",
    mode: "ai",
  });
  const base = finalizePlan(draft, {
    input: deps.input,
    today: deps.today,
    findings: [...state.fixes, ...fixes, ...findings],
    source: state.aiSections > 0 ? "ai" : "template",
    shopping: state.shopping,
  });
  const concerns = await aiConcerns(base, deps);
  deps.emit({
    type: "step",
    agent: "devils-advocate",
    status: "done",
    text: concerns.length
      ? `Raised ${concerns.length} concern(s) for you to judge.`
      : "No AI concerns this time; code checks stand.",
    mode: concerns.length ? "ai" : "template",
    items: clip(concerns.map((concern) => concern.message)),
  });
  const plan = { ...base, findings: [...base.findings, ...concerns] };
  return { draft, plan };
}
