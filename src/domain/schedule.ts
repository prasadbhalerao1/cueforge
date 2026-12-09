/**
 * @file Event-day timeline checks and repair: overlaps, blocks outside the event window, repacking.
 * Owns: every start/end time the product shows.
 * Does not: invent segment titles (templates.ts or Workhorse do).
 * Why: clashing timings are a named failure in the brief, so code finds and fixes them, never the LLM.
 */
import type { ScheduleItem } from "../schemas/plan.js";

/** Times are rounded to 5 minutes so the printed run-sheet stays readable. */
const SLOT_MINUTES = 5;

/** The event's opening and closing minute. */
export interface TimeWindow {
  start: number;
  end: number;
}

/** Two blocks that overlap in time. */
export interface Overlap {
  first: ScheduleItem;
  second: ScheduleItem;
  minutes: number;
}

/**
 * Sorts blocks by start time without mutating the input.
 * @param items - Schedule blocks.
 * @returns New sorted array.
 */
function byStart(items: readonly ScheduleItem[]): ScheduleItem[] {
  return [...items].sort((a, b) => a.startMin - b.startMin || a.endMin - b.endMin);
}

/**
 * Finds consecutive blocks that overlap.
 * @param items - Schedule blocks.
 * @returns Overlapping pairs with the overlap in minutes.
 * @example findOverlaps([{ startMin: 600, endMin: 660 }, { startMin: 650, endMin: 700 }]) // one 10-minute overlap
 */
export function findOverlaps(items: readonly ScheduleItem[]): Overlap[] {
  const overlaps: Overlap[] = [];
  let previous: ScheduleItem | undefined;
  for (const item of byStart(items)) {
    if (previous && item.startMin < previous.endMin) {
      overlaps.push({
        first: previous,
        second: item,
        minutes: Math.min(previous.endMin, item.endMin) - item.startMin,
      });
    }
    previous = item;
  }
  return overlaps;
}

/**
 * Blocks that start before the event opens, end after it closes, or end before they start.
 * @param items - Schedule blocks.
 * @param window - Event window.
 * @returns Offending blocks.
 */
export function outsideWindow(items: readonly ScheduleItem[], window: TimeWindow): ScheduleItem[] {
  return items.filter(
    (item) =>
      item.startMin < window.start || item.endMin > window.end || item.endMin <= item.startMin,
  );
}

/**
 * Lays blocks end to end from the window start, keeping their order and relative lengths;
 * shrinks them proportionally when they do not fit.
 * @param items - Draft blocks.
 * @param window - Event window.
 * @returns Non-overlapping blocks inside the window.
 * @example repack(clashingDraft, { start: 600, end: 960 }) // back-to-back blocks from 10:00
 */
export function repack(items: readonly ScheduleItem[], window: TimeWindow): ScheduleItem[] {
  const sorted = byStart(items);
  const lengthOf = (item: ScheduleItem): number =>
    Math.max(SLOT_MINUTES, item.endMin - item.startMin);
  const needed = sorted.reduce((acc, item) => acc + lengthOf(item), 0);
  const scale = Math.min(1, (window.end - window.start) / needed);
  let cursor = window.start;
  return sorted.map((item) => {
    const length = Math.max(
      SLOT_MINUTES,
      Math.floor((lengthOf(item) * scale) / SLOT_MINUTES) * SLOT_MINUTES,
    );
    const startMin = cursor;
    cursor = Math.min(window.end, cursor + length);
    return { ...item, startMin, endMin: cursor };
  });
}

/**
 * Builds back-to-back blocks from titles and weights that exactly fill the window.
 * @param segments - Titles with relative lengths.
 * @param window - Event window.
 * @returns Schedule blocks with ids `slot-1`, `slot-2`...
 */
export function layout(
  segments: readonly { title: string; weight: number }[],
  window: TimeWindow,
): ScheduleItem[] {
  const total = segments.reduce((acc, segment) => acc + segment.weight, 0);
  let cursor = window.start;
  return segments.map((segment, index) => {
    const isLast = index === segments.length - 1;
    const raw = ((window.end - window.start) * segment.weight) / total;
    const endMin = isLast ? window.end : cursor + Math.round(raw / SLOT_MINUTES) * SLOT_MINUTES;
    const item = { id: `slot-${index + 1}`, title: segment.title, startMin: cursor, endMin };
    cursor = endMin;
    return item;
  });
}
