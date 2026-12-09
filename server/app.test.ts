/**
 * @file API contract tests: health, origin and JSON guards, body limit, rate limit, error shape.
 * Owns: the HTTP behaviour every route inherits from the middleware stack.
 * Does not: hit the network.
 * Why: these guards are the API's security model; each one must fail closed with a readable error.
 */
import { describe, expect, it } from "vitest";
import { ErrorBodySchema } from "../src/schemas/common.ts";
import { HealthResponseSchema } from "../src/schemas/health.ts";
import { createApp } from "./app.ts";
import { buildConfig } from "./config/env.ts";
import { createLogger } from "./lib/logger.ts";

const ORIGIN = "https://app.example";

/**
 * Builds an app with test config.
 * @param perMinute - Rate limit, so a test can hit it quickly.
 * @returns The app under test.
 */
function setup(perMinute = "30") {
  const config = buildConfig({
    APP_URL: ORIGIN,
    RATE_LIMIT_PER_MIN: perMinute,
    GEMINI_API_KEYS: "k1",
  });
  return createApp({ config, logger: createLogger("error", () => undefined), now: () => 0 });
}

const post = (body: string, headers: Record<string, string>) =>
  setup().request("/api/anything", {
    method: "POST",
    body,
    headers: { origin: ORIGIN, ...headers },
  });

describe("API contracts", () => {
  it("reports health with configured features", async () => {
    const res = await setup().request("/api/health");
    expect(res.status).toBe(200);
    expect(HealthResponseSchema.parse(await res.json())).toMatchObject({ status: "ok", ai: true });
  });

  it.each([
    [
      "a foreign origin",
      "{}",
      { origin: "https://evil.example", "content-type": "application/json" },
      403,
    ],
    ["a non-JSON body", "x=1", { "content-type": "application/x-www-form-urlencoded" }, 415],
    [
      "an oversized body",
      JSON.stringify({ x: "a".repeat(20_000) }),
      { "content-type": "application/json" },
      413,
    ],
  ])("rejects %s", async (_name, body, headers, status) => {
    const res = await post(body, headers);
    expect(res.status).toBe(status);
    expect(ErrorBodySchema.safeParse(await res.json()).success).toBe(true);
  });

  it("returns a JSON 404 for unknown routes", async () => {
    const res = await setup().request("/api/missing");
    expect(res.status).toBe(404);
    expect(ErrorBodySchema.safeParse(await res.json()).success).toBe(true);
  });

  it("rate-limits bursts with 429", async () => {
    const app = setup("2");
    const statuses = [];
    for (let i = 0; i < 3; i += 1) statuses.push((await app.request("/api/health")).status);
    expect(statuses).toEqual([200, 200, 429]);
  });
});
