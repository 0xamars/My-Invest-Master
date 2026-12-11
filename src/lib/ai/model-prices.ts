/**
 * USD per token from https://openrouter.ai/api/v1/models on 11 Dec 2026.
 * Prices are the catalog `pricing.prompt` and `pricing.completion` fields
 * (dollars per token, not per million).
 *
 * `google/gemini-3-flash` is not in that catalog. The current Gemini Flash
 * model id is `google/gemini-3.8-flash`.
 */
export const MODEL_TOKEN_PRICES_USD: Record<
  string,
  { prompt: number; completion: number }
> = {
  "anthropic/claude-haiku-5.5": { prompt: 0.0000001, completion: 0.0000005 },
  "openai/gpt-6-luna": { prompt: 0.0000001, completion: 0.0000005 },
  "google/gemini-3.8-flash": { prompt: 0.000000825, completion: 0.000004125 },
  "anthropic/claude-sonnet-5": { prompt: 0.000002, completion: 0.00001 },
  "x-ai/grok-4.6": { prompt: 0.000002, completion: 0.000006 },
};

export const DISCOVER_EVAL_MODELS = [
  "anthropic/claude-haiku-5.5",
  "openai/gpt-6-luna",
  "google/gemini-3.8-flash",
  "anthropic/claude-sonnet-5",
  "x-ai/grok-4.6",
] as const;

export function tokenPriceForModel(model: string): {
  prompt: number;
  completion: number;
  known: boolean;
} {
  const listed = MODEL_TOKEN_PRICES_USD[model];
  if (listed) {
    return { prompt: listed.prompt, completion: listed.completion, known: true };
  }
  let prompt = 0;
  let completion = 0;
  for (const price of Object.values(MODEL_TOKEN_PRICES_USD)) {
    if (price.prompt > prompt) prompt = price.prompt;
    if (price.completion > completion) completion = price.completion;
  }
  return { prompt, completion, known: false };
}
