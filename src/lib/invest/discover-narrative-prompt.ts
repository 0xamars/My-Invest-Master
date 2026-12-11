import { buildNarrativeContext, toNarrativePromptSnapshot } from "@/lib/analysis/narrative/context";
import {
  buildNarrativeUserMessage,
  NARRATIVE_BUNDLE_SYSTEM,
} from "@/lib/ai/prompts/narrative-bundle";
import {
  loadDiscoverFacts,
  type DiscoverFacts,
} from "@/lib/invest/discover-load";

export type DiscoverNarrativePrompt = {
  symbol: string;
  system: string;
  user: string;
  sources: DiscoverFacts["sources"];
};

export function discoverFactsHaveCopy(facts: DiscoverFacts): boolean {
  return Boolean(
    facts.name?.trim() ||
      facts.description?.trim() ||
      (facts.price != null && facts.price > 0) ||
      facts.rating.score != null,
  );
}

/**
 * The same system prompt and user snapshot Discover sends to OpenRouter.
 * Loads the cached FMP package first; that loader fetches FMP when the
 * warehouse is unreachable.
 */
export async function buildDiscoverNarrativePrompt(
  symbol: string,
): Promise<DiscoverNarrativePrompt | null> {
  const facts = await loadDiscoverFacts(symbol);
  if (!facts || !discoverFactsHaveCopy(facts)) return null;
  const ctx = buildNarrativeContext({
    symbol: facts.symbol,
    name: facts.name,
    description: facts.description,
    rating: facts.rating,
    recentEvents: facts.recentEvents,
    forecast: facts.forecast,
    price: facts.price,
  });
  return {
    symbol: facts.symbol,
    system: NARRATIVE_BUNDLE_SYSTEM,
    user: buildNarrativeUserMessage(toNarrativePromptSnapshot(ctx)),
    sources: facts.sources,
  };
}
