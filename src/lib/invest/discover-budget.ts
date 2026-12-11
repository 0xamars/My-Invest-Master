import { resolveAiFeature } from "@/lib/ai/config";
import { tokenPriceForModel } from "@/lib/ai/model-prices";
import type { AiUsage } from "@/lib/ai/types";
import { createAdminClient } from "@/lib/supabase/admin";

/** Used when the provider returns neither a cost nor token counts. */
const UNKNOWN_PROMPT_TOKENS = 8_000;

export const DEFAULT_DISCOVER_AI_MONTHLY_BUDGET_USD = 10;

export type NarrativeBudgetDecision = {
  allow: boolean;
  reason: "ok" | "over_budget" | "unreadable";
  spentUsd: number | null;
  budgetUsd: number;
};

export type GenerationCost = {
  costUsd: number;
  source: "openrouter" | "token_price";
  promptTokens: number | null;
  completionTokens: number | null;
};

function nonNegative(value: number | null): number | null {
  if (value == null || !Number.isFinite(value) || value < 0) return null;
  return value;
}

export function discoverAiMonthlyBudgetUsd(
  env: Record<string, string | undefined> = process.env,
): number {
  const raw = env.DISCOVER_AI_MONTHLY_BUDGET_USD?.trim();
  if (!raw) return DEFAULT_DISCOVER_AI_MONTHLY_BUDGET_USD;
  const value = Number(raw);
  if (!Number.isFinite(value) || value < 0) {
    return DEFAULT_DISCOVER_AI_MONTHLY_BUDGET_USD;
  }
  return value;
}

/** Inclusive start, exclusive end, both UTC. */
export function utcMonthBounds(now = new Date()): { start: string; end: string } {
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
  return { start: start.toISOString(), end: end.toISOString() };
}

/**
 * New generations stop once month-to-date spend reaches the budget.
 * A missing total fails closed so a broken ledger cannot keep spending.
 */
export function decideNarrativeBudget(input: {
  spentUsd: number | null;
  budgetUsd: number;
}): NarrativeBudgetDecision {
  if (input.spentUsd == null || !Number.isFinite(input.spentUsd)) {
    return {
      allow: false,
      reason: "unreadable",
      spentUsd: null,
      budgetUsd: input.budgetUsd,
    };
  }
  if (input.spentUsd >= input.budgetUsd) {
    return {
      allow: false,
      reason: "over_budget",
      spentUsd: input.spentUsd,
      budgetUsd: input.budgetUsd,
    };
  }
  return {
    allow: true,
    reason: "ok",
    spentUsd: input.spentUsd,
    budgetUsd: input.budgetUsd,
  };
}

/** PostgREST `cost_usd.sum()` row, or null when the payload is unusable. */
export function parseSpendSum(data: unknown): number | null {
  const row = Array.isArray(data) ? data[0] : data;
  if (row == null) return 0;
  if (typeof row !== "object") return null;
  const sum = (row as { sum?: unknown }).sum;
  if (sum == null) return 0;
  const value = typeof sum === "number" ? sum : Number(sum);
  if (!Number.isFinite(value) || value < 0) return null;
  return value;
}

/**
 * Prefer OpenRouter `usage.cost`. Otherwise tokens × the catalog price.
 * An unknown model uses the dearest known rate. If the response has no
 * usage at all, assume a full narrative call so the cap cannot be skipped.
 */
export function resolveGenerationCost(input: {
  model: string;
  usageCost: number | null;
  promptTokens: number | null;
  completionTokens: number | null;
  maxTokens: number;
}): GenerationCost {
  const promptTokens = nonNegative(input.promptTokens);
  const completionTokens = nonNegative(input.completionTokens);
  if (
    input.usageCost != null &&
    Number.isFinite(input.usageCost) &&
    input.usageCost >= 0
  ) {
    return {
      costUsd: input.usageCost,
      source: "openrouter",
      promptTokens,
      completionTokens,
    };
  }
  const price = tokenPriceForModel(input.model);
  const missingUsage = promptTokens == null && completionTokens == null;
  const promptUsed = missingUsage ? UNKNOWN_PROMPT_TOKENS : (promptTokens ?? 0);
  const completionUsed = missingUsage
    ? Math.max(0, input.maxTokens)
    : (completionTokens ?? 0);
  return {
    costUsd: promptUsed * price.prompt + completionUsed * price.completion,
    source: "token_price",
    promptTokens,
    completionTokens,
  };
}

export async function readDiscoverMonthSpendUsd(
  now = new Date(),
): Promise<number | null> {
  const sb = createAdminClient();
  if (!sb) return null;
  const { start, end } = utcMonthBounds(now);
  const aggregated = await sb
    .from("discover_ai_spend")
    .select("cost_usd.sum()")
    .gte("created_at", start)
    .lt("created_at", end);
  if (!aggregated.error) return parseSpendSum(aggregated.data);

  let total = 0;
  const page = 1000;
  for (let from = 0; from < 50_000; from += page) {
    const { data, error } = await sb
      .from("discover_ai_spend")
      .select("cost_usd")
      .gte("created_at", start)
      .lt("created_at", end)
      .order("created_at", { ascending: true })
      .range(from, from + page - 1);
    if (error || !data) return null;
    if (data.length === 0) return total;
    for (const row of data) {
      const value = Number((row as { cost_usd?: unknown }).cost_usd);
      if (!Number.isFinite(value) || value < 0) return null;
      total += value;
    }
    if (data.length < page) return total;
  }
  return null;
}

export async function narrativeGenerationBudget(
  now = new Date(),
): Promise<NarrativeBudgetDecision> {
  const budgetUsd = discoverAiMonthlyBudgetUsd();
  const spentUsd = await readDiscoverMonthSpendUsd(now);
  return decideNarrativeBudget({ spentUsd, budgetUsd });
}

function roundUsd(value: number): number {
  return Math.round(value * 1e10) / 1e10;
}

/** Record one narrative completion. Failures are logged and ignored. */
export async function recordNarrativeGenerationSpend(input: {
  model: string;
  symbol: string;
  usage: AiUsage;
}): Promise<void> {
  const sb = createAdminClient();
  if (!sb) return;
  const maxTokens = resolveAiFeature("analysis.narrative_bundle").config.maxTokens;
  const priced = resolveGenerationCost({
    model: input.model,
    usageCost: input.usage.costUsd,
    promptTokens: input.usage.promptTokens,
    completionTokens: input.usage.completionTokens,
    maxTokens,
  });
  const { error } = await sb.from("discover_ai_spend").insert({
    model: input.model,
    symbol: input.symbol,
    prompt_tokens: priced.promptTokens,
    completion_tokens: priced.completionTokens,
    cost_usd: roundUsd(priced.costUsd),
    cost_source: priced.source,
  });
  if (error) {
    console.warn("[discover-budget] spend write skipped");
  }
}
