/**
 * @file Rough event brief box: lets an organiser paste plain-English ideas and timelines to populate the form.
 * Owns: brief text state, validation, calling /api/parse-brief with offline fallback, and status announcement.
 * Does not: run the agent trio or hold structured form state (PlanForm does).
 * States: idle, converting, converted (AI or offline parser), short-input error.
 * A11y: Field wiring, aria-busy button, polite live region for extraction feedback.
 */
import { SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { Button } from "../../components/ui/Button.tsx";
import { CONTROL_CLASS, Field } from "../../components/ui/Field.tsx";
import { parseBriefFallback } from "../../domain/parse-brief.ts";
import { api } from "../../lib/api-client.ts";
import { BriefParseRequestSchema, type EventInput } from "../../schemas/event.ts";

/** Props for {@link BriefBox}. */
export interface BriefBoxProps {
  today: string;
  maxNotes: number;
  busy: boolean;
  onApply: (event: EventInput) => void;
}

const PLACEHOLDER =
  'e.g. "College tech fest in 3 weeks, 300 guests, ₹50,000, 5 volunteers, indoor hall 10am–6pm. Keynote, hackathon judging, lunch and music night."';

/**
 * Rough-idea to structured-fields converter.
 * @param props - Today's date, max notes length, busy flag and apply callback.
 * @returns Brief input box.
 */
export function BriefBox({ today, maxNotes, busy, onApply }: BriefBoxProps) {
  const [brief, setBrief] = useState("");
  const [parsing, setParsing] = useState(false);
  const [error, setError] = useState<string>();
  const [status, setStatus] = useState<string>();

  const convert = async () => {
    const checked = BriefParseRequestSchema.safeParse({ brief });
    if (!checked.success) {
      setError(checked.error.issues[0]?.message ?? "Write a short event description.");
      return;
    }
    setError(undefined);
    setParsing(true);
    try {
      const reply = await api.parseBrief(checked.data.brief);
      onApply(reply.event);
      setStatus(
        reply.source === "ai"
          ? "Converted with AI into the fields below. Review or edit anything before planning."
          : "Converted locally into the fields below. Review or edit anything before planning.",
      );
    } catch {
      onApply(parseBriefFallback(checked.data.brief, today));
      setStatus(
        "Converted locally into the fields below. Review or edit anything before planning.",
      );
    } finally {
      setParsing(false);
    }
  };

  return (
    <div className="mt-4 rounded-xl border border-border bg-bg/60 p-3.5">
      <Field
        label="Start from a rough idea & timeline (optional)"
        hint="Paste your event idea, headcount, budget or desired sessions — AI fills the fields below."
        error={error}
      >
        {({ id, describedBy, invalid }) => (
          <textarea
            id={id}
            rows={3}
            maxLength={maxNotes}
            placeholder={PLACEHOLDER}
            aria-describedby={describedBy}
            aria-invalid={invalid}
            className={CONTROL_CLASS}
            value={brief}
            onChange={(e) => {
              setBrief(e.target.value);
              if (error) setError(undefined);
            }}
          />
        )}
      </Field>
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
        <Button
          type="button"
          variant="secondary"
          loading={parsing}
          disabled={busy || parsing}
          onClick={() => {
            void convert();
          }}
          className="text-sm"
        >
          <SlidersHorizontal aria-hidden="true" className="size-4 text-accent" strokeWidth={1.5} />
          {parsing ? "Converting…" : "Convert to structured fields"}
        </Button>
        <span className="font-mono text-xs text-ink-muted tabular-nums">
          {brief.length}/{maxNotes}
        </span>
      </div>
      {status && (
        <p role="status" className="mt-2 text-xs text-ok">
          {status}
        </p>
      )}
    </div>
  );
}
