/**
 * @file Tests for the server helpers: config parsing, logger, LRU cache.
 * Owns: level filtering, secret redaction, eviction and expiry, origin list building.
 * Does not: test middleware (app.test.ts does).
 * Why: these helpers sit under every request; their failure modes must be pinned down.
 */
import { describe, expect, it } from "vitest";
import { buildConfig } from "../config/env.ts";
import { createLogger } from "./logger.ts";
import { LruCache } from "./lru-cache.ts";

describe("buildConfig", () => {
  it("merges APP_URL into the allowed origins and reports AI as configured only with keys", () => {
    const config = buildConfig({
      APP_URL: "https://a.example",
      ALLOWED_ORIGINS: "https://b.example, https://a.example",
    });
    expect(config.allowedOrigins).toEqual(["https://b.example", "https://a.example"]);
    expect(config.features.ai).toBe(false);
    expect(buildConfig({ GEMINI_API_KEYS: "k1,k2" }).features.ai).toBe(true);
  });
});

describe("createLogger", () => {
  it("drops lines below the minimum level and redacts secret-looking fields", () => {
    const lines: string[] = [];
    const logger = createLogger("info", (line) => lines.push(line));
    logger.debug("hidden");
    logger.warn("shown", { apiKey: "secret", repos: 3 });
    expect(lines).toHaveLength(1);
    expect(JSON.parse(lines[0] ?? "{}")).toMatchObject({
      level: "warn",
      event: "shown",
      apiKey: "[redacted]",
      repos: 3,
    });
  });
});

describe("LruCache", () => {
  it("evicts the least recently used entry, expires by TTL and deletes", () => {
    let now = 0;
    const cache = new LruCache<number>(2, 1_000, () => now);
    cache.set("a", 1);
    cache.set("b", 2);
    expect(cache.get("a")).toBe(1);
    cache.set("c", 3);
    expect(cache.get("b")).toBeUndefined();
    now = 2_000;
    expect(cache.get("a")).toBeUndefined();
    cache.set("d", 4);
    cache.delete("d");
    expect(cache.get("d")).toBeUndefined();
  });
});
