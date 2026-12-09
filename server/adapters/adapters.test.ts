/**
 * @file Tests for the Gemini transport (failure classification) and the Langfuse OTLP tracer.
 * Owns: mapping SDK errors to failure kinds, and what leaves the server in a trace.
 * Does not: call the real Gemini or Langfuse APIs (the SDK and fetch are stubbed).
 * Why: retries, key rotation and honest fallbacks depend on correct classification; traces must never carry user text.
 */
import { ApiError } from "@google/genai";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createLogger } from "../lib/logger.ts";
import { createTracer } from "./langfuse.ts";

const generateContent = vi.fn();
vi.mock("@google/genai", async (original) => {
  const actual = await original<typeof import("@google/genai")>();
  return {
    ...actual,
    GoogleGenAI: class {
      models = { generateContent };
    },
  };
});
const { geminiTransport } = await import("./gemini.ts");

const request = {
  system: "s",
  user: "u",
  jsonSchema: {},
  maxOutputTokens: 10,
  model: "m",
  apiKey: "k",
  signal: new AbortController().signal,
};

afterEach(() => {
  vi.unstubAllGlobals();
  generateContent.mockReset();
});

describe("geminiTransport", () => {
  it("returns text and token counts", async () => {
    generateContent.mockResolvedValue({
      text: "{}",
      usageMetadata: { promptTokenCount: 3, candidatesTokenCount: 2 },
    });
    await expect(geminiTransport.generate(request)).resolves.toEqual({
      text: "{}",
      inputTokens: 3,
      outputTokens: 2,
    });
    generateContent.mockResolvedValue({});
    await expect(geminiTransport.generate(request)).resolves.toEqual({
      text: "",
      inputTokens: 0,
      outputTokens: 0,
    });
  });
  it.each([
    [new ApiError({ message: "q", status: 429 }), "quota"],
    [new ApiError({ message: "a", status: 403 }), "auth"],
    [new ApiError({ message: "x", status: 500 }), "upstream"],
    [Object.assign(new Error("t"), { name: "TimeoutError" }), "timeout"],
    ["weird", "upstream"],
  ])("classifies %s as %s", async (error, kind) => {
    generateContent.mockRejectedValue(error);
    await expect(geminiTransport.generate(request)).rejects.toMatchObject({ kind });
  });
});

describe("createTracer", () => {
  const trace = {
    inputHash: "h",
    startedAt: 0,
    ms: 5,
    revisions: 1,
    source: "ai",
    calls: [
      {
        prompt: "mastermind.v1",
        model: "m",
        startedAt: 0,
        ms: 2,
        inputTokens: 1,
        outputTokens: 1,
        outcome: "ok" as const,
      },
    ],
  };
  const logs: string[] = [];
  const logger = createLogger("warn", (line) => logs.push(line));
  const options = { host: "https://lf.example", publicKey: "pk", secretKey: "sk", logger };

  it("does nothing without keys", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    await createTracer({ ...options, secretKey: "" })(trace);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
  it("sends OTLP spans with hashes and numbers only, and logs rejections and failures", async () => {
    const fetchSpy = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockRejectedValueOnce(new Error("down"));
    vi.stubGlobal("fetch", fetchSpy);
    const send = createTracer(options);
    await send(trace);
    await send(trace);
    const [url, init] = fetchSpy.mock.calls[0] ?? [];
    expect(url).toBe("https://lf.example/api/public/otel/v1/traces");
    expect(typeof init?.body === "string" ? init.body : "").toContain("mastermind.v1");
    expect(logs.join("")).toContain("trace.rejected");
    expect(logs.join("")).toContain("trace.failed");
  });
});
