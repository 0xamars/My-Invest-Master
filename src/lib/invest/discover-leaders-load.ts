import { FMP_DISPLAY_UNAVAILABLE } from "@/lib/market-data/display-gate";
import { isFmpDisplayAllowed } from "@/lib/market-data/display-gate-server";
import { getCachedQuotes } from "@/lib/market-data/warehouse/cached-quotes";
import {
  rankDiscoverLeaders,
  type DiscoverCandidateQuote,
  type DiscoverLeader,
} from "@/lib/invest/discover-leaders";
import { findDiscoverTheme } from "@/lib/invest/discover-themes";

export type DiscoverLeadersLoad = {
  leaders: DiscoverLeader[];
  unavailable: string | null;
};

/**
 * Rank one theme from the existing FMP quote cache (`getCachedQuotes`).
 * That layer reads `market_quotes` and refreshes a stale row from FMP.
 * It does not call another vendor.
 *
 * A symbol that still has no quote, or a quote with no market cap, is
 * skipped. No market cap is invented.
 *
 * The InvestSalsa rating is not built here. `getAnalysisPackage` is the
 * expensive read, and the company page already does it for one ticker.
 * A row shows a score only when a caller already has one from cache.
 */
export async function loadDiscoverLeaders(
  themeId: string,
): Promise<DiscoverLeadersLoad> {
  const theme = findDiscoverTheme(themeId);
  if (!theme) return { leaders: [], unavailable: null };
  if (theme.tickers.length === 0) return { leaders: [], unavailable: null };

  try {
    if (!(await isFmpDisplayAllowed())) {
      return { leaders: [], unavailable: FMP_DISPLAY_UNAVAILABLE };
    }

    const quotes = await getCachedQuotes(
      theme.tickers.map((symbol) => ({ symbol, asset: "stock" as const })),
    );
    const bySymbol = new Map<string, DiscoverCandidateQuote | null>();
    for (const symbol of theme.tickers) {
      const upper = symbol.toUpperCase();
      const quote = quotes.get(upper) ?? null;
      bySymbol.set(upper, quote
        ? {
            symbol: upper,
            name: quote.name,
            marketCap: quote.marketCap,
            score10: null,
          }
        : null);
    }
    return {
      leaders: rankDiscoverLeaders(theme.tickers, bySymbol),
      unavailable: null,
    };
  } catch {
    return {
      leaders: [],
      unavailable: "The cached figures could not be loaded.",
    };
  }
}
