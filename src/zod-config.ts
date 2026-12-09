/**
 * @file Global zod configuration, imported first by main.tsx so it runs before any schema is parsed.
 * Owns: switching zod to jitless mode in the browser.
 * Does not: define schemas.
 * Why: zod v4 probes `new Function("")` to enable its JIT; the CSP forbids eval, so the probe logs a CSP violation
 * (a Lighthouse Best Practices deduction). ES modules evaluate in import order, so this must be the first import.
 */
import { z } from "zod";

z.config({ jitless: true });
