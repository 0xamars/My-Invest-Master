import { buildNarrativeContext } from "@/lib/analysis/narrative/context";
import { getNarrativeBundle } from "@/lib/analysis/narrative/generate";
import { buildInvestSalsaRating } from "@/lib/analysis/rating";
import type { InvestSalsaRating } from "@/lib/analysis/rating/types";
import { FMP_DISPLAY_UNAVAILABLE } from "@/lib/market-data/display-gate";
import { isFmpDisplayAllowed } from "@/lib/market-data/display-gate-server";
import { getAnalysisPackage } from "@/lib/market-data/warehouse";
import type { PackageDatasetStatus } from "@/lib/market-data/warehouse/types";
import {
  discoverSections,
  isDiscoverAiEnabled,
  narrativeToDiscoverInput,
  type DiscoverSections,
} from "@/lib/invest/discover-sections";
import {
  discoverRatingView,
  type DiscoverRatingView,
} from "@/lib/invest/discover-rating";

export type DiscoverCompany = {
  symbol: string;
  name: string | null;
  rating: DiscoverRatingView;
  sections: DiscoverSections;
  unavailable: string | null;
};

const RATING_UNAVAILABLE =
  "Rating unavailable. The cached figures are not enough to summarize.";

function emptyCompany(
  symbol: string,
  unavailable: string,
): DiscoverCompany {
  return {
    symbol,
    name: null,
    rating: discoverRatingView(null),
    sections: discoverSections({ enabled: false, narrative: null }),
    unavailable,
  };
}

/**
 * AI copy reuses the Analysis narrative restored in 901d80b / cd9f068 (#49):
 * prompt `NARRATIVE_BUNDLE_SYSTEM`, model `AI_FEATURES["analysis.narrative_bundle"]`
 * (`x-ai/grok-4.6`, unless `NARRATIVE_MODEL`, `AI_MODEL_NARRATIVE`, or
 * `AI_MODEL_OVERRIDE` is set). The call asks for a JSON object, uses
 * reasoning effort low for grok-4.6, and allows 1500 tokens.
 * `getNarrativeBundle` caches per ticker per UTC day.
 * OpenRouter is not called unless `DISCOVER_AI_ENABLED` is on.
 * New generations also stop once this UTC month's spend reaches
 * `DISCOVER_AI_MONTHLY_BUDGET_USD` (default 10). Cached text still serves,
 * and the three sections stay on the coming-soon placeholder.
 */
async function loadDiscoverSections(
  symbol: string,
  rating: InvestSalsaRating,
  input: {
    name: string | null;
    description: string | null;
    price: number | null;
    recentEvents: Parameters<typeof buildNarrativeContext>[0]["recentEvents"];
    forecast: Parameters<typeof buildNarrativeContext>[0]["forecast"];
  },
): Promise<DiscoverSections> {
  if (!isDiscoverAiEnabled()) {
    return discoverSections({ enabled: false, narrative: null });
  }
  try {
    const ctx = buildNarrativeContext({
      symbol,
      name: input.name,
      description: input.description,
      rating,
      recentEvents: input.recentEvents,
      forecast: input.forecast,
      price: input.price,
    });
    const result = await getNarrativeBundle(ctx);
    return discoverSections({
      enabled: true,
      narrative: narrativeToDiscoverInput(result.source, result.bundle),
    });
  } catch {
    return {
      ...discoverSections({ enabled: false, narrative: null }),
      omitted: true,
    };
  }
}

export type DiscoverFacts = {
  symbol: string;
  name: string | null;
  description: string | null;
  price: number | null;
  rating: InvestSalsaRating;
  recentEvents: Parameters<typeof buildNarrativeContext>[0]["recentEvents"];
  forecast: Parameters<typeof buildNarrativeContext>[0]["forecast"];
  sources: PackageDatasetStatus["source"][];
};

/**
 * Cached FMP package, then the same fields from FMP when the warehouse
 * row is missing. Hourly bars stay empty so this does not open a second series.
 */
export async function loadDiscoverFacts(
  symbol: string,
): Promise<DiscoverFacts | null> {
  const upper = symbol.toUpperCase();
  let pkg;
  try {
    pkg = await getAnalysisPackage(upper, { includeHourly: false });
  } catch {
    return null;
  }

  const quote = pkg.quote;
  const name = quote?.name ?? pkg.profile?.name ?? null;
  const description = quote?.description ?? pkg.profile?.description ?? null;
  const price = quote?.price ?? null;
  const athCandidates = [pkg.ath, quote?.week52High, price].filter(
    (value): value is number => value != null && value > 0,
  );
  const ath = athCandidates.length > 0 ? Math.max(...athCandidates) : null;

  const rating = buildInvestSalsaRating({
    assetType: "stock",
    price,
    ath,
    fundamentals: pkg.fundamentals,
    peers: pkg.peers,
    peerContext: pkg.peerContext,
    dailyBars: pkg.dailyBars,
    hourlyBars: [],
    symbol: upper,
    vehicleProfile: pkg.profile
      ? {
          name: pkg.profile.name,
          industry: pkg.profile.industry,
          industryKey: pkg.profile.industryKey,
          sector: pkg.profile.sector,
          sectorKey: pkg.profile.sectorKey,
          description: pkg.profile.description,
          exchange: pkg.profile.exchange,
          isEtf: pkg.profile.isEtf,
          isFund: pkg.profile.isFund,
          raw: pkg.profile.raw,
        }
      : null,
  });

  return {
    symbol: upper,
    name,
    description,
    price,
    rating,
    recentEvents: pkg.recentEvents,
    forecast: pkg.forecast,
    sources: pkg.datasetStatus.map((row) => row.source),
  };
}

/**
 * Rating from the cached FMP warehouse. Missing inputs stay missing.
 */
export async function loadDiscoverCompany(
  symbol: string,
): Promise<DiscoverCompany> {
  const upper = symbol.toUpperCase();
  if (!(await isFmpDisplayAllowed())) {
    return emptyCompany(upper, FMP_DISPLAY_UNAVAILABLE);
  }

  try {
    const facts = await loadDiscoverFacts(upper);
    if (!facts) {
      return emptyCompany(
        upper,
        "The company figures could not be loaded. No rating is shown.",
      );
    }

    const view = discoverRatingView(facts.rating);
    const sections = await loadDiscoverSections(upper, facts.rating, {
      name: facts.name,
      description: facts.description,
      price: facts.price,
      recentEvents: facts.recentEvents,
      forecast: facts.forecast,
    });

    return {
      symbol: upper,
      name: facts.name,
      rating: view,
      sections,
      unavailable: view.available ? null : RATING_UNAVAILABLE,
    };
  } catch {
    return emptyCompany(
      upper,
      "The company figures could not be loaded. No rating is shown.",
    );
  }
}
