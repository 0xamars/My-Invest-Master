/**
 * Reasoning policy from the OpenRouter catalog on 11 Dec 2026.
 *
 * Haiku 5.5, GPT-6 Luna, and Sonnet 5 accept effort "none" and do not
 * require reasoning. Their default effort spent the whole max_tokens budget
 * on thinking and returned an empty content string.
 *
 * Gemini 3.8 Flash and Grok 4.6 set reasoning.mandatory, so effort "none"
 * is rejected. The lowest effort they accept is "low". exclude keeps the
 * thinking text out of the answer. It does not stop the tokens from counting
 * against max_tokens.
 */
const REASONING_OFF = new Set([
  "anthropic/claude-haiku-5.5",
  "openai/gpt-6-luna",
  "anthropic/claude-sonnet-5",
]);

export type NarrativeReasoning = {
  effort: "none" | "low";
  exclude: true;
};

export function narrativeReasoningForModel(model: string): NarrativeReasoning {
  if (REASONING_OFF.has(model)) return { effort: "none", exclude: true };
  return { effort: "low", exclude: true };
}

/** All five comparison models list response_format. The prompt already asks for JSON. */
export const NARRATIVE_JSON_FORMAT = { type: "json_object" } as const;

export function narrativeOpenRouterOptions(model: string): {
  reasoning: NarrativeReasoning;
  responseFormat: typeof NARRATIVE_JSON_FORMAT;
} {
  return {
    reasoning: narrativeReasoningForModel(model),
    responseFormat: NARRATIVE_JSON_FORMAT,
  };
}
