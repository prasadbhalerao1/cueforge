/**
 * @file Proven vs opinion: code-checked findings with their numbers, and AI concerns labelled as not verified.
 * Owns: the two-lane presentation of findings.
 * Does not: run checks (src/domain/checks.ts) or review (the AI agent).
 * States: all passing, some failing/open, fixed, no AI concerns. A11y: two headed lists, status as icon + word.
 */
import { CircleCheck, CircleX, MessageCircleWarning, Wrench } from "lucide-react";
import type { Finding, Plan } from "../../schemas/plan.ts";

const STATUS = {
  pass: { Icon: CircleCheck, word: "Passed", tone: "text-ok" },
  fixed: { Icon: Wrench, word: "Fixed by code", tone: "text-ok" },
  fail: { Icon: CircleX, word: "Needs you", tone: "text-danger" },
  open: { Icon: MessageCircleWarning, word: "AI opinion, not verified", tone: "text-warn" },
} as const;

/**
 * One finding row.
 * @param props - Finding.
 * @param props.finding - Finding to show.
 * @returns List item.
 */
function FindingRow({ finding }: { finding: Finding }) {
  const { Icon, word, tone } = STATUS[finding.status];
  return (
    <li
      className={`rounded-lg p-3 ${finding.lane === "ai" ? "border border-dashed border-warn" : "border border-border"}`}
    >
      <span className={`flex items-center gap-1 text-sm font-semibold ${tone}`}>
        <Icon aria-hidden="true" className="size-4" /> {word}
        {finding.lane === "code" && (
          <span className="font-mono text-xs text-ink-muted">· {finding.rule}</span>
        )}
      </span>
      <span className="mt-1 block text-sm">{finding.message}</span>
    </li>
  );
}

/**
 * Both lanes.
 * @param props - Plan.
 * @param props.plan - Plan to show.
 * @returns Checks view.
 */
export function ChecksView({ plan }: { plan: Plan }) {
  const code = plan.findings.filter((f) => f.lane === "code");
  const ai = plan.findings.filter((f) => f.lane === "ai");
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <section aria-labelledby="code-lane">
        <h3 id="code-lane" className="font-semibold">
          Checked by code ({code.filter((f) => f.status !== "fail").length}/{code.length} ok)
        </h3>
        <p className="text-xs text-ink-muted">Rule id, numbers and result from tested code.</p>
        <ul className="mt-2 space-y-2">
          {code.map((finding, index) => (
            <FindingRow key={`${finding.id}-${index}`} finding={finding} />
          ))}
        </ul>
      </section>
      <section aria-labelledby="ai-lane">
        <h3 id="ai-lane" className="font-semibold">
          AI concerns ({ai.length})
        </h3>
        <p className="text-xs text-ink-muted">
          Devil's Advocate's opinions. Not verified; you decide.
        </p>
        <ul className="mt-2 space-y-2">
          {ai.map((finding) => (
            <FindingRow key={finding.id} finding={finding} />
          ))}
          {ai.length === 0 && (
            <li className="text-sm text-ink-muted">
              No AI concerns this time (or the AI was unavailable).
            </li>
          )}
        </ul>
      </section>
    </div>
  );
}
