/**
 * @file Runs one versioned prompt: call → parse JSON → zod-validate → ground → result or a reason to fall back.
 * Owns: the prompt module contract and the single path every LLM call takes, plus its trace record.
 * Does not: know any agent's wording (agents/prompts/*) or decide fallbacks (the agent nodes do).
 * Why: LLM output is untrusted; one runner guarantees every call is validated, grounded and measured the same way.
 */
import { z } from "zod";
import { LlmFailure } from "../adapters/gemini.js";
import type { AiPool } from "./pool.js";

/** A versioned prompt with its schema and grounding rule. */
export interface PromptModule<Input, Output> {
  id: string;
  version: number;
  maxOutputTokens: number;
  system: string;
  /** Builds the user message; user-typed text must sit inside `<untrusted_input>`. */
  buildUser: (input: Input) => string;
  schema: z.ZodType<Output>;
  /** Drops anything not supported by the input; null means "unusable, use the fallback". */
  ground: (output: Output, input: Input) => Output | null;
}

/** What one call cost and how it ended; holds no prompt or reply text. */
export interface CallRecord {
  prompt: string;
  model: string;
  /** Start time (ms since epoch). */
  startedAt: number;
  ms: number;
  inputTokens: number;
  outputTokens: number;
  outcome: "ok" | "invalid" | "ungrounded" | LlmFailure["kind"] | "skipped";
}

/** Result of a prompt run. */
export type PromptResult<Output> =
  { ok: true; value: Output; record: CallRecord } | { ok: false; record: CallRecord };

/** Shared runtime for prompt runs. */
export interface RunContext {
  pool: AiPool;
  now: () => number;
  record: (call: CallRecord) => void;
}

/** Schema failures get one retry on the next model in the chain; anything else falls back at once. */
const SCHEMA_RETRIES = 1;

/**
 * Parses JSON without throwing.
 * @param text - Raw model text.
 * @returns Parsed value or undefined.
 */
function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/** One attempt: which prompt, its input and the attempt number (= model chain position). */
interface Attempt<I, O> {
  module: PromptModule<I, O>;
  input: I;
  attempt: number;
}

/**
 * Calls the model once and classifies the reply.
 * @param context - Pool, clock and trace sink.
 * @param job - Prompt, input and attempt number.
 * @returns Result plus whether retrying is pointless (`final`).
 */
async function attemptOnce<I, O>(
  context: RunContext,
  job: Attempt<I, O>,
): Promise<PromptResult<O> & { final: boolean }> {
  const { module, input } = job;
  const prompt = `${module.id}.v${module.version}`;
  const started = context.now();
  const base = { prompt, model: "-", startedAt: started, inputTokens: 0, outputTokens: 0 };
  try {
    const request = {
      system: module.system,
      user: module.buildUser(input),
      jsonSchema: z.toJSONSchema(module.schema),
      maxOutputTokens: module.maxOutputTokens,
    };
    const reply = await context.pool.call(request, job.attempt);
    const parsed = module.schema.safeParse(parseJson(reply.text));
    const grounded = parsed.success ? module.ground(parsed.data, input) : null;
    const outcome = !parsed.success ? "invalid" : grounded ? "ok" : "ungrounded";
    const record: CallRecord = {
      prompt,
      model: reply.model,
      startedAt: started,
      ms: context.now() - started,
      inputTokens: reply.inputTokens,
      outputTokens: reply.outputTokens,
      outcome,
    };
    context.record(record);
    // Only an invalid shape is worth retrying on the next model; an ungrounded reply would repeat.
    return grounded
      ? { ok: true, value: grounded, record, final: true }
      : { ok: false, record, final: parsed.success };
  } catch (error) {
    const kind = error instanceof LlmFailure ? error.kind : "upstream";
    const record: CallRecord = { ...base, ms: context.now() - started, outcome: kind };
    context.record(record);
    // A timeout is usually a one-off slow reply, so it earns the same single retry as an invalid shape.
    return { ok: false, record, final: kind !== "timeout" };
  }
}

/**
 * Runs a prompt module through the pool.
 * @param context - Pool, clock and trace sink.
 * @param module - Prompt module.
 * @param input - Prompt input.
 * @returns Validated, grounded output or a failure record.
 */
export async function runPrompt<I, O>(
  context: RunContext,
  module: PromptModule<I, O>,
  input: I,
): Promise<PromptResult<O>> {
  const prompt = `${module.id}.v${module.version}`;
  let record: CallRecord = {
    prompt,
    model: "-",
    startedAt: 0,
    ms: 0,
    inputTokens: 0,
    outputTokens: 0,
    outcome: "skipped",
  };
  for (let attempt = 0; attempt <= SCHEMA_RETRIES && context.pool.available(); attempt += 1) {
    const outcome = await attemptOnce(context, { module, input, attempt });
    record = outcome.record;
    if (outcome.ok || outcome.final) return outcome.ok ? outcome : { ok: false, record };
  }
  return { ok: false, record };
}
