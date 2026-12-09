/**
 * @file Langfuse tracing over its OpenTelemetry (OTLP/HTTP JSON) endpoint: one root span per plan and one
 * generation span per model call.
 * Owns: the only network call to Langfuse and the shape of what is recorded.
 * Does not: record prompts, replies or any user text (input is a hash only); never throws into planning.
 * Why: every agent call is measured (prompt version, model, latency, tokens, verdict) without an SDK in the cold start.
 */
import { randomBytes } from "node:crypto";
import type { CallRecord } from "../ai/run-prompt.js";
import type { Logger } from "../lib/logger.js";
import type { PlanTrace } from "../services/plan.js";

/** Tracing settings. */
export interface TracerOptions {
  host: string;
  publicKey: string;
  secretKey: string;
  logger: Logger;
}

/** Tracing must never hold up the user; Langfuse gets at most 2 s. */
const TRACE_TIMEOUT_MS = 2000;
const NANOS_PER_MS = 1_000_000n;

interface Attribute {
  key: string;
  value: { stringValue: string } | { intValue: number };
}

const text = (key: string, value: string): Attribute => ({ key, value: { stringValue: value } });
const int = (key: string, value: number): Attribute => ({ key, value: { intValue: value } });
const nanos = (ms: number): string => (BigInt(Math.round(ms)) * NANOS_PER_MS).toString();
const hexId = (bytes: number): string => randomBytes(bytes).toString("hex");

/**
 * One generation span for a model call.
 * @param call - Call record.
 * @param ids - Trace id and parent span id.
 * @param ids.traceId - OTLP trace id.
 * @param ids.parentSpanId - Root span id.
 * @returns OTLP span.
 */
function callSpan(call: CallRecord, ids: { traceId: string; parentSpanId: string }) {
  return {
    ...ids,
    spanId: hexId(8),
    name: call.prompt,
    startTimeUnixNano: nanos(call.startedAt),
    endTimeUnixNano: nanos(call.startedAt + call.ms),
    attributes: [
      text("langfuse.observation.type", "generation"),
      text("gen_ai.request.model", call.model),
      int("gen_ai.usage.input_tokens", call.inputTokens),
      int("gen_ai.usage.output_tokens", call.outputTokens),
      text("langfuse.observation.metadata.verdict", call.outcome),
      text("langfuse.observation.level", call.outcome === "ok" ? "DEFAULT" : "WARNING"),
    ],
  };
}

/**
 * OTLP payload for one plan.
 * @param trace - Plan summary (hashes and numbers only).
 * @returns OTLP/HTTP JSON body.
 */
function buildPayload(trace: PlanTrace) {
  const traceId = hexId(16);
  const parentSpanId = hexId(8);
  const root = {
    traceId,
    spanId: parentSpanId,
    name: "plan",
    startTimeUnixNano: nanos(trace.startedAt),
    endTimeUnixNano: nanos(trace.startedAt + trace.ms),
    attributes: [
      text("langfuse.trace.name", "plan"),
      text("langfuse.trace.metadata.inputHash", trace.inputHash),
      text("langfuse.trace.metadata.source", trace.source),
      int("langfuse.trace.metadata.revisions", trace.revisions),
    ],
  };
  const spans = [root, ...trace.calls.map((call) => callSpan(call, { traceId, parentSpanId }))];
  const resource = { attributes: [text("service.name", "cueforge")] };
  return {
    resourceSpans: [{ resource, scopeSpans: [{ scope: { name: "cueforge.agents" }, spans }] }],
  };
}

/**
 * Creates a tracer; with no keys it does nothing.
 * @param options - Host, keys and logger (keys empty = disabled).
 * @returns Function that sends one plan's trace.
 */
export function createTracer(options: TracerOptions): (trace: PlanTrace) => Promise<void> {
  if (!options.publicKey || !options.secretKey) return () => Promise.resolve();
  const auth = `Basic ${Buffer.from(`${options.publicKey}:${options.secretKey}`).toString("base64")}`;
  return async (trace) => {
    try {
      const response = await fetch(`${options.host}/api/public/otel/v1/traces`, {
        method: "POST",
        headers: { authorization: auth, "content-type": "application/json" },
        body: JSON.stringify(buildPayload(trace)),
        signal: AbortSignal.timeout(TRACE_TIMEOUT_MS),
      });
      if (!response.ok) options.logger.warn("trace.rejected", { status: response.status });
    } catch {
      options.logger.warn("trace.failed");
    }
  };
}
