import type { ScoreDirection } from "@/lib/watchlist/criteria";

/**
 * Percentile rank inside one list.
 * 100 means every other present value is worse. 0 means none are.
 * Ties share the midpoint. Missing values stay null and are not ranked.
 * A single present value cannot be ranked, so it stays null.
 */
export function percentileRanks(
  values: readonly (number | null)[],
  direction: ScoreDirection,
): Array<number | null> {
  const ranks: Array<number | null> = values.map(() => null);
  const present: Array<{ index: number; value: number }> = [];
  for (let index = 0; index < values.length; index += 1) {
    const value = values[index];
    if (value == null || !Number.isFinite(value)) continue;
    present.push({ index, value });
  }
  const count = present.length;
  if (count < 2) return ranks;

  for (const row of present) {
    let worse = 0;
    let tied = 0;
    for (const other of present) {
      if (other.index === row.index) continue;
      if (other.value === row.value) {
        tied += 1;
        continue;
      }
      const otherIsWorse =
        direction === "higher"
          ? other.value < row.value
          : other.value > row.value;
      if (otherIsWorse) worse += 1;
    }
    ranks[row.index] = ((worse + 0.5 * tied) / (count - 1)) * 100;
  }
  return ranks;
}

export type MatchCriterion = {
  direction: ScoreDirection;
  values: readonly (number | null)[];
};

/**
 * Average percentile across the criteria that have a rank for that ticker.
 * Fewer than 3 tickers: every score is null. Missing criteria are skipped,
 * not treated as zero. A ticker with no ranked criteria stays null.
 */
export function averageMatchScores(input: {
  tickerCount: number;
  criteria: readonly MatchCriterion[];
}): Array<number | null> {
  const { tickerCount, criteria } = input;
  if (tickerCount < 3) {
    return Array.from({ length: tickerCount }, () => null);
  }
  const ranks = criteria.map((criterion) =>
    percentileRanks(criterion.values, criterion.direction),
  );
  return Array.from({ length: tickerCount }, (_, index) => {
    const samples: number[] = [];
    for (const series of ranks) {
      const rank = series[index];
      if (rank == null || !Number.isFinite(rank)) continue;
      samples.push(rank);
    }
    if (samples.length === 0) return null;
    return samples.reduce((sum, value) => sum + value, 0) / samples.length;
  });
}

/** Whole number from 0 to 100. Null stays null so a dash is not a zero. */
export function roundMatchScore(score: number | null): number | null {
  if (score == null || !Number.isFinite(score)) return null;
  return Math.round(Math.min(100, Math.max(0, score)));
}
