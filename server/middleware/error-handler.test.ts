/**
 * @file Tests for error mapping: schema and JSON errors become 400, anything unexpected becomes a safe 500.
 * Owns: the guarantee that no stack trace or internal message reaches the client.
 * Does not: test which routes throw (app.test.ts does).
 * Why: every failure path must return the same readable error shape.
 */
import { Hono } from "hono";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { createLogger } from "../lib/logger.ts";
import type { AppEnv } from "../http/types.ts";
import { errorHandler } from "./error-handler.ts";

/**
 * App whose only route throws the given error.
 * @param error - Value thrown by the route.
 * @returns Hono app.
 */
function throwing(error: Error) {
  const app = new Hono<AppEnv>();
  app.get("/boom", () => {
    throw error;
  });
  app.onError(errorHandler(createLogger("error", () => undefined)));
  return app;
}

describe("errorHandler", () => {
  it("maps schema and JSON errors to 400", async () => {
    const zodError = z.string().safeParse(1).error ?? new Error("unreachable");
    expect((await throwing(zodError).request("/boom")).status).toBe(400);
    expect((await throwing(new SyntaxError("bad json")).request("/boom")).status).toBe(400);
  });

  it("hides unexpected errors behind a generic 500", async () => {
    const res = await throwing(new Error("database password is hunter2")).request("/boom");
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain("hunter2");
  });
});
