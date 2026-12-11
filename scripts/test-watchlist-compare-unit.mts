/**
 * Watchlist comparison: match score, CAGR, below-high, default toggles.
 *   npx tsx --tsconfig tsconfig.json scripts/test-watchlist-compare-unit.mts
 */
import {
  belowHighColumnLabel,
  belowHighPercent,
  historyCoversFullLife,
} from "../src/lib/portfolio/below-high.ts";
import { assembleWatchlistCells } from "../src/lib/watchlist/assemble.ts";
import {
  defaultWatchlistGroups,
  parseWatchlistGroups,
} from "../src/lib/watchlist/criteria.ts";
import {
  averageMatchScores,
  percentileRanks,
} from "../src/lib/watchlist/match-score.ts";
import {
  belowHighRatio,
  historyHighLabel,
  quarterVsYearAgo,
  salesCagr,
} from "../src/lib/watchlist/math.ts";

function assert(condition: unknown, message: string) {
  if (!condition) throw new Error(message);
}

function close(actual: number | null, expected: number, message: string) {
  assert(actual != null && Math.abs(actual - expected) < 1e-9, message);
}

const defaults = defaultWatchlistGroups();
assert(defaults.growth === true, "growth starts on");
assert(defaults.valuation === true, "valuation starts on");
assert(defaults.profitability === true, "profitability starts on");
assert(defaults.balance === false, "balance sheet starts off");
assert(defaults.momentum === false, "momentum starts off");
assert(defaults.analyst === false, "analyst views start off");
assert(defaults.size === false, "size starts off");

const parsed = parseWatchlistGroups({
  groups: { growth: false, balance: true, unknown: true },
});
assert(parsed.growth === false, "saved growth toggle is kept");
assert(parsed.balance === true, "saved balance toggle is kept");
assert(parsed.valuation === true, "missing toggles stay on the default");
assert(parsed.size === false, "unknown keys do not turn size on");
assert(
  parseWatchlistGroups(null).profitability === true,
  "empty prefs use the defaults",
);

close(
  salesCagr([
    { value: 8 },
    { value: 4 },
    { value: 2 },
    { value: 1 },
  ]),
  1,
  "four annual points double three times, so the CAGR is 100%",
);
assert(
  salesCagr([{ value: 8 }, { value: 4 }, { value: 2 }]) == null,
  "three annual points are not a 3-year CAGR",
);
assert(
  salesCagr([
    { value: 8 },
    { value: 4 },
    { value: 2 },
    { value: null },
  ]) == null,
  "a missing starting sales figure is not zero",
);
assert(
  salesCagr([
    { value: 8 },
    { value: 4 },
    { value: 2 },
    { value: -1 },
  ]) == null,
  "negative starting sales do not produce a CAGR",
);
assert(
  salesCagr([
    { value: 8, date: "2024-12-31" },
    { value: 4, date: "2023-12-31" },
    { value: 2, date: "2022-12-31" },
    { value: 1, date: "2024-06-30" },
  ]) == null,
  "a span that is not about three years is not a 3-year CAGR",
);

close(
  quarterVsYearAgo([
    { value: 150 },
    { value: 10 },
    { value: 10 },
    { value: 10 },
    { value: 100 },
  ]),
  0.5,
  "the latest quarter is compared with the quarter a year earlier",
);
assert(
  quarterVsYearAgo([
    { value: 150 },
    { value: 10 },
    { value: 10 },
    { value: 100 },
  ]) == null,
  "four quarters are not enough for a year-ago comparison",
);
assert(
  quarterVsYearAgo([
    { value: 150 },
    { value: 10 },
    { value: 10 },
    { value: 10 },
    { value: 0 },
  ]) == null,
  "a zero year-ago quarter is missing, not infinite",
);

close(belowHighRatio(80, 100), -0.2, "price / 1-year high − 1");
assert(belowHighRatio(100, 100) === 0, "a price on the high is a real zero");
assert(belowHighRatio(null, 100) == null, "a missing price is not zero");
assert(belowHighRatio(80, 0) == null, "a zero high is not usable");
close(
  belowHighPercent({ assetType: "stock", price: 80, highestClose: 100 }),
  -20,
  "history high uses the same price / high − 1, in percent points",
);
assert(
  belowHighPercent({ assetType: "crypto", price: 80, highestClose: 100 }) == null,
  "crypto has no history-high figure",
);
assert(historyHighLabel(true) === "Below all-time high", "full history uses all-time");
assert(historyHighLabel(false) === "Below 6-year high", "a short history stays 6-year");
assert(
  belowHighColumnLabel([
    { percent: -10, fullHistory: true },
    { percent: -4, fullHistory: true },
  ]) === "Below all-time high",
  "the column is all-time only when every figure covers the full history",
);
assert(
  belowHighColumnLabel([
    { percent: -10, fullHistory: true },
    { percent: -4, fullHistory: false },
  ]) === "Below 6-year high",
  "one truncated history keeps the 6-year name",
);
const windowStart = "2020-01-01";
const windowMs = Date.parse(`${windowStart}T00:00:00.000Z`);
assert(
  historyCoversFullLife(windowMs + 46 * 24 * 60 * 60 * 1000, windowStart),
  "a series that starts well after the window covers the whole life",
);
assert(
  !historyCoversFullLife(windowMs, windowStart),
  "a series that starts on the window edge is truncated",
);

const higher = percentileRanks([1, 3, null], "higher");
assert(higher[0] === 0 && higher[1] === 100 && higher[2] == null, "higher is better ranks the larger number at 100");
const lower = percentileRanks([30, 10, 5], "lower");
assert(lower[0] === 0 && lower[1] === 50 && lower[2] === 100, "lower is better ranks the smaller multiple at 100");
const tied = percentileRanks([5, 5, 1], "higher");
assert(tied[0] === 75 && tied[1] === 75 && tied[2] === 0, "ties share the midpoint");

const scores = averageMatchScores({
  tickerCount: 3,
  criteria: [
    { direction: "higher", values: [1, 2, null] },
    { direction: "lower", values: [30, 10, 5] },
  ],
});
close(scores[0], 0, "worst on both criteria scores 0");
close(scores[1], 75, "middle ranks average to 75");
close(scores[2], 100, "a missing growth figure is left out, not scored as zero");

const tooFew = averageMatchScores({
  tickerCount: 2,
  criteria: [{ direction: "higher", values: [1, 9] }],
});
assert(tooFew[0] == null && tooFew[1] == null, "fewer than 3 tickers show no score");

const allMissing = averageMatchScores({
  tickerCount: 3,
  criteria: [{ direction: "higher", values: [null, null, 4] }],
});
assert(
  allMissing[0] == null && allMissing[1] == null && allMissing[2] == null,
  "one present value cannot be ranked, so nobody gets a zero",
);

const negativePe = assembleWatchlistCells({
  asset: "stock",
  price: 20,
  marketCap: 1_000,
  yearHigh: 25,
  priceAvg50: null,
  priceAvg200: null,
  ratios: { priceToEarningsRatioTTM: -8 },
  keyMetrics: null,
  growthRows: [],
  incomeAnnual: [],
  incomeQuarter: [],
  estimates: [],
  scores: null,
  street: null,
  quoteChange: null,
  highestClose: null,
});
assert(negativePe.pe.kind === "na" && negativePe.pe.value == null, "a negative earnings multiple is n/a");
assert(negativePe.ps.kind === "missing", "a missing multiple stays missing");

const lossYear = assembleWatchlistCells({
  asset: "stock",
  price: 20,
  marketCap: null,
  yearHigh: null,
  priceAvg50: null,
  priceAvg200: null,
  ratios: {},
  keyMetrics: null,
  growthRows: [],
  incomeAnnual: [{ date: "2025-12-31", revenue: 10, netIncome: -2 }],
  incomeQuarter: [],
  estimates: [],
  scores: null,
  street: null,
  quoteChange: null,
  highestClose: null,
});
assert(lossYear.pe.kind === "na", "negative earnings with no multiple still read as n/a");

const crypto = assembleWatchlistCells({
  asset: "crypto",
  price: 50,
  marketCap: 80,
  yearHigh: 100,
  priceAvg50: 40,
  priceAvg200: null,
  ratios: { priceToEarningsRatioTTM: 12, grossProfitMarginTTM: 0.4 },
  keyMetrics: { returnOnInvestedCapitalTTM: 0.2 },
  growthRows: [{ revenueGrowth: 0.1 }],
  incomeAnnual: [{ date: "2025-12-31", revenue: 10, netIncome: 2 }],
  incomeQuarter: [],
  estimates: [],
  scores: { altmanZScore: 3 },
  street: { consensus: { targetConsensus: 70 } },
  quoteChange: { "1M": 5 },
  highestClose: 90,
});
assert(crypto.pe.kind === "missing", "crypto fundamentals are a dash");
assert(crypto.grossMargin.kind === "missing", "crypto margins are a dash");
assert(crypto.altmanZ.kind === "missing", "crypto scores are a dash");
assert(crypto.belowHistoryHigh.kind === "missing", "crypto has no history high");
assert(crypto.marketCap.kind === "value" && crypto.marketCap.value === 80, "crypto can still show company size");
close(crypto.below1yHigh.value, -0.5, "crypto can still show the quote high");
close(crypto.perf1m.value, 0.05, "quote change percent points become a ratio");

console.log("watchlist compare unit tests passed");
