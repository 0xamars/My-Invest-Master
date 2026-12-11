import { AI_FEATURES, getOpenRouterApiKey } from "@/lib/ai/config";
import { DISCOVER_EVAL_MODELS, tokenPriceForModel } from "@/lib/ai/model-prices";
import { openRouterChatComplete } from "@/lib/ai/providers/openrouter";
import { resolveGenerationCost } from "@/lib/invest/discover-budget";
import { buildDiscoverNarrativePrompt } from "@/lib/invest/discover-narrative-prompt";

/** Preview-build comparison only. Removed after the default model is chosen. */
export const DISCOVER_EVAL_MAX_TOKENS = 700;
export const DISCOVER_EVAL_SPEND_CAP_USD = 0.9;

const TICKER_GROUPS = [
  ["NVDA"],
  ["CRDO", "AXON"],
  ["IONQ", "RKLB"],
] as const;

const CALL_TIMEOUT_MS = 45_000;

export function estimateDiscoverEvalCallUsd(
  model: string,
  promptChars: number,
): number {
  const price = tokenPriceForModel(model);
  const promptTokens = Math.max(1, Math.ceil(promptChars / 4));
  return promptTokens * price.prompt + DISCOVER_EVAL_MAX_TOKENS * price.completion;
}

function logLine(line: string): void {
  console.log(line);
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
  for (const group of TICKER_GROUPS) {
    let chosen: Awaited<ReturnType<typeof buildDiscoverNarrativePrompt>> = null;
    for (const ticker of group) {
      try {
        chosen = await buildDiscoverNarrativePrompt(ticker);
      } catch (error) {
        const message = error instanceof Error ? error.message : "load failed";
        logLine(`[discover-eval] ticker ${ticker} unavailable: ${message.slice(0, 180)}`);
        chosen = null;
      }
      if (chosen) break;
      logLine(`[discover-eval] ticker ${ticker} had no company fields`);
    }
    if (chosen) prompts.push(chosen);
  }

  if (prompts.length === 0) {
    logLine("[discover-eval] skipped: no ticker had company fields");
    return;
  }

  const tickers = prompts.map((prompt) => prompt.symbol);
  logLine(`[discover-eval] tickers ${tickers.join(" ")}`);
  for (const prompt of prompts) {
    const sources = [...new Set(prompt.sources)].join(",") || "none";
    logLine(`[discover-eval] ticker ${prompt.symbol} fields=${sources}`);
  }

  const temperature = AI_FEATURES["analysis.narrative_bundle"].temperature;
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
        continue;
      }

      const started = Date.now();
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
        logLine(
          `[discover-eval] ${JSON.stringify({
            model,
            ticker: prompt.symbol,
            prompt_tokens: priced.promptTokens,
            completion_tokens: priced.completionTokens,
            cost: priced.costUsd,
            latency_ms: latency,
          })}`,
        );
        for (const line of result.text.split("\n")) {
          logLine(`[discover-eval-text ${model} ${prompt.symbol}] ${line}`);
        }
      } catch (error) {
        const latency = Date.now() - started;
        const message = error instanceof Error ? error.message : "request failed";
        logLine(
          `[discover-eval] ${JSON.stringify({
            model,
            ticker: prompt.symbol,
            prompt_tokens: null,
            completion_tokens: null,
            cost: null,
            latency_ms: latency,
            error: message.slice(0, 180),
          })}`,
        );
      }

      if (spent >= DISCOVER_EVAL_SPEND_CAP_USD) {
        logLine(`[discover-eval] stop spend_usd=${spent.toFixed(4)}`);
        return;
      }
    }
  }

  logLine(`[discover-eval] done spend_usd=${spent.toFixed(4)}`);
}
