/**
 * @file Plan summary: stat chips for checks passed, auto-fixed, sent back, needs you and suggestions, plus how the
 * plan was made.
 * Owns: counting findings by status for display.
 * Does not: decide any status (src/domain/checks.ts does).
 * States: AI plan, template plan, cached. A11y: a description list, so each number has its label.
 */
import type { PlanEvent } from "../../schemas/stream.ts";
import type { Plan } from "../../schemas/plan.ts";

/** Props for {@link PlanSummary}. */
export interface PlanSummaryProps {
  plan: Plan;
  stats: PlanEvent["stats"];
}

/**
 * Summary chips.
 * @param props - Plan (possibly what-if adjusted) and run stats.
 * @returns Summary markup.
 */
export function PlanSummary({ plan, stats }: PlanSummaryProps) {
  const code = plan.findings.filter((f) => f.lane === "code");
  const fixed = code.filter((f) => f.status === "fixed").length;
  const open = code.filter((f) => f.status === "fail").length;
  const chips: [string, number, string][] = [
    ["Checks passed", code.length - open - fixed, "text-ok"],
    ["Auto-fixed", fixed, "text-ok"],
    ["Sent back", stats.revisions, "text-danger"],
    ["Need you", open, open ? "text-danger" : "text-ink"],
    ["Suggestions", plan.findings.filter((f) => f.lane === "ai").length, "text-warn"],
  ];
  const how =
    plan.source === "ai"
      ? `Drafted by the agents in ${(stats.ms / 1000).toFixed(1)} s with ${stats.aiCalls} AI calls${stats.cached ? " on the original run (cached, no new calls)" : ""}.`
      : "The AI was unavailable, so the plan was built from the template; the same checks were applied.";
  return (
    <div className="mt-3">
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {chips.map(([label, value, tone]) => (
          <div key={label} className="rounded-xl border border-border bg-bg/60 px-3 py-2">
            <dt className="text-xs text-ink-muted">{label}</dt>
            <dd className={`font-mono text-2xl font-semibold tabular-nums ${tone}`}>{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-sm text-ink-muted">{how}</p>
    </div>
  );
}
