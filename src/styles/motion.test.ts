/**
 * @file Guards the motion ceiling.
 * Owns: the check that no duration token exceeds MAX_MOTION_MS.
 * Does not: test CSS.
 * Why: a token over 300 ms would break the motion rule silently.
 */
import { describe, expect, it } from "vitest";
import { DURATION, MAX_MOTION_MS } from "./motion.ts";

describe("motion tokens", () => {
  it("keeps every duration within the ceiling", () => {
    for (const ms of Object.values(DURATION)) expect(ms).toBeLessThanOrEqual(MAX_MOTION_MS);
  });
});
