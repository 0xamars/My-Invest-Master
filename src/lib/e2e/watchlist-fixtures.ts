import { assembleWatchlistCells } from "@/lib/watchlist/assemble";
import type { WatchlistCompareRow } from "@/lib/watchlist/present";
import type { UserWatchlist } from "@/types/watchlist";

/** Stable id so Playwright can open the fixture watchlist. */
export const E2E_WATCHLIST_ID = "00000000-0000-4000-8000-00000000e201";

const ADDED = "2026-01-15T00:00:00.000Z";

/** Generic fixture list. Figures are educational samples, not a real portfolio. */
export const E2E_WATCHLIST: UserWatchlist = {
  id: E2E_WATCHLIST_ID,
  name: "Sample list",
  createdAt: ADDED,
  updatedAt: ADDED,
  items: [
    {
      id: "00000000-0000-4000-8000-00000000e211",
      symbol: "AAPL",
      name: "Apple Inc.",
      type: "stock",
      addedAt: ADDED,
    },
    {
      id: "00000000-0000-4000-8000-00000000e212",
      symbol: "NVDA",
      name: "NVIDIA Corporation",
      type: "stock",
      addedAt: ADDED,
    },
    {
      id: "00000000-0000-4000-8000-00000000e213",
      symbol: "MSFT",
      name: "Microsoft Corporation",
      type: "stock",
      addedAt: ADDED,
    },
  ],
};

export function e2eWatchlistPlanRows(): Array<{ id: string; data: UserWatchlist }> {
  return [{ id: E2E_WATCHLIST.id, data: E2E_WATCHLIST }];
}

type Sample = {
  symbol: string;
  name: string;
  price: number;
  marketCap: number;
  yearHigh: number;
  priceAvg50: number;
  priceAvg200: number;
  salesGrowth1y: number;
  salesCagrStart: number;
  quarterNow: number;
  quarterAgo: number;
  epsGrowth: number;
  pe: number;
  ps: number;
  pb: number;
  pfcf: number;
  peg: number;
  forwardEps: number;
  fcfYield: number;
  grossMargin: number;
  operatingMargin: number;
  netMargin: number;
  roic: number;
  sbcToSales: number;
  shareCountGrowth: number;
  currentRatio: number;
  interestCoverage: number;
  debtToEquity: number;
  altmanZ: number;
  piotroski: number;
  highestClose: number;
  perf1m: number;
  target: number;
  targetHigh: number;
  targetLow: number;
  buy: number;
  hold: number;
  sell: number;
};

const SAMPLES: Record<string, Sample> = {
  AAPL: {
    symbol: "AAPL",
    name: "Apple Inc.",
    price: 189.42,
    marketCap: 2_900_000_000_000,
    yearHigh: 220,
    priceAvg50: 180,
    priceAvg200: 175,
    salesGrowth1y: 0.08,
    salesCagrStart: 80,
    quarterNow: 120,
    quarterAgo: 110,
    epsGrowth: 0.06,
    pe: 28,
    ps: 7.2,
    pb: 45,
    pfcf: 26,
    peg: 2.4,
    forwardEps: 7.1,
    fcfYield: 0.035,
    grossMargin: 0.46,
    operatingMargin: 0.31,
    netMargin: 0.25,
    roic: 0.48,
    sbcToSales: 0.03,
    shareCountGrowth: -0.02,
    currentRatio: 1.1,
    interestCoverage: 28,
    debtToEquity: 1.5,
    altmanZ: 6.2,
    piotroski: 7,
    highestClose: 230,
    perf1m: 2.1,
    target: 210,
    targetHigh: 250,
    targetLow: 160,
    buy: 20,
    hold: 10,
    sell: 4,
  },
  NVDA: {
    symbol: "NVDA",
    name: "NVIDIA Corporation",
    price: 131.18,
    marketCap: 3_200_000_000_000,
    yearHigh: 150,
    priceAvg50: 120,
    priceAvg200: 110,
    salesGrowth1y: 0.62,
    salesCagrStart: 40,
    quarterNow: 180,
    quarterAgo: 90,
    epsGrowth: 0.55,
    pe: 42,
    ps: 22,
    pb: 38,
    pfcf: 48,
    peg: 1.3,
    forwardEps: 3.4,
    fcfYield: 0.018,
    grossMargin: 0.73,
    operatingMargin: 0.54,
    netMargin: 0.49,
    roic: 0.69,
    sbcToSales: 0.04,
    shareCountGrowth: 0.01,
    currentRatio: 3.4,
    interestCoverage: 90,
    debtToEquity: 0.3,
    altmanZ: 12,
    piotroski: 8,
    highestClose: 155,
    perf1m: 8.4,
    target: 160,
    targetHigh: 190,
    targetLow: 110,
    buy: 32,
    hold: 4,
    sell: 1,
  },
  MSFT: {
    symbol: "MSFT",
    name: "Microsoft Corporation",
    price: 428.55,
    marketCap: 3_100_000_000_000,
    yearHigh: 450,
    priceAvg50: 410,
    priceAvg200: 400,
    salesGrowth1y: 0.15,
    salesCagrStart: 70,
    quarterNow: 140,
    quarterAgo: 125,
    epsGrowth: 0.12,
    pe: 34,
    ps: 12,
    pb: 11,
    pfcf: 33,
    peg: 2.1,
    forwardEps: 13.2,
    fcfYield: 0.026,
    grossMargin: 0.69,
    operatingMargin: 0.45,
    netMargin: 0.36,
    roic: 0.28,
    sbcToSales: 0.05,
    shareCountGrowth: -0.01,
    currentRatio: 1.8,
    interestCoverage: 40,
    debtToEquity: 0.4,
    altmanZ: 8.1,
    piotroski: 6,
    highestClose: 460,
    perf1m: -1.2,
    target: 400,
    targetHigh: 480,
    targetLow: 350,
    buy: 24,
    hold: 8,
    sell: 2,
  },
};

function sampleFor(symbol: string, name: string): Sample {
  const known = SAMPLES[symbol];
  if (known) return known;
  return {
    ...SAMPLES.AAPL,
    symbol,
    name,
    price: 50,
    marketCap: 10_000_000_000,
    yearHigh: 60,
    target: 55,
  };
}

/** Compare rows for Playwright. Same assembler as the live page. */
export function e2eWatchlistCompareRow(
  symbol: string,
  name: string,
  asset: "stock" | "crypto",
): WatchlistCompareRow {
  const sample = sampleFor(symbol, name);
  const annual = [
    { date: "2025-12-31", revenue: sample.salesCagrStart * 1.4, netIncome: 20 },
    { date: "2024-12-31", revenue: sample.salesCagrStart * 1.25, netIncome: 18 },
    { date: "2023-12-31", revenue: sample.salesCagrStart * 1.1, netIncome: 16 },
    { date: "2022-12-31", revenue: sample.salesCagrStart, netIncome: 14 },
  ];
  const quarter = [
    { date: "2025-12-31", revenue: sample.quarterNow },
    { date: "2025-09-30", revenue: sample.quarterNow * 0.95 },
    { date: "2025-06-30", revenue: sample.quarterNow * 0.92 },
    { date: "2025-03-31", revenue: sample.quarterNow * 0.9 },
    { date: "2024-12-31", revenue: sample.quarterAgo },
  ];
  return {
    symbol: sample.symbol,
    name: sample.name,
    asset,
    price: sample.price,
    marketCap: sample.marketCap,
    asOf: "2026-01-15T00:00:00.000Z",
    fullHistory: true,
    pending: false,
    cells: assembleWatchlistCells({
      asset,
      price: sample.price,
      marketCap: sample.marketCap,
      yearHigh: sample.yearHigh,
      priceAvg50: sample.priceAvg50,
      priceAvg200: sample.priceAvg200,
      ratios: {
        priceToEarningsRatioTTM: sample.pe,
        priceToSalesRatioTTM: sample.ps,
        priceToBookRatioTTM: sample.pb,
        priceToFreeCashFlowRatioTTM: sample.pfcf,
        priceToEarningsGrowthRatioTTM: sample.peg,
        grossProfitMarginTTM: sample.grossMargin,
        operatingProfitMarginTTM: sample.operatingMargin,
        netProfitMarginTTM: sample.netMargin,
        currentRatioTTM: sample.currentRatio,
        interestCoverageRatioTTM: sample.interestCoverage,
        debtToEquityRatioTTM: sample.debtToEquity,
      },
      keyMetrics: {
        freeCashFlowYieldTTM: sample.fcfYield,
        returnOnInvestedCapitalTTM: sample.roic,
        stockBasedCompensationToRevenueTTM: sample.sbcToSales,
      },
      growthRows: [
        {
          date: "2025-12-31",
          revenueGrowth: sample.salesGrowth1y,
          epsgrowth: sample.epsGrowth,
          weightedAverageSharesDilutedGrowth: sample.shareCountGrowth,
        },
      ],
      incomeAnnual: annual,
      incomeQuarter: quarter,
      estimates: [{ date: "2026-12-31", epsAvg: sample.forwardEps }],
      scores: { altmanZScore: sample.altmanZ, piotroskiScore: sample.piotroski },
      street: {
        consensus: {
          targetConsensus: sample.target,
          targetHigh: sample.targetHigh,
          targetLow: sample.targetLow,
        },
        grades: {
          strongBuy: sample.buy,
          buy: 0,
          hold: sample.hold,
          sell: sample.sell,
          strongSell: 0,
        },
      },
      quoteChange: {
        "1M": sample.perf1m,
        "3M": sample.perf1m * 1.4,
        "6M": sample.perf1m * 1.8,
        "1Y": sample.perf1m * 2.2,
        "5Y": sample.perf1m * 4,
      },
      highestClose: sample.highestClose,
    }),
  };
}
