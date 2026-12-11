export type AiFeatureId =
  | "analysis.company_blurb"
  | "analysis.narrative_bundle"
  | "analysis.future_outlook"
  | "chat.assistant";

export type AiFeatureConfig = {
  model: string;
  temperature: number;
  maxTokens: number;
};

export type AiMessageRole = "system" | "user" | "assistant";

export type AiMessage = {
  role: Exclude<AiMessageRole, "system">;
  content: string;
};

export type AiCompleteInput = {
  feature: AiFeatureId;
  messages: AiMessage[];
  system?: string;
  /** Hard abort for this completion (narrative uses this so the page cannot hang). */
  timeoutMs?: number;
};

export type AiUsage = {
  promptTokens: number | null;
  completionTokens: number | null;
  /** OpenRouter `usage.cost` in USD, when the response included it. */
  costUsd: number | null;
};

export const EMPTY_AI_USAGE: AiUsage = {
  promptTokens: null,
  completionTokens: null,
  costUsd: null,
};

export type AiCompletion = {
  text: string;
  feature: AiFeatureId;
  model: string;
  provider: "openrouter";
  usage: AiUsage;
};

export class AiNotConfiguredError extends Error {
  readonly code = "AI_NOT_CONFIGURED" as const;

  constructor(message = "AI not configured") {
    super(message);
    this.name = "AiNotConfiguredError";
  }
}

export class AiRequestError extends Error {
  readonly status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = "AiRequestError";
    this.status = status;
  }
}
