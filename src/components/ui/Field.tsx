/**
 * @file Labelled form field with hint and error wiring.
 * Owns: label/input association, aria-describedby and aria-invalid.
 * Does not: validate (the zod schema does) or hold state (the form does).
 * States: normal, hint, error. A11y: label via useId, error announced through aria-describedby, 44 px targets.
 */
import { useId, type ReactNode } from "react";

/** Props for {@link Field}. */
export interface FieldProps {
  label: string;
  hint?: string;
  error?: string | undefined;
  /** Renders the control with the ids it must use. */
  children: (ids: { id: string; describedBy: string | undefined; invalid: boolean }) => ReactNode;
}

/** Shared input classes so every control looks and sizes the same. */
export const CONTROL_CLASS =
  "mt-1 block min-h-11 w-full rounded-lg border border-border bg-surface px-3 py-2 text-ink aria-[invalid=true]:border-danger";

/**
 * A form field.
 * @param props - Label, hint, error and the control renderer.
 * @returns Field markup.
 */
export function Field({ label, hint, error, children }: FieldProps) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;
  return (
    <div>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {children({ id, describedBy, invalid: Boolean(error) })}
      {hint && (
        <p id={hintId} className="mt-1 text-xs text-ink-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="mt-1 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
