/**
 * @file Devil's Advocate graph node and the route after it.
 * Owns: running the code checks, applying code repairs, and sending unfixable issues back to Workhorse.
 * Does not: define the rules (src/domain/checks.ts) or write the final plan (finalize.ts).
 * Why: code checks every round at zero AI cost; only judgement calls (e.g. which line to cut for food) go back.
 */
import { REPAIRABLE_RULES, runChecks } from "../../src/domain/checks.js";
import { repairDraft } from "../../src/domain/repair.js";
import { MAX_REVISIONS } from "../config/limits.js";
import { canUseAi, type AgentDeps } from "./deps.js";
import { findingsPreview } from "./previews.js";
import type { PlanState, PlanUpdate } from "./state.js";

/**
 * Checks the draft, repairs what code can, and lists what must go back.
 * @param state - Graph state.
 * @param deps - Agent dependencies.
 * @returns Repaired draft, findings, fixes and open issues.
 */
export function devilsAdvocateNode(state: PlanState, deps: AgentDeps): PlanUpdate {
  const context = { input: deps.input, today: deps.today };
  const round = state.revisions;
  deps.emit({
    type: "step",
    agent: "devils-advocate",
    status: "working",
    text: `Checking the draft (round ${round + 1})…`,
    mode: "ai",
  });
  const first = runChecks(state.draft, context);
  const repairable = first.filter((f) => f.status === "fail" && REPAIRABLE_RULES.has(f.rule));
  const { draft, fixes } = repairDraft(state.draft, repairable, context);
  for (const fix of fixes)
    deps.emit({ type: "fixed", round, rule: fix.rule, message: fix.message });
  const findings = fixes.length ? runChecks(draft, context) : first;
  const open = findings.filter((f) => f.status === "fail" && f.severity === "blocking");
  const sendBack = open.length > 0 && round < MAX_REVISIONS && canUseAi(deps);
  for (const issue of sendBack ? open : []) {
    deps.emit({ type: "sent-back", round: round + 1, rule: issue.rule, message: issue.message });
  }
  const passed = findings.filter((f) => f.status === "pass").length;
  deps.emit({
    type: "step",
    agent: "devils-advocate",
    status: "done",
    text: `${passed} checks passed, ${fixes.length} fixed by code, ${open.length} open${sendBack ? " - sent back to Workhorse" : ""}.`,
    mode: "ai",
    items: findingsPreview(findings),
  });
  return {
    draft,
    findings,
    fixes,
    issues: open.map((f) => f.message),
    sendBack,
    revisions: sendBack ? round + 1 : round,
  };
}

/**
 * Route after Devil's Advocate: back to Workhorse when it sent work back, else finalise.
 * @param state - Graph state after the node ran.
 * @returns Next node name.
 */
export function routeAfterReview(state: PlanState): "revise" | "finalize" {
  return state.sendBack ? "revise" : "finalize";
}
