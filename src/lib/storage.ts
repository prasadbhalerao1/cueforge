/**
 * @file Browser persistence for the last event and plan: versioned, zod-validated on load, deletable.
 * Owns: the localStorage key and its schema.
 * Does not: send anything anywhere (data never leaves the browser except as the plan request itself).
 * Why: a refresh must not lose the organiser's plan, and corrupted or old data must never crash the app.
 */
import { z } from "../schemas/zod.ts";
import { EventInputSchema } from "../schemas/event.ts";
import { PlanEventSchema } from "../schemas/stream.ts";

const KEY = "cueforge.session";

const SessionSchema = z.strictObject({
  version: z.literal(1),
  input: EventInputSchema,
  result: PlanEventSchema,
  today: z.iso.date(),
});

/** What survives a refresh. */
export type Session = Omit<z.infer<typeof SessionSchema>, "version">;

/**
 * Loads the saved session, ignoring anything invalid.
 * @returns Session or undefined.
 */
export function loadSession(): Session | undefined {
  try {
    const parsed = SessionSchema.safeParse(JSON.parse(localStorage.getItem(KEY) ?? "null"));
    return parsed.success
      ? { input: parsed.data.input, result: parsed.data.result, today: parsed.data.today }
      : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Saves the session; storage failures (private mode, quota) are ignored on purpose.
 * @param session - Input, plan event and the date it was planned.
 */
export function saveSession(session: Session): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ version: 1, ...session }));
  } catch {
    // Persistence is a convenience; the plan on screen stays usable without it.
  }
}

/** Deletes everything Cueforge stored in this browser. */
export function clearSession(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing stored or storage blocked: either way nothing remains.
  }
}
