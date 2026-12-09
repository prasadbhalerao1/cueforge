/**
 * @file Motion tokens: the only source of animation durations.
 * Owns: duration values and the 300 ms ceiling every transition must respect.
 * Does not: animate anything itself (CSS uses the matching custom properties in tokens.css).
 * Why: CLAUDE.md caps motion at 300 ms; a test checks every token against the ceiling.
 */

/** Longest any animation or transition may run. */
export const MAX_MOTION_MS = 300;

/** Named durations in milliseconds; keep in sync with --motion-* in tokens.css. */
export const DURATION = { fast: 120, base: 200, slow: 280 } as const;
