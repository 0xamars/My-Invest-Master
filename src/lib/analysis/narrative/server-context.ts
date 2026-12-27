/**
 * Build narrative context on the server from the FMP warehouse.
 * Browser payloads are never trusted as the source of scores or facts.
 */
import { buildInvestSalsaRating } from "@/lib/analysis/rating";
import { buildNarrativeContext } from "@/lib/analysis/narrative/context";
import {
  buildDatedFacts,
  narrativeRecentEvents,
} from "@/lib/analysis/narrative/server-facts";
import type { NarrativeContext } from "@/lib/analysis/narrative/types";
import { isE2eTestMode } from "@/lib/e2e/mode";
import { isFmpConfigured } from "@/lib/market-data/config";
import { fmpFetch } from "@/lib/market-data/fmp/client";
import { getAnalysisPackage } from "@/lib/market-data/warehouse";
import { readMarketCache, writeMarketCache } from "@/lib/market-data/warehouse/store";
import type { JsonRow } from "@/lib/market-data/warehouse/types";
import { toFmpEquitySymbol } from "@/lib/market/csv";

const EXTRA_TTL_MS = 7 * 24 * 60 * 60_000;

async function cachedFmpRows(
  symbol: string,
  dataset: string,
  path: string,
  query: Record<string, string | number | undefined | null>,
): Promise<JsonRow[]> {
  const cached = await readMarketCache(symbol, dataset);
  if (cached?.updatedAt) {
    const age = Date.now() - Date.parse(cached.updatedAt);
    if (Number.isFinite(age) && age >= 0 && age < EXTRA_TTL_MS) {
      return Array.isArray(cached.data) ? (cached.data as JsonRow[]) : [];
    }
  }
  if (!isFmpConfigured() && !isE2eTestMode()) {
    return Array.isArray(cached?.data) ? (cached?.data as JsonRow[]) : [];
  }
  try {
    const data = await fmpFetch<JsonRow[] | JsonRow>({
      path,
      query,
      revalidate: 3600,
    });
    const rows = Array.isArray(data)
      ? data.filter((r) => r && typeof r === "object")
      : data && typeof data === "object"
        ? [data as JsonRow]
        : [];
    await writeMarketCache({ cacheKey: symbol, dataset, data: rows });
    return rows;
  } catch {
    return Array.isArray(cached?.data) ? (cached?.data as JsonRow[]) : [];
  }
}

export async function buildServerNarrativeContext(
  symbolRaw: string,
): Promise<NarrativeContext | null> {
  const symbol = toFmpEquitySymbol(symbolRaw) || symbolRaw.toUpperCase();
  if (!symbol) return null;

  const pkg = await getAnalysisPackage(symbol, { includeHourly: false });
  const quote = pkg.quote;
  const price = quote?.price ?? null;
  const athCandidates = [pkg.ath, quote?.week52High, price].filter(
    (v): v is number => v != null && v > 0,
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
    symbol,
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

  const [productSegments, geoSegments, earningsRows] = await Promise.all([
    cachedFmpRows(symbol, "revenue_product_segmentation", "/revenue-product-segmentation", {
      symbol,
    }),
    cachedFmpRows(
      symbol,
      "revenue_geo_segmentation",
      "/revenue-geographic-segmentation",
      { symbol },
    ),
    cachedFmpRows(symbol, "earnings_calendar", "/earnings", {
      symbol,
      limit: 8,
    }),
  ]);

  const datedFacts = buildDatedFacts({
    currency: pkg.profile?.currency ?? quote?.currency ?? null,
    updatedAt: pkg.asOf,
    industry: pkg.profile?.industry ?? rating.fundamental.classification.industry,
    sector: pkg.profile?.sector ?? rating.fundamental.classification.sector,
    price,
    week52High: quote?.week52High ?? null,
    incomeQuarter: pkg.statements.income.quarter,
    incomeAnnual: pkg.statements.income.annual,
    cashflowQuarter: pkg.statements.cashflow.quarter,
    cashflowAnnual: pkg.statements.cashflow.annual,
    balanceQuarter: pkg.statements.balance.quarter,
    fundamentals: pkg.fundamentals,
    fy1Revenue: pkg.estimateOutlook?.fy1?.revenueAvg ?? null,
    fy1Eps: pkg.estimateOutlook?.fy1?.epsAvg ?? null,
    productSegments,
    geoSegments,
    earningsRows,
  });

  const ctx = buildNarrativeContext({
    symbol,
    name: quote?.name ?? pkg.profile?.name ?? null,
    description: pkg.profile?.description ?? quote?.description ?? null,
    rating,
    recentEvents: narrativeRecentEvents(pkg.recentEvents),
    forecast: pkg.forecast,
    price,
    datedFacts,
  });

  return {
    ...ctx,
    datedFacts,
    period: datedFacts.dataThrough ?? ctx.period,
  };
}
