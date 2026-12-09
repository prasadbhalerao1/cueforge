/**
 * @file Button primitive: the one button style used across the app.
 * Owns: variants, the loading state (aria-busy + disabled) and the focus ring inherited from :focus-visible.
 * Does not: decide what happens on click.
 * States: idle, loading. A11y: always a real <button>; loading keeps the label so screen readers hear what is pending.
 */
import type { ButtonHTMLAttributes } from "react";

/** Button props: native attributes plus a visual variant and loading flag. */
export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary";
  loading?: boolean;
}

const VARIANTS = {
  primary: "bg-accent text-accent-ink hover:opacity-90",
  secondary: "border border-border bg-surface text-ink hover:bg-bg",
} as const;

/**
 * Accessible button.
 * @param props - Button props.
 */
export function Button({
  variant = "primary",
  loading = false,
  className = "",
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type="button"
      {...rest}
      disabled={loading || rest.disabled}
      aria-busy={loading || undefined}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 font-medium transition-opacity disabled:opacity-60 ${VARIANTS[variant]} ${className}`}
    >
      {children}
    </button>
  );
}
