/**
 * @file Export formats: budget and shopping list as CSV, checklist deadlines as an iCalendar (.ics) file.
 * Owns: the exact text of each export.
 * Does not: trigger downloads (src/lib/download.ts does) or read the clock (callers pass `stamp`).
 * Why: "ready to use" means the plan leaves the app: deadlines in the team's calendar, the budget in a sheet.
 */
import type { BudgetLine, ShoppingItem, Task } from "../schemas/plan.js";

/** iCalendar requires CRLF line endings (RFC 5545). */
const CRLF = "\r\n";

/**
 * Quotes a CSV cell when needed and neutralises spreadsheet formulas.
 * @param value - Cell text.
 * @returns Safe CSV cell.
 */
function csvCell(value: string): string {
  // A leading =, +, - or @ would run as a formula in Excel/Sheets (CSV injection).
  const safe = /^[=+\-@]/.test(value) ? `'${value}` : value;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/**
 * Budget as CSV with a total row.
 * @param lines - Budget lines.
 * @returns CSV text.
 * @example budgetCsv([{ label: "Food", category: "food", amount: 100 }]) // "Category,Item,Amount (INR)\nfood,Food,100\n,Total,100\n"
 */
export function budgetCsv(lines: readonly BudgetLine[]): string {
  const rows = lines.map((line) =>
    [line.category, csvCell(line.label), String(line.amount)].join(","),
  );
  const total = lines.reduce((acc, line) => acc + line.amount, 0);
  return ["Category,Item,Amount (INR)", ...rows, `,Total,${total}`].join("\n") + "\n";
}

/**
 * Shopping list as CSV with a total row, ready to hand to whoever buys.
 * @param items - Shopping items.
 * @returns CSV text.
 * @example shoppingCsv([water]) // "Category,Item,Qty,Unit,Unit price (INR),Amount (INR)\nfood,Water,600,bottle,4,2500\n..."
 */
export function shoppingCsv(items: readonly ShoppingItem[]): string {
  const rows = items.map((entry) =>
    [
      entry.category,
      csvCell(entry.item),
      String(entry.qty),
      csvCell(entry.unit),
      String(entry.unitPrice),
      String(entry.amount),
    ].join(","),
  );
  const total = items.reduce((acc, entry) => acc + entry.amount, 0);
  const header = "Category,Item,Qty,Unit,Unit price (INR),Amount (INR)";
  return [header, ...rows, `,Total,,,,${total}`].join("\n") + "\n";
}

/**
 * Escapes iCalendar text values.
 * @param value - Raw text.
 * @returns Escaped text.
 */
function icsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/[;,]/g, (match) => `\\${match}`)
    .replace(/\n/g, "\\n");
}

/**
 * Checklist deadlines as all-day calendar events.
 * @param tasks - Dated tasks.
 * @param stamp - Creation time as "YYYYMMDDTHHMMSSZ" (DTSTAMP).
 * @returns .ics text.
 * @example checklistIcs(tasks, "20270101T000000Z").startsWith("BEGIN:VCALENDAR") // true
 */
export function checklistIcs(tasks: readonly Task[], stamp: string): string {
  const events = tasks.flatMap((task) => [
    "BEGIN:VEVENT",
    `UID:${task.id}@cueforge`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${task.dueDate.replace(/-/g, "")}`,
    `SUMMARY:${icsText(task.title)}`,
    `DESCRIPTION:${icsText(`Owner: ${task.owner}`)}`,
    "END:VEVENT",
  ]);
  return (
    [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Cueforge//Event plan//EN",
      ...events,
      "END:VCALENDAR",
    ].join(CRLF) + CRLF
  );
}
