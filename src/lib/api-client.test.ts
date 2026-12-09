/**
 * @file Tests for the API client: every reply is validated and every failure becomes a readable ApiError.
 * Owns: network failure, malformed reply and server error mapping.
 * Does not: test the server.
 * Why: the network is untrusted; the UI must never crash on a bad reply.
 */
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { api } from "./api-client.ts";
import { fest } from "../test/fixtures.ts";

const server = setupServer();
beforeAll(() => {
  server.listen({ onUnhandledFrame: "error" });
});
afterEach(() => {
  server.resetHandlers();
});
afterAll(() => {
  server.close();
});

describe("api client", () => {
  it.each([
    ["a network failure", () => HttpResponse.error(), "NETWORK"],
    ["a reply in the wrong shape", () => HttpResponse.json({ status: "maybe" }), "BAD_RESPONSE"],
    [
      "a server error body",
      () =>
        HttpResponse.json(
          { error: { code: "RATE_LIMITED", message: "Slow down", requestId: "r" } },
          { status: 429 },
        ),
      "RATE_LIMITED",
    ],
    ["an unreadable error", () => new HttpResponse("oops", { status: 500 }), "BAD_RESPONSE"],
  ])("turns %s into a coded error", async (_name, reply, code) => {
    server.use(http.get("*/api/health", reply));
    await expect(api.health()).rejects.toMatchObject({ code });
  });

  it("turns a malformed NDJSON stream line into BAD_RESPONSE", async () => {
    server.use(
      http.post(
        "*/api/plan",
        () =>
          new HttpResponse("{broken-json\n", {
            headers: { "content-type": "application/x-ndjson" },
          }),
      ),
    );
    await expect(
      api.streamPlan(fest(), {
        signal: new AbortController().signal,
        onEvent: () => undefined,
      }),
    ).rejects.toMatchObject({ code: "BAD_RESPONSE" });
  });
});
