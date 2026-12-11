import { formatScore10 } from "@/lib/analysis/rating/score-display";
import type { InvestSalsaRating } from "@/lib/analysis/rating/types";

export type DiscoverPillar = {
  label: string;
  score10: string;
};

/**
 * Display model for the rating. Scores stay null when the engine has no
 * figure — this never fills a missing score with zero.
 */
export type DiscoverRatingView = {
  available: boolean;
  score10: string | null;
  label: string | null;
  pillars: DiscoverPillar[];
};

export function discoverRatingView(
  rating: InvestSalsaRating | null,
): DiscoverRatingView {
  if (!rating || rating.score == null) {
    return { available: false, score10: null, label: null, pillars: [] };
  }
  return {
    available: true,
    score10: formatScore10(rating.score),
    label: rating.label,
    pillars: rating.radar.map((axis) => ({
      label: axis.label,
      score10: formatScore10(axis.value),
    })),
  };
}
