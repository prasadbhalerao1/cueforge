/**
 * @file Shared Zod entry that enables jitless mode in browsers before any schema is constructed.
 * Owns: re-exporting `z` with CSP-safe browser defaults.
 * Does not: define domain schemas (other files in `src/schemas/` do).
 * Why: zod v4 evaluates `jitless` when `z.strictObject(...)` is constructed; configuring it here guarantees
 * no schema triggers a `new Function("")` CSP violation under strict `script-src 'self'`.
 */
import { z } from "zod";

if (typeof window !== "undefined") z.config({ jitless: true });

export { z };
