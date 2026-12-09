/**
 * @file The event form: rough-brief converter, demo loader, and validated structured fields.
 * Owns: form state as text and turning it into a validated EventInput (same zod schema as the API).
 * Does not: plan or check anything (agents and src/domain do).
 * States: neutral blank defaults, demo (fills the form and starts the run), brief-extracted, field errors.
 * A11y: native controls, labels, errors via aria-describedby, focus moves to the first invalid field on submit.
 */
import { useState, type SyntheticEvent } from "react";
import { Button } from "../../components/ui/Button.tsx";
import { addDays } from "../../domain/time.ts";
import {
  EVENT_LIMITS,
  EVENT_TYPES,
  EVENT_TYPE_LABELS,
  EventInputSchema,
  type EventInput,
} from "../../schemas/event.ts";
import { BriefBox } from "./BriefBox.tsx";
import { buildExamples } from "./examples.ts";
import { FormFields, isFieldKey, type FormValues } from "./FormFields.tsx";

/** Props for {@link PlanForm}. */
export interface PlanFormProps {
  today: string;
  initial: EventInput | undefined;
  busy: boolean;
  onSubmit: (input: EventInput) => void;
}

const NUMERIC = ["budget", "guests", "durationHours", "teamSize"] as const;
const DEFAULT_DAYS_OUT = 14;

/**
 * Converts an input to form text.
 * @param input - Event input.
 * @returns Form values.
 */
function toValues(input: EventInput): FormValues {
  return {
    ...input,
    budget: String(input.budget),
    guests: String(input.guests),
    durationHours: String(input.durationHours),
    teamSize: String(input.teamSize),
  };
}

/**
 * Parses form text with the shared schema plus the "not in the past" rule.
 * @param values - Form text.
 * @param today - Today's date.
 * @returns Input or field errors.
 */
function parse(
  values: FormValues,
  today: string,
): { input?: EventInput; errors: Partial<Record<keyof FormValues, string>> } {
  const raw = {
    ...values,
    ...Object.fromEntries(
      NUMERIC.map((key) => [key, values[key] === "" ? Number.NaN : Number(values[key])]),
    ),
  };
  const parsed = EventInputSchema.safeParse(raw);
  const errors: Partial<Record<keyof FormValues, string>> = {};
  for (const issue of parsed.success ? [] : parsed.error.issues) {
    const field = String(issue.path[0] ?? "");
    if (isFieldKey(field) && !(field in errors)) errors[field] = issue.message;
  }
  if (values.date && values.date < today) errors.date = "Choose today or a future date.";
  return parsed.success && !errors.date ? { input: parsed.data, errors } : { errors };
}

/**
 * Neutral starting input when no demo or saved session is loaded.
 * @param today - Today's date.
 * @returns Valid neutral EventInput.
 */
function blankInput(today: string): EventInput {
  return {
    eventType: "other",
    date: addDays(today, DEFAULT_DAYS_OUT),
    budget: 10_000,
    guests: 20,
    startTime: "10:00",
    durationHours: 3,
    venue: "indoor",
    teamSize: 2,
    notes: "",
  };
}

/**
 * Event form.
 * @param props - Today, initial input, busy flag and submit handler.
 * @returns Form markup.
 */
export function PlanForm({ today, initial, busy, onSubmit }: PlanFormProps) {
  const examples = buildExamples(today);
  const [values, setValues] = useState<FormValues>(() => toValues(initial ?? blankInput(today)));
  const [errors, setErrors] = useState<Partial<Record<keyof FormValues, string>>>({});
  const submit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = parse(values, today);
    setErrors(result.errors);
    if (result.input) onSubmit(result.input);
    else document.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  };
  return (
    <form onSubmit={submit} noValidate aria-labelledby="form-title" className="card p-5 sm:p-6">
      <h2 id="form-title" className="text-xl font-semibold">
        Your event
      </h2>
      <fieldset className="mt-3">
        <legend className="text-sm text-ink-muted">
          Try a demo event — the agents start planning it right away:
        </legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-3">
          {examples.map((example) => {
            const active =
              values.eventType === example.input.eventType &&
              values.notes === example.input.notes &&
              values.budget === String(example.input.budget);
            return (
              <button
                key={example.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setValues(toValues(example.input));
                  setErrors({});
                  onSubmit(example.input);
                }}
                className={`min-h-11 rounded-lg border px-3 py-2 text-left transition-colors duration-150 hover:border-accent ${
                  active ? "border-accent bg-bg/60" : "border-dashed border-border"
                }`}
              >
                <span className="block font-medium">{example.title}</span>
                <span className="block text-xs text-ink-muted">{example.summary}</span>
              </button>
            );
          })}
        </div>
      </fieldset>
      <BriefBox
        today={today}
        maxNotes={EVENT_LIMITS.maxNotes}
        busy={busy}
        onApply={(event) => {
          setValues(toValues(event));
          setErrors({});
        }}
      />
      <FormFields
        values={values}
        errors={errors}
        today={today}
        types={EVENT_TYPES.map((t) => [t, EVENT_TYPE_LABELS[t]])}
        maxNotes={EVENT_LIMITS.maxNotes}
        onChange={(patch) => {
          setValues((v) => ({ ...v, ...patch }));
        }}
      />
      <Button type="submit" className="mt-5 w-full sm:w-auto" disabled={busy} aria-busy={busy}>
        {!busy && (
          <kbd
            aria-hidden="true"
            className="mr-1 rounded border border-accent-ink/40 px-1.5 py-0.5 font-mono text-[11px]"
          >
            Enter
          </kbd>
        )}
        {busy ? "Agents are planning…" : "Plan with the agent trio"}
      </Button>
    </form>
  );
}
