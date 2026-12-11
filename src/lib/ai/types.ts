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
  reasoningTokens: number | null;
};

export const EMPTY_AI_USAGE: AiUsage = {
  promptTokens: null,
  completionTokens: null,
  costUsd: null,
  reasoningTokens: null,
};

export type AiErrorDetails = {
  finishReason?: string | null;
  usage?: AiUsage | null;
  contentShape?: string | null;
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
  readonly finishReason: string | null;
  readonly usage: AiUsage | null;
  readonly contentShape: string | null;

  constructor(message: string, status?: number, details?: AiErrorDetails) {
    super(message);
    this.name = "AiRequestError";
    this.status = status;
    this.finishReason = details?.finishReason ?? null;
    this.usage = details?.usage ?? null;
    this.contentShape = details?.contentShape ?? null;
  }
}
