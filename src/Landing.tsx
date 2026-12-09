/**
 * @file Public introduction and sample workshop run sheet.
 * Owns: the landing promise, example tickets and illustrated handoff.
 * Does not: start a planning run or read saved events.
 * Why: organisers can inspect an example before sharing event details.
 * States: static preview. A11y: headed sections and ordinary navigation links.
 */
import { useEffect, useRef } from "react";
import { ArrowUpRight, CornerDownLeft } from "lucide-react";
import { templateDraft } from "./domain/plan-builder.ts";
import { buildExamples } from "./features/plan-form/examples.ts";
import { ScheduleView } from "./features/plan-view/SectionViews.tsx";
import { LaneEntry } from "./features/agent-theatre/LaneEntry.tsx";
import { AGENT_LABELS, type StreamEvent } from "./schemas/stream.ts";

const tickets = buildExamples("2026-01-01");
const workshop = tickets.find((ticket) => ticket.id === "workshop");
const trail: StreamEvent[] = [
  {
    type: "step",
    agent: "mastermind",
    mode: "template",
    status: "working",
    text: "Assign the run sheet, budget and checklist.",
  },
  {
    type: "step",
    agent: "workhorse",
    mode: "template",
    status: "working",
    text: "Draft the sessions and split the budget.",
  },
  {
    type: "sent-back",
    round: 1,
    rule: "budget.food-per-guest",
    message: "₹40 per guest falls below the workshop’s ₹60 food allowance.",
  },
  {
    type: "step",
    agent: "workhorse",
    mode: "ai",
    status: "done",
    text: "Food for 40 guests: ₹1,600 → ₹2,400.",
  },
];

/** Observe the handoff once so offscreen motion waits for the reader. */
function useReviewMotion() {
  const review = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const list = review.current;
    if (!list || typeof IntersectionObserver === "undefined") return undefined;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        list.dataset.visible = "true";
        observer.disconnect();
      }
    });
    observer.observe(list);
    return () => {
      observer.disconnect();
    };
  }, []);
  return review;
}

/**
 * Public event-planning introduction.
 * @returns Landing content.
 */
export function Landing() {
  const review = useReviewMotion();
  return (
    <>
      <section className="hero grid items-center gap-10 py-12 lg:grid-cols-2 lg:py-20">
        <div>
          <p className="eyebrow">Fests, workshops &amp; parties</p>
          <h1 className="my-5 text-[clamp(3rem,6vw,5.5rem)] leading-[0.99] font-semibold">
            From guest list to run sheet.
          </h1>
          <p className="max-w-md text-lg text-ink-muted">
            Give three agents your date, headcount and budget. Get a timed schedule, a budget that
            adds up and a checklist your team can share.
          </p>
          <a
            href="/plan"
            className="mt-7 inline-flex min-h-12 items-center gap-5 rounded-xl bg-accent px-5 font-medium text-accent-ink hover:shadow-lg"
          >
            Plan an event <ArrowUpRight aria-hidden="true" size={16} />
          </a>
        </div>
        {workshop && (
          <section className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-border px-5 py-3 text-xs text-ink-muted">
              <span>Sample run sheet</span>
              <span className="font-mono">WORKSHOP</span>
            </div>
            <div className="p-6">
              <h2 className="text-2xl font-semibold">Intro to Git</h2>
              <p className="mb-4 text-sm text-ink-muted">{workshop.summary}</p>
              <ScheduleView plan={templateDraft(workshop.input)} />
            </div>
          </section>
        )}
      </section>
      <section className="border-t border-border py-8">
        <h2 className="mb-5 text-2xl font-semibold">Example review round</h2>
        <ol ref={review} className="review grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {trail.map((event, index) => (
            <li key={index} className="border-t border-border pt-3">
              <h3 className="mb-2 text-sm font-semibold">
                {event.type === "step" ? AGENT_LABELS[event.agent] : "Devil’s Advocate"}
              </h3>
              <ul>
                <LaneEntry event={event} />
              </ul>
            </li>
          ))}
        </ol>
      </section>
      <section className="border-t border-border py-8">
        <h2 className="mb-5 text-2xl font-semibold">Start with an example</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {tickets.map((ticket) => (
            <a
              key={ticket.id}
              className="ticket card p-4 hover:border-accent"
              href={"/plan?example=" + ticket.id}
            >
              <CornerDownLeft aria-hidden="true" size={16} />
              <strong className="mt-3 block">{ticket.title}</strong>
              <span className="text-sm text-ink-muted">{ticket.summary}</span>
            </a>
          ))}
        </div>
      </section>
    </>
  );
}
