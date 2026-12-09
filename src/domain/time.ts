/**
 * @file Calendar and clock arithmetic on plain strings ("YYYY-MM-DD", "HH:MM").
 * Owns: minute/time conversion and whole-day date maths in UTC so time zones never shift a date.
 * Does not: read the current time (callers pass `today`).
 * Why: due dates, lead times and schedule checks all depend on exact, testable date maths.
 */

const MS_PER_DAY = 86_400_000;
const MINUTES_PER_HOUR = 60;

/**
 * Converts "HH:MM" to minutes after midnight.
 * @param time - 24-hour time such as "09:30".
 * @returns Minutes after midnight.
 * @example toMinutes("09:30") // 570
 */
export function toMinutes(time: string): number {
  const [hours = 0, minutes = 0] = time.split(":").map(Number);
  return hours * MINUTES_PER_HOUR + minutes;
}

/**
 * Formats minutes after midnight as "HH:MM".
 * @param minutes - Minutes after midnight (0–1440).
 * @returns 24-hour time.
 * @example formatMinutes(570) // "09:30"
 */
export function formatMinutes(minutes: number): string {
  const hours = Math.floor(minutes / MINUTES_PER_HOUR);
  const rest = minutes % MINUTES_PER_HOUR;
  return `${String(hours).padStart(2, "0")}:${String(rest).padStart(2, "0")}`;
}

/**
 * Parses an ISO date as UTC midnight.
 * @param iso - "YYYY-MM-DD".
 * @returns Milliseconds since epoch.
 */
function utc(iso: string): number {
  return Date.parse(`${iso}T00:00:00Z`);
}

/**
 * Adds whole days to an ISO date.
 * @param iso - "YYYY-MM-DD".
 * @param days - Days to add (negative to go back).
 * @returns New ISO date.
 * @example addDays("2027-03-01", -1) // "2027-02-28"
 */
export function addDays(iso: string, days: number): string {
  return new Date(utc(iso) + days * MS_PER_DAY).toISOString().slice(0, 10);
}

/**
 * Whole days from one date to another.
 * @param from - Start date.
 * @param to - End date.
 * @returns Days (negative when `to` is earlier).
 * @example daysBetween("2027-01-01", "2027-01-22") // 21
 */
export function daysBetween(from: string, to: string): number {
  return Math.round((utc(to) - utc(from)) / MS_PER_DAY);
}

/**
 * Calendar month of an ISO date.
 * @param iso - "YYYY-MM-DD".
 * @returns Month 1–12.
 */
export function monthOf(iso: string): number {
  return Number(iso.slice(5, 7));
}

/**
 * Whether a date falls on Saturday or Sunday.
 * @param iso - "YYYY-MM-DD".
 * @returns True on weekends.
 * @example isWeekend("2027-01-02") // true (Saturday)
 */
export function isWeekend(iso: string): boolean {
  const day = new Date(utc(iso)).getUTCDay();
  return day === 0 || day === 6;
}
