/**
 * @file Export and delete controls: checklist to calendar (.ics), budget to CSV, print, delete saved data.
 * Owns: wiring buttons to domain exports and the download helper.
 * Does not: build file contents (src/domain/exports.ts) or store data (src/lib/storage.ts).
 * States: idle. A11y: real buttons with visible text, 44 px targets.
 */
import { CalendarPlus, FileSpreadsheet, Printer, ShoppingCart, Trash2 } from "lucide-react";
import { budgetCsv, checklistIcs, shoppingCsv } from "../../domain/exports.ts";
import { download } from "../../lib/download.ts";
import type { Plan } from "../../schemas/plan.ts";

/** Props for {@link ExportBar}. */
export interface ExportBarProps {
  plan: Plan;
  onDelete: () => void;
}

const BUTTON =
  "flex min-h-11 items-center gap-2 rounded-lg border border-border px-3 text-sm hover:border-accent";

/**
 * Current UTC time as an iCalendar DTSTAMP.
 * @returns "YYYYMMDDTHHMMSSZ".
 */
function stampNow(): string {
  return new Date()
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
}

/**
 * Export bar.
 * @param props - Plan and delete handler.
 * @returns Buttons.
 */
export function ExportBar({ plan, onDelete }: ExportBarProps) {
  return (
    <div className="flex flex-wrap gap-2 print:hidden">
      <button
        type="button"
        className={BUTTON}
        onClick={() => {
          download({
            name: "cueforge-checklist.ics",
            type: "text/calendar",
            text: checklistIcs(plan.checklist, stampNow()),
          });
        }}
      >
        <CalendarPlus aria-hidden="true" className="size-4" /> Add deadlines to calendar
      </button>
      <button
        type="button"
        className={BUTTON}
        onClick={() => {
          download({ name: "cueforge-budget.csv", type: "text/csv", text: budgetCsv(plan.budget) });
        }}
      >
        <FileSpreadsheet aria-hidden="true" className="size-4" /> Budget as CSV
      </button>
      {plan.shopping.length > 0 && (
        <button
          type="button"
          className={BUTTON}
          onClick={() => {
            download({
              name: "cueforge-shopping.csv",
              type: "text/csv",
              text: shoppingCsv(plan.shopping),
            });
          }}
        >
          <ShoppingCart aria-hidden="true" className="size-4" /> Shopping list as CSV
        </button>
      )}
      <button
        type="button"
        className={BUTTON}
        onClick={() => {
          window.print();
        }}
      >
        <Printer aria-hidden="true" className="size-4" /> Print
      </button>
      <button type="button" className={`${BUTTON} text-danger`} onClick={onDelete}>
        <Trash2 aria-hidden="true" className="size-4" /> Delete saved plan
      </button>
    </div>
  );
}
