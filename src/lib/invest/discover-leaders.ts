import { formatCompactMoney } from "@/lib/portfolio/format";

/** How many leaders a theme shows. */
export const DISCOVER_LEADER_LIMIT = 5;

export const DISCOVER_LEADERS_LABEL =
  "Largest companies in this theme by market cap";

export const DISCOVER_NOT_A_RECOMMENDATION = "This is not a recommendation.";

/**
 * A cached quote for one candidate. Missing market cap means the symbol
 * is left off the list. `score10` is the InvestSalsa rating display
 * (0–10) only when that score was already cached. This function never
 * fills a missing score or a missing market cap.
 */
export type DiscoverCandidateQuote = {
  symbol: string;
  name: string | null;
  marketCap: number | null;
  score10?: string | null;
};

export type DiscoverLeader = {
  symbol: string;
  name: string;
  marketCap: number;
  marketCapLabel: string;
  score10: string | null;
};

function usableScore(score: string | null | undefined): string | null {
  if (!score) return null;
  const text = score.trim();
  if (!text || text === "—") return null;
  return text;
}

function usableMarketCap(value: number | null | undefined): number | null {
  if (value == null || !Number.isFinite(value) || value <= 0) return null;
  return value;
}

/**
 * Rank maintained candidates by cached market cap and keep the top 5.
 * Symbols with no cached quote, or a quote with no market cap, are skipped.
 * Order is market cap descending, then ticker, so ties stay stable.
 */
export function rankDiscoverLeaders(
  tickers: readonly string[],
  quotes: ReadonlyMap<string, DiscoverCandidateQuote | null>,
  limit = DISCOVER_LEADER_LIMIT,
): DiscoverLeader[] {
  const seen = new Set<string>();
  const ranked: DiscoverLeader[] = [];

  for (const raw of tickers) {
    const symbol = raw.trim().toUpperCase();
    if (!symbol || seen.has(symbol)) continue;
    seen.add(symbol);
    const quote = quotes.get(symbol) ?? quotes.get(raw) ?? null;
    if (!quote) continue;
    const marketCap = usableMarketCap(quote.marketCap);
    if (marketCap == null) continue;
    const name = quote.name?.trim();
    ranked.push({
      symbol,
      name: name && name.toUpperCase() !== symbol ? name : symbol,
      marketCap,
      marketCapLabel: formatCompactMoney(marketCap),
      score10: usableScore(quote.score10),
    });
  }

  ranked.sort(
    (a, b) => b.marketCap - a.marketCap || a.symbol.localeCompare(b.symbol),
  );
  return ranked.slice(0, Math.max(0, limit));
}
