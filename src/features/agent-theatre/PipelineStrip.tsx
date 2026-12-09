/**
 * @file Visual three-agent handoff pipeline bar inside the Agent Theatre.
 * Owns: rendering the live Mastermind → Workhorse ↔ Devil's Advocate progression and send-back/fix counts.
 * Does not: manage stream state (use-plan-run.ts) or render lane logs (AgentTheatre.tsx).
 * States: waiting, active (pulsing dot), done, send-back badge.
 * A11y: decorative indicators use aria-hidden; status counts remain readable text.
 */
import { ArrowLeftRight, ArrowRight, Check } from "lucide-react";
import { AGENTS, AGENT_LABELS, type AgentId, type StreamEvent } from "../../schemas/stream.ts";

/** Props for {@link PipelineStrip}. */
export interface PipelineStripProps {
  events: StreamEvent[];
  activeAgent: AgentId | undefined;
  running: boolean;
}

/**
 * Connected pipeline strip showing which agent holds the baton and whether work was sent back.
 * @param props - Stream events, currently active agent and running flag.
 * @returns Pipeline strip markup.
 */
export function PipelineStrip({ events, activeAgent, running }: PipelineStripProps) {
  const sentBackCount = events.filter((e) => e.type === "sent-back").length;
  const fixedCount = events.filter((e) => e.type === "fixed").length;
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-border bg-bg/60 px-3 py-2 text-xs">
      {AGENTS.map((agent, index) => {
        const done = events.some(
          (e) => e.type === "step" && e.agent === agent && e.status === "done",
        );
        const active = running && activeAgent === agent;
        return (
          <div key={agent} className="flex items-center gap-2">
            {index === 1 && <ArrowRight aria-hidden="true" className="size-3.5 text-ink-muted" />}
            {index === 2 && (
              <ArrowLeftRight aria-hidden="true" className="size-3.5 text-ink-muted" />
            )}
            <span
              className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 font-medium transition-colors duration-150 ${
                active
                  ? "border-accent bg-surface text-ink"
                  : done
                    ? "border-border bg-surface text-ink"
                    : "border-transparent text-ink-muted"
              }`}
            >
              <span className="font-mono text-[11px] text-ink-muted">0{index + 1}</span>
              {AGENT_LABELS[agent]}
              {active && (
                <span aria-hidden="true" className="size-2 animate-pulse rounded-full bg-accent" />
              )}
              {!active && done && (
                <Check aria-hidden="true" className="size-3.5 text-ok" strokeWidth={2} />
              )}
            </span>
          </div>
        );
      })}
      {sentBackCount > 0 && (
        <span className="ml-auto rounded-md border border-danger/40 bg-surface px-2 py-0.5 font-mono text-[11px] text-danger tabular-nums">
          Sent back ×{sentBackCount}
        </span>
      )}
      {fixedCount > 0 && (
        <span
          className={`${sentBackCount === 0 ? "ml-auto" : ""} rounded-md border border-ok/40 bg-surface px-2 py-0.5 font-mono text-[11px] text-ok tabular-nums`}
        >
          Auto-fixed ×{fixedCount}
        </span>
      )}
    </div>
  );
}
