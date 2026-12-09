/**
 * @file Short numeric transition for a what-if label.
 * Owns: interpolation of the visible value between slider changes.
 * Does not: alter slider state or any plan calculation.
 * Why: organisers can follow which value changed while dragging.
 * States: settled or changing. A11y: assistive technology receives the final value immediately.
 */
import { useEffect, useRef } from "react";
import { rupees } from "../../lib/format.ts";
import { DURATION } from "../../styles/motion.ts";

/**
 * Animated guest count or amount.
 * @param props - Current value and its unit.
 * @param props.value - Final integer from the slider.
 * @param props.unit - Presentation unit.
 * @returns Visible number and accessible final value.
 */
export function TickingValue({ value, unit }: { value: number; unit: "guests" | "rupees" }) {
  const node = useRef<HTMLSpanElement>(null);
  const previous = useRef(value);
  const format = unit === "guests" ? String : rupees;
  useEffect(() => {
    const start = previous.current;
    if (
      start === value ||
      typeof window.matchMedia !== "function" ||
      !window.matchMedia("(prefers-reduced-motion: no-preference)").matches
    ) {
      previous.current = value;
      return undefined;
    }
    const since = performance.now();
    let frame = 0;
    const update = (now: number) => {
      const progress = Math.min(1, (now - since) / DURATION.base);
      previous.current = Math.round(start + (value - start) * progress);
      if (node.current) node.current.textContent = format(previous.current);
      if (progress < 1) frame = requestAnimationFrame(update);
    };
    frame = requestAnimationFrame(update);
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [format, value]);
  return (
    <strong className="font-mono">
      <span aria-hidden="true" ref={node}>
        {format(value)}
      </span>
      <span className="sr-only">{format(value)}</span>
    </strong>
  );
}
