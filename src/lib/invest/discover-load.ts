import { buildNarrativeContext } from "@/lib/analysis/narrative/context";
import { getNarrativeBundle } from "@/lib/analysis/narrative/generate";
import { buildInvestSalsaRating } from "@/lib/analysis/rating";
import type { InvestSalsaRating } from "@/lib/analysis/rating/types";
import { FMP_DISPLAY_UNAVAILABLE } from "@/lib/market-data/display-gate";
import { isFmpDisplayAllowed } from "@/lib/market-data/display-gate-server";
import { getAnalysisPackage } from "@/lib/market-data/warehouse";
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
 * `AI_MODEL_OVERRIDE` is set). `getNarrativeBundle` caches per ticker per UTC day.
 * OpenRouter is not called unless `DISCOVER_AI_ENABLED` is on.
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
}

/**
 * Rating from the cached FMP warehouse. Missing inputs stay missing.
 * Hourly bars are left empty so this page does not open a second series.
 */
export async function loadDiscoverCompany(
  symbol: string,
): Promise<DiscoverCompany> {
  const upper = symbol.toUpperCase();
  if (!(await isFmpDisplayAllowed())) {
    return emptyCompany(upper, FMP_DISPLAY_UNAVAILABLE);
  }

  let pkg;
  try {
    pkg = await getAnalysisPackage(upper, { includeHourly: false });
  } catch {
    return emptyCompany(
      upper,
      "The company figures could not be loaded. No rating is shown.",
    );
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

  const view = discoverRatingView(rating);
  const sections = await loadDiscoverSections(upper, rating, {
    name,
    description,
    price,
    recentEvents: pkg.recentEvents,
    forecast: pkg.forecast,
  });

  return {
    symbol: upper,
    name,
    rating: view,
    sections,
    unavailable: view.available ? null : RATING_UNAVAILABLE,
  };
}
