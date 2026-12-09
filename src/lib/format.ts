/**
 * @file Display formatting for rupees and clock times.
 * Owns: how numbers look on screen (Indian digit grouping).
 * Does not: compute any amount (src/domain does).
 * Why: one formatter keeps every figure consistent across tabs, exports and messages.
 */
import { formatRupees } from "../domain/budget.ts";
import { formatMinutes } from "../domain/time.ts";

/**
 * Formats whole rupees with Indian grouping.
 * @param amount - Rupees.
 * @returns e.g. "₹1,50,000".
 */
export function rupees(amount: number): string {
  return formatRupees(amount);
}

/**
 * Formats a block's time range.
 * @param range - Minutes after midnight.
 * @param range.startMin - Start.
 * @param range.endMin - End.
 * @returns e.g. "10:00–11:30".
 */
export function timeRange(range: { startMin: number; endMin: number }): string {
  return `${formatMinutes(range.startMin)}–${formatMinutes(range.endMin)}`;
}
