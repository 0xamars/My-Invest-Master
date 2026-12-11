import { AI_FEATURES, getOpenRouterApiKey } from "@/lib/ai/config";
import { DISCOVER_EVAL_MODELS, tokenPriceForModel } from "@/lib/ai/model-prices";
import { narrativeOpenRouterOptions } from "@/lib/ai/narrative-request";
import { openRouterChatComplete } from "@/lib/ai/providers/openrouter";
import { AiRequestError } from "@/lib/ai/types";
import { resolveGenerationCost } from "@/lib/invest/discover-budget";
import { buildDiscoverNarrativePrompt } from "@/lib/invest/discover-narrative-prompt";

/** Preview-build comparison only. Removed after the default model is chosen. */
export const DISCOVER_EVAL_MAX_TOKENS = 1500;
export const DISCOVER_EVAL_SPEND_CAP_USD = 0.9;
export const DISCOVER_EVAL_TICKERS = ["NVDA", "CRDO", "IONQ"] as const;

const CALL_TIMEOUT_MS = 90_000;

export type DiscoverEvalCall = {
  model: string;
  ok: boolean;
  promptTokens: number | null;
  completionTokens: number | null;
  costUsd: number | null;
  latencyMs: number;
  finishReason: string | null;
};

export function estimateDiscoverEvalCallUsd(
  model: string,
  promptChars: number,
): number {
  const price = tokenPriceForModel(model);
  const promptTokens = Math.max(1, Math.ceil(promptChars / 4));
  return promptTokens * price.prompt + DISCOVER_EVAL_MAX_TOKENS * price.completion;
}

function average(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function numbers(values: Array<number | null>): number[] {
  return values.filter((value): value is number => value != null && Number.isFinite(value));
}

function roundTokens(value: number | null): number | null {
  if (value == null) return null;
  return Math.round(value);
}

/** One summary row per model. Averages are over write-ups that returned text. */
export function discoverEvalSummaries(calls: DiscoverEvalCall[]) {
  return DISCOVER_EVAL_MODELS.map((model) => {
    const mine = calls.filter((call) => call.model === model);
    const ok = mine.filter((call) => call.ok);
    const finishReasons = [
      ...new Set(
        mine
          .map((call) => call.finishReason)
          .filter((reason): reason is string => Boolean(reason) && reason !== "stop"),
      ),
    ];
    const cost = average(numbers(ok.map((call) => call.costUsd)));
    return {
      model,
      ok: ok.length,
      of: DISCOVER_EVAL_TICKERS.length,
      avg_prompt_tokens: roundTokens(average(numbers(ok.map((call) => call.promptTokens)))),
      avg_completion_tokens: roundTokens(
        average(numbers(ok.map((call) => call.completionTokens))),
      ),
      avg_cost: cost == null ? null : Math.round(cost * 1e6) / 1e6,
      avg_latency_ms: roundTokens(average(ok.map((call) => call.latencyMs))),
      finish_reasons: finishReasons,
    };
  });
}

function logLine(line: string): void {
  console.log(line);
}

function chargedCost(
  model: string,
  usage: { costUsd: number | null; promptTokens: number | null; completionTokens: number | null } | null,
): number {
  if (!usage) return 0;
  if (usage.costUsd == null && usage.promptTokens == null && usage.completionTokens == null) {
    return 0;
  }
  return resolveGenerationCost({
    model,
    usageCost: usage.costUsd,
    promptTokens: usage.promptTokens,
    completionTokens: usage.completionTokens,
    maxTokens: DISCOVER_EVAL_MAX_TOKENS,
  }).costUsd;
}

/**
 * Calls the Discover narrative prompt against the comparison models.
 * Stops before projected spend passes the cap. Never throws.
 */
export async function runDiscoverModelEval(): Promise<void> {
  if (!getOpenRouterApiKey()) {
    logLine("[discover-eval] skipped: OpenRouter key is not set");
    return;
  }

  const prompts = [];
  for (const ticker of DISCOVER_EVAL_TICKERS) {
    try {
      const prompt = await buildDiscoverNarrativePrompt(ticker);
      if (!prompt) {
        logLine(`[discover-eval] ticker ${ticker} had no company fields`);
        continue;
      }
      const sources = [...new Set(prompt.sources)].join(",") || "none";
      logLine(`[discover-eval] ticker ${prompt.symbol} fields=${sources}`);
      prompts.push(prompt);
    } catch (error) {
      const message = error instanceof Error ? error.message : "load failed";
      logLine(`[discover-eval] ticker ${ticker} unavailable: ${message.slice(0, 180)}`);
    }
  }

  if (prompts.length === 0) {
    logLine("[discover-eval] skipped: no ticker had company fields");
    return;
  }

  logLine(`[discover-eval] tickers ${prompts.map((prompt) => prompt.symbol).join(" ")}`);

  const temperature = AI_FEATURES["analysis.narrative_bundle"].temperature;
  const calls: DiscoverEvalCall[] = [];
  let spent = 0;

  for (const prompt of prompts) {
    for (const model of DISCOVER_EVAL_MODELS) {
      const estimate = estimateDiscoverEvalCallUsd(
        model,
        prompt.system.length + prompt.user.length,
      );
      if (spent + estimate > DISCOVER_EVAL_SPEND_CAP_USD) {
        logLine(
          `[discover-eval] skip ${model} ${prompt.symbol} projected_usd=${(spent + estimate).toFixed(4)} cap=${DISCOVER_EVAL_SPEND_CAP_USD}`,
        );
        calls.push({
          model,
          ok: false,
          promptTokens: null,
          completionTokens: null,
          costUsd: null,
          latencyMs: 0,
          finishReason: "skipped",
        });
        continue;
      }

      const started = Date.now();
      const options = narrativeOpenRouterOptions(model);
      try {
        const result = await openRouterChatComplete({
          config: {
            model,
            temperature,
            maxTokens: DISCOVER_EVAL_MAX_TOKENS,
          },
          system: prompt.system,
          messages: [{ role: "user", content: prompt.user }],
          signal: AbortSignal.timeout(CALL_TIMEOUT_MS),
          reasoning: options.reasoning,
          responseFormat: options.responseFormat,
        });
        const latency = Date.now() - started;
        const priced = resolveGenerationCost({
          model,
          usageCost: result.usage.costUsd,
          promptTokens: result.usage.promptTokens,
          completionTokens: result.usage.completionTokens,
          maxTokens: DISCOVER_EVAL_MAX_TOKENS,
        });
        spent += priced.costUsd;
        calls.push({
          model,
          ok: true,
          promptTokens: priced.promptTokens,
          completionTokens: priced.completionTokens,
          costUsd: priced.costUsd,
          latencyMs: latency,
          finishReason: result.finishReason,
        });
        logLine(
          `[discover-eval] ${JSON.stringify({
            model,
            ticker: prompt.symbol,
            prompt_tokens: priced.promptTokens,
            completion_tokens: priced.completionTokens,
            reasoning_tokens: result.usage.reasoningTokens,
            cost: priced.costUsd,
            latency_ms: latency,
            finish_reason: result.finishReason,
          })}`,
        );
        for (const line of result.text.split("\n")) {
          logLine(`[discover-eval-text ${model} ${prompt.symbol}] ${line}`);
        }
      } catch (error) {
        const latency = Date.now() - started;
        const usage = error instanceof AiRequestError ? error.usage : null;
        const cost = chargedCost(model, usage);
        spent += cost;
        const finishReason =
          error instanceof AiRequestError && error.finishReason
            ? error.finishReason
            : error instanceof Error && /timed out|aborted/i.test(error.message)
              ? "timeout"
              : null;
        calls.push({
          model,
          ok: false,
          promptTokens: usage?.promptTokens ?? null,
          completionTokens: usage?.completionTokens ?? null,
          costUsd: cost || null,
          latencyMs: latency,
          finishReason,
        });
        const message = error instanceof Error ? error.message : "request failed";
        logLine(
          `[discover-eval] ${JSON.stringify({
            model,
            ticker: prompt.symbol,
            prompt_tokens: usage?.promptTokens ?? null,
            completion_tokens: usage?.completionTokens ?? null,
            reasoning_tokens: usage?.reasoningTokens ?? null,
            cost,
            latency_ms: latency,
            finish_reason: finishReason,
            content_shape: error instanceof AiRequestError ? error.contentShape : null,
            error: message.slice(0, 240),
          })}`,
        );
      }

      if (spent >= DISCOVER_EVAL_SPEND_CAP_USD) {
        logLine(`[discover-eval] stop spend_usd=${spent.toFixed(4)}`);
        for (const row of discoverEvalSummaries(calls)) {
          logLine(`[discover-eval-summary] ${JSON.stringify(row)}`);
        }
        return;
      }
    }
  }

  for (const row of discoverEvalSummaries(calls)) {
    logLine(`[discover-eval-summary] ${JSON.stringify(row)}`);
  }
  logLine(`[discover-eval] done spend_usd=${spent.toFixed(4)}`);
}
