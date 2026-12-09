/**
 * @file One entry in an agent lane: a step, a "sent back" stamp or a code fix.
 * Owns: the visual language of the revision trail (working, done, sent back, fixed, template).
 * Does not: decide what happened (the stream does).
 * States: working, done (AI or template), sent back, fixed. A11y: icon is decorative, the word carries the status.
 */
import { CircleCheck, LoaderCircle, Undo2, Wrench } from "lucide-react";
import type { StreamEvent } from "../../schemas/stream.ts";

/** Props for {@link LaneEntry}. */
export interface LaneEntryProps {
  event: StreamEvent;
}

/**
 * A lane entry.
 * @param props - The event to show.
 * @returns List item.
 */
export function LaneEntry({ event }: LaneEntryProps) {
  if (event.type === "sent-back") {
    return (
      <li className="rise border-l-4 border-danger pl-2 text-sm">
        <span className="flex items-center gap-1 font-semibold text-danger">
          <Undo2 aria-hidden="true" className="size-4" /> Sent back to Workhorse (round{" "}
          {event.round})
        </span>
        <span>{event.message}</span>
      </li>
    );
  }
  if (event.type === "fixed") {
    return (
      <li className="rise border-l-4 border-ok pl-2 text-sm">
        <span className="flex items-center gap-1 font-semibold text-ok">
          <Wrench aria-hidden="true" className="size-4" /> Fixed by code
        </span>
        <span>{event.message}</span>
      </li>
    );
  }
  if (event.type !== "step") return null;
  const Icon = event.status === "working" ? LoaderCircle : CircleCheck;
  return (
    <li className="rise flex gap-2 text-sm">
      <Icon
        aria-hidden="true"
        className={`mt-0.5 size-4 shrink-0 ${event.status === "working" ? "text-accent" : "text-ok"}`}
      />
      <span>
        <span className="sr-only">{event.status === "working" ? "Working: " : "Done: "}</span>
        {event.text}
        {event.mode === "template" && event.status === "done" && (
          <span className="ml-1 rounded bg-bg px-1 text-xs text-ink-muted">template</span>
        )}
      </span>
    </li>
  );
}
