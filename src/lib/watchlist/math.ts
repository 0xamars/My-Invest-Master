/**
 * Pure figures for the watchlist comparison.
 * Missing inputs stay null. They are never rewritten as zero.
 */

export type DatedAmount = {
  value: number | null;
  /** ISO date (YYYY-MM-DD) when the statement is dated. */
  date?: string | null;
};

const MS_PER_YEAR = 365.25 * 24 * 60 * 60 * 1000;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

function finite(value: number | null | undefined): value is number {
  return value != null && Number.isFinite(value);
}

/**
 * Sales CAGR across three years.
 * Needs four annual points, newest first. Uses the newest and the one
 * three statements back. Dated rows must span about three years.
 * A missing, zero, or negative starting sales figure returns null.
 */
export function salesCagr(pointsNewestFirst: readonly DatedAmount[]): number | null {
  if (pointsNewestFirst.length < 4) return null;
  const newest = pointsNewestFirst[0];
  const oldest = pointsNewestFirst[3];
  if (!newest || !oldest) return null;
  if (!finite(newest.value) || !finite(oldest.value)) return null;
  if (oldest.value <= 0 || newest.value <= 0) return null;

  let years = 3;
  if (newest.date && oldest.date) {
    const end = Date.parse(newest.date);
    const start = Date.parse(oldest.date);
    if (!Number.isFinite(end) || !Number.isFinite(start) || end <= start) {
      return null;
    }
    years = (end - start) / MS_PER_YEAR;
    if (years < 2.5 || years > 3.5) return null;
  }

  const cagr = (newest.value / oldest.value) ** (1 / years) - 1;
  return Number.isFinite(cagr) ? cagr : null;
}

/**
 * Latest quarter versus the quarter four periods earlier.
 * Needs five quarterly points, newest first. A zero or negative
 * year-ago sales figure returns null.
 */
export function quarterVsYearAgo(
  pointsNewestFirst: readonly DatedAmount[],
): number | null {
  if (pointsNewestFirst.length < 5) return null;
  const latest = pointsNewestFirst[0];
  const prior = pointsNewestFirst[4];
  if (!latest || !prior) return null;
  if (!finite(latest.value) || !finite(prior.value)) return null;
  if (prior.value <= 0) return null;

  if (latest.date && prior.date) {
    const end = Date.parse(latest.date);
    const start = Date.parse(prior.date);
    if (!Number.isFinite(end) || !Number.isFinite(start) || end <= start) {
      return null;
    }
    const days = (end - start) / MS_PER_DAY;
    if (days < 300 || days > 450) return null;
  }

  const change = latest.value / prior.value - 1;
  return Number.isFinite(change) ? change : null;
}

/**
 * price / high − 1.
 * Used for the 1-year high and for the high in daily history.
 * A missing price or high returns null, including a zero high.
 * Exactly zero means the price is on the high.
 */
export function belowHighRatio(
  price: number | null,
  high: number | null,
): number | null {
  if (!finite(price) || !finite(high)) return null;
  if (price <= 0 || high <= 0) return null;
  const ratio = price / high - 1;
  return Number.isFinite(ratio) ? ratio : null;
}

/** price / average − 1. Missing or non-positive average returns null. */
export function versusAverageRatio(
  price: number | null,
  average: number | null,
): number | null {
  return belowHighRatio(price, average);
}

/**
 * FMP stock-price-change values are percent points (5.2 means 5.2%).
 * Stored here as a ratio so every percent column formats the same way.
 */
export function percentPointsToRatio(value: number | null): number | null {
  if (!finite(value)) return null;
  return value / 100;
}

/** Column name for one name's daily-history high. */
export function historyHighLabel(
  fullHistory: boolean,
): "Below all-time high" | "Below 6-year high" {
  return fullHistory ? "Below all-time high" : "Below 6-year high";
}
