/**
 * @file The event form's input controls.
 * Owns: rendering each field with its label, hint and error.
 * Does not: hold state or validate (PlanForm does).
 * States: normal, error per field. A11y: native inputs and radios, labels via Field, 44 px targets.
 */
import { CONTROL_CLASS, Field } from "../../components/ui/Field.tsx";
import { VenueAndNotes } from "./VenueAndNotes.tsx";

/** Form values as text (numbers stay strings until parsed). */
export interface FormValues {
  eventType: string;
  date: string;
  budget: string;
  guests: string;
  startTime: string;
  durationHours: string;
  venue: string;
  teamSize: string;
  notes: string;
}

/** Field names. */
const FIELD_KEYS: readonly (keyof FormValues)[] = [
  "eventType",
  "date",
  "budget",
  "guests",
  "startTime",
  "durationHours",
  "venue",
  "teamSize",
  "notes",
];

/**
 * Narrows a string to a form field name.
 * @param key - Candidate name.
 * @returns True when it names a field.
 */
export function isFieldKey(key: string): key is keyof FormValues {
  return FIELD_KEYS.some((field) => field === key);
}

/** Props for {@link FormFields}. */
export interface FormFieldsProps {
  values: FormValues;
  errors: Partial<Record<keyof FormValues, string>>;
  today: string;
  types: [string, string][];
  maxNotes: number;
  onChange: (patch: Partial<FormValues>) => void;
}

/** Numeric fields with their label and hint. */
const NUMBERS: {
  key: "budget" | "guests" | "durationHours" | "teamSize";
  label: string;
  hint: string;
}[] = [
  { key: "budget", label: "Budget (₹)", hint: "Total you can spend, in whole rupees." },
  { key: "guests", label: "Guests", hint: "Expected headcount." },
  { key: "durationHours", label: "Duration (hours)", hint: "Single day, must end by midnight." },
  { key: "teamSize", label: "Organisers", hint: "People who can own tasks." },
];

/**
 * The form controls.
 * @param props - Values, errors, options and change handler.
 * @returns Field grid.
 */
export function FormFields({ values, errors, today, types, maxNotes, onChange }: FormFieldsProps) {
  return (
    <div className="mt-5 grid gap-4 sm:grid-cols-2">
      <Field label="Event type" error={errors.eventType}>
        {({ id, describedBy, invalid }) => (
          <select
            id={id}
            aria-describedby={describedBy}
            aria-invalid={invalid}
            className={CONTROL_CLASS}
            value={values.eventType}
            onChange={(e) => {
              onChange({ eventType: e.target.value });
            }}
          >
            {types.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        )}
      </Field>
      <Field label="Date" error={errors.date}>
        {({ id, describedBy, invalid }) => (
          <input
            id={id}
            type="date"
            min={today}
            aria-describedby={describedBy}
            aria-invalid={invalid}
            className={CONTROL_CLASS}
            value={values.date}
            onChange={(e) => {
              onChange({ date: e.target.value });
            }}
          />
        )}
      </Field>
      {NUMBERS.map(({ key, label, hint }) => (
        <Field key={key} label={label} hint={hint} error={errors[key]}>
          {({ id, describedBy, invalid }) => (
            <input
              id={id}
              type="number"
              inputMode="numeric"
              min={1}
              aria-describedby={describedBy}
              aria-invalid={invalid}
              className={CONTROL_CLASS}
              value={values[key]}
              onChange={(e) => {
                onChange({ [key]: e.target.value });
              }}
            />
          )}
        </Field>
      ))}
      <Field label="Start time" error={errors.startTime}>
        {({ id, describedBy, invalid }) => (
          <input
            id={id}
            type="time"
            aria-describedby={describedBy}
            aria-invalid={invalid}
            className={CONTROL_CLASS}
            value={values.startTime}
            onChange={(e) => {
              onChange({ startTime: e.target.value });
            }}
          />
        )}
      </Field>
      <VenueAndNotes values={values} errors={errors} maxNotes={maxNotes} onChange={onChange} />
    </div>
  );
}
