/**
 * @file Venue choice and free-text notes for the event form.
 * Owns: the indoor/outdoor radios and the notes textarea.
 * Does not: hold state or validate (PlanForm does).
 * States: normal, error. A11y: radios in a fieldset with a legend, labelled textarea with hint and error.
 */
import { CONTROL_CLASS, Field } from "../../components/ui/Field.tsx";
import type { FormValues } from "./FormFields.tsx";

/** Props for {@link VenueAndNotes}. */
export interface VenueAndNotesProps {
  values: FormValues;
  errors: Partial<Record<keyof FormValues, string>>;
  maxNotes: number;
  onChange: (patch: Partial<FormValues>) => void;
}

/**
 * Venue radios and notes.
 * @param props - Values, errors, notes limit and change handler.
 * @returns Controls.
 */
export function VenueAndNotes({ values, errors, maxNotes, onChange }: VenueAndNotesProps) {
  return (
    <>
      <fieldset>
        <legend className="text-sm font-medium">Venue</legend>
        <div className="mt-1 flex gap-2">
          {["indoor", "outdoor"].map((venue) => (
            <label
              key={venue}
              className="flex min-h-11 flex-1 items-center gap-2 rounded-lg border border-border px-3 capitalize"
            >
              <input
                type="radio"
                name="venue"
                value={venue}
                checked={values.venue === venue}
                onChange={() => {
                  onChange({ venue });
                }}
              />
              {venue}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="sm:col-span-2">
        <Field
          label="Timeline wishes, activities & notes (optional)"
          hint={`Sessions, food preferences, gear or constraints (${values.notes.length}/${maxNotes} chars).`}
          error={errors.notes}
        >
          {({ id, describedBy, invalid }) => (
            <textarea
              id={id}
              rows={3}
              maxLength={maxNotes}
              aria-describedby={describedBy}
              aria-invalid={invalid}
              className={CONTROL_CLASS}
              value={values.notes}
              onChange={(e) => {
                onChange({ notes: e.target.value });
              }}
            />
          )}
        </Field>
      </div>
    </>
  );
}
