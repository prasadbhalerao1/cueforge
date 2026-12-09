/**
 * @file Key and model pool: rotates API keys, falls back down the model chain, enforces deadline and daily budget.
 * Owns: choosing (model, key) per attempt, cooldowns after 429/auth errors, the per-instance daily call count.
 * Does not: build prompts or validate replies (run-prompt.ts) or talk HTTP (adapters/gemini.ts).
 * Why: free-tier quotas are per key; rotating keys keeps AI available, and hard limits keep cost and latency bounded.
 */
import {
  LlmFailure,
  type LlmReply,
  type LlmRequest,
  type LlmTransport,
} from "../adapters/gemini.js";
import { AI_ATTEMPT_TIMEOUT_MS, AI_COOLDOWN_MS } from "../config/limits.js";

/** A reply plus which model answered. */
export interface PooledReply extends LlmReply {
  model: string;
}

/** Pool settings. */
export interface PoolOptions {
  keys: readonly string[];
  models: readonly string[];
  dailyLimit: number;
  now: () => number;
}

const DAY_MS = 86_400_000;

/** Rotates keys and models; one instance per server process. */
export class AiPool {
  private readonly coolUntil = new Map<number, number>();
  private day = -1;
  private used = 0;

  /**
   * @param transport - Performs single calls.
   * @param options - Keys, models, daily limit and clock.
   */
  constructor(
    private readonly transport: LlmTransport,
    private readonly options: PoolOptions,
  ) {}

  /**
   * Whether a call may be attempted (keys exist and today's budget is not spent).
   * @returns True when AI can be used.
   */
  available(): boolean {
    this.rollDay();
    return this.options.keys.length > 0 && this.used < this.options.dailyLimit;
  }

  /**
   * Calls a model, trying each available key; moves to the next model only when asked (`modelIndex`).
   * @param request - Prompt request without key, model and signal.
   * @param modelIndex - Position in the model chain (0 = fastest).
   * @returns Reply and model.
   * @throws {LlmFailure} When every key fails or the budget is spent.
   */
  async call(
    request: Omit<LlmRequest, "apiKey" | "model" | "signal">,
    modelIndex = 0,
  ): Promise<PooledReply> {
    const model = this.options.models[Math.min(modelIndex, this.options.models.length - 1)] ?? "";
    let last = new LlmFailure("quota");
    for (const [index, apiKey] of this.options.keys.entries()) {
      if (!this.available()) break;
      if ((this.coolUntil.get(index) ?? 0) > this.options.now()) continue;
      const outcome = await this.tryKey({ ...request, model, apiKey }, index);
      if (!(outcome instanceof LlmFailure)) return { ...outcome, model };
      last = outcome;
      if (outcome.kind !== "quota" && outcome.kind !== "auth") break;
    }
    throw last;
  }

  /**
   * One attempt with one key; quota and auth failures rest that key.
   * @param request - Full request without the signal.
   * @param index - Key position.
   * @returns Reply or classified failure.
   */
  private async tryKey(
    request: Omit<LlmRequest, "signal">,
    index: number,
  ): Promise<LlmReply | LlmFailure> {
    this.used += 1;
    try {
      return await this.transport.generate({
        ...request,
        signal: AbortSignal.timeout(AI_ATTEMPT_TIMEOUT_MS),
      });
    } catch (error) {
      const failure = error instanceof LlmFailure ? error : new LlmFailure("upstream");
      if (failure.kind === "quota" || failure.kind === "auth") {
        this.coolUntil.set(index, this.options.now() + AI_COOLDOWN_MS);
      }
      return failure;
    }
  }

  /** Resets the daily counter when the UTC day changes. */
  private rollDay(): void {
    const day = Math.floor(this.options.now() / DAY_MS);
    if (day !== this.day) {
      this.day = day;
      this.used = 0;
    }
  }
}
