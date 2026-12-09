/**
 * @file Gemini transport: one JSON-mode call with classified failures.
 * Owns: the only network call to Google, token counts and mapping SDK errors to `LlmFailure` kinds.
 * Does not: choose keys or models (ai/pool.ts), validate output (ai/run-prompt.ts) or log text.
 * Why: one narrow adapter keeps the SDK out of business code and lets tests swap in a fake transport.
 */
import { ApiError, GoogleGenAI, ThinkingLevel } from "@google/genai";

/** Why a call failed; decides whether to try another key, another model or the fallback. */
export type FailureKind = "quota" | "auth" | "timeout" | "upstream";

/** A classified model failure; never carries the provider's message (it may echo input). */
export class LlmFailure extends Error {
  /** @param kind - Failure class. */
  constructor(readonly kind: FailureKind) {
    super(`llm:${kind}`);
    this.name = "LlmFailure";
  }
}

/** One model call. */
export interface LlmRequest {
  system: string;
  user: string;
  jsonSchema: unknown;
  maxOutputTokens: number;
  model: string;
  apiKey: string;
  signal: AbortSignal;
}

/** Raw reply text and token usage. */
export interface LlmReply {
  text: string;
  inputTokens: number;
  outputTokens: number;
}

/** Anything that can answer an `LlmRequest` (Gemini in production, a fake in tests). */
export interface LlmTransport {
  generate: (request: LlmRequest) => Promise<LlmReply>;
}

/** Low temperature: the agents fill structured fields, creativity only adds errors. */
const TEMPERATURE = 0.2;

/** HTTP statuses that mean "this key is not allowed". */
const AUTH_STATUSES = new Set([401, 403]);
const QUOTA_STATUS = 429;

/**
 * Maps any thrown value to a failure kind.
 * @param error - Thrown value.
 * @returns Classified failure.
 */
function classify(error: unknown): LlmFailure {
  if (error instanceof ApiError) {
    if (error.status === QUOTA_STATUS) return new LlmFailure("quota");
    if (AUTH_STATUSES.has(error.status)) return new LlmFailure("auth");
  }
  if (error instanceof Error && (error.name === "AbortError" || error.name === "TimeoutError")) {
    return new LlmFailure("timeout");
  }
  return new LlmFailure("upstream");
}

/** Production transport using the official SDK in JSON mode with minimal thinking (cheapest, fastest). */
export const geminiTransport: LlmTransport = {
  async generate(request) {
    const client = new GoogleGenAI({ apiKey: request.apiKey });
    try {
      const reply = await client.models.generateContent({
        model: request.model,
        contents: request.user,
        config: {
          systemInstruction: request.system,
          responseMimeType: "application/json",
          responseJsonSchema: request.jsonSchema,
          maxOutputTokens: request.maxOutputTokens,
          temperature: TEMPERATURE,
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
          abortSignal: request.signal,
        },
      });
      return {
        text: reply.text ?? "",
        inputTokens: reply.usageMetadata?.promptTokenCount ?? 0,
        outputTokens: reply.usageMetadata?.candidatesTokenCount ?? 0,
      };
    } catch (error) {
      throw classify(error);
    }
  },
};
