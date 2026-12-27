/**
 * TTM / MRQ / like-for-like forward growth math (no live FMP).
 *   npx tsx --tsconfig tsconfig.json scripts/test-growth-math-unit.mts
 */
import {
  fyYoyGrowth,
  likeForLikeForwardGrowth,
  mrqYoyGrowth,
  resolveTrailingGrowth,
  ttmFcfMargin,
  ttmYoyGrowth,
} from "../src/lib/market-data/warehouse/growth-math.ts";
import { buildFundamentalInputsFromPackage } from "../src/lib/market-data/warehouse/build-fundamentals.ts";
import { buildEstimateOutlook } from "../src/lib/market-data/warehouse/estimate-outlook.ts";

let failed = 0;
function assert(cond: boolean, msg: string) {
  if (!cond) {
    failed += 1;
    console.error(`FAIL ${msg}`);
  } else {
    console.log(`ok ${msg}`);
  }
}

function q(
  date: string,
  period: string,
  revenue: number,
  extra: Record<string, number> = {},
) {
  return { date, period, calendarYear: date.slice(0, 4), revenue, ...extra };
}

// NVDA-like: FY growth lags TTM because recent quarters accelerated.
const nvdaIncomeQ = [
  q("2026-10-26", "Q3", 57, { epsdiluted: 1.2, operatingIncome: 35, netIncome: 30, grossProfit: 42 }),
  q("2026-07-27", "Q2", 46, { epsdiluted: 1.0, operatingIncome: 28, netIncome: 24, grossProfit: 34 }),
  q("2026-04-27", "Q1", 44, { epsdiluted: 0.9, operatingIncome: 26, netIncome: 22, grossProfit: 32 }),
  q("2026-01-26", "Q4", 39, { epsdiluted: 0.8, operatingIncome: 23, netIncome: 20, grossProfit: 28 }),
  q("2025-10-27", "Q3", 35, { epsdiluted: 0.7, operatingIncome: 20, netIncome: 17, grossProfit: 25 }),
  q("2025-07-28", "Q2", 30, { epsdiluted: 0.6, operatingIncome: 16, netIncome: 14, grossProfit: 21 }),
  q("2025-04-28", "Q1", 26, { epsdiluted: 0.5, operatingIncome: 13, netIncome: 11, grossProfit: 18 }),
  q("2025-01-27", "Q4", 22, { epsdiluted: 0.4, operatingIncome: 11, netIncome: 9, grossProfit: 15 }),
];
const nvdaTtm = ttmYoyGrowth(nvdaIncomeQ, "revenue");
const nvdaFy = fyYoyGrowth(
  [
    { date: "2026-01-26", revenue: 130 },
    { date: "2025-01-27", revenue: 79 },
  ],
  "revenue",
);
assert(nvdaTtm != null && nvdaTtm > 0.6, "NVDA-like TTM YoY uses latest 8 quarters");
assert(nvdaFy != null && nvdaFy > 0.6, "FY YoY still computable");
assert(
  nvdaTtm != null && Math.abs(nvdaTtm - (186 - 113) / 113) < 1e-9,
  "TTM YoY is sum of latest 4 vs prior 4",
);

const tslaIncomeQ = [
  q("2026-09-30", "Q3", 28, { epsdiluted: 0.4 }),
  q("2026-06-30", "Q2", 25, { epsdiluted: 0.3 }),
  q("2026-03-31", "Q1", 22, { epsdiluted: 0.2 }),
  q("2025-12-31", "Q4", 26, { epsdiluted: 0.35 }),
  q("2025-09-30", "Q3", 25, { epsdiluted: 0.3 }),
  q("2025-06-30", "Q2", 25, { epsdiluted: 0.28 }),
  q("2025-03-31", "Q1", 21, { epsdiluted: 0.22 }),
  q("2024-12-31", "Q4", 25, { epsdiluted: 0.3 }),
];
const tslaTtm = ttmYoyGrowth(tslaIncomeQ, "revenue");
const tslaMrq = mrqYoyGrowth(tslaIncomeQ, "revenue");
const tslaFy = fyYoyGrowth(
  [
    { date: "2025-12-31", revenue: 96 },
    { date: "2024-12-31", revenue: 99 },
  ],
  "revenue",
);
assert(tslaFy != null && tslaFy < 0, "TSLA-like FY revenue can be down");
assert(tslaTtm != null && tslaTtm > 0, "TSLA-like TTM YoY can be up while FY is down");
assert(tslaMrq != null && tslaMrq > 0, "MRQ YoY shows the latest-quarter recovery");

const resolved = resolveTrailingGrowth({
  quarters: nvdaIncomeQ,
  annual: [
    { date: "2026-01-26", revenue: 130 },
    { date: "2025-01-27", revenue: 79 },
  ],
  packageGrowth: 0.655,
  keys: ["revenue"],
});
assert(resolved.period === "ttm", "quarterly history prefers TTM over FY package growth");
assert(resolved.value === nvdaTtm, "resolved TTM matches quarterly sums");

const fyFallback = resolveTrailingGrowth({
  quarters: nvdaIncomeQ.slice(0, 3),
  annual: [
    { date: "2026-01-26", revenue: 130 },
    { date: "2025-01-27", revenue: 79 },
  ],
  packageGrowth: 0.655,
  keys: ["revenue"],
});
assert(fyFallback.period === "fy", "short quarterly history falls back to FY");

const fy1VsFy = likeForLikeForwardGrowth(255, 130);
const fy1VsTtm = likeForLikeForwardGrowth(255, 186);
assert(fy1VsFy != null && fy1VsFy > 0.9, "FY1 vs last FY is like-for-like forward growth");
assert(
  fy1VsTtm != null && fy1VsFy != null && fy1VsFy > fy1VsTtm + 0.5,
  "FY1 vs TTM understates forward growth when TTM already ran ahead",
);

const outlook = buildEstimateOutlook(
  [
    {
      date: "2027-01-31",
      __period: "annual",
      revenueAvg: 255,
      epsAvg: 6,
    },
  ],
  {
    price: 180,
    trailingRevenue: 130,
    trailingEps: 3.2,
    asOf: new Date("2026-08-09"),
  },
);
assert(
  outlook.impliedRevenueGrowth != null &&
    Math.abs(outlook.impliedRevenueGrowth - (255 - 130) / 130) < 1e-9,
  "Forecast implied growth uses last FY actual, not TTM",
);

// RKLB-like FCF margin: last four quarters, not last FY.
const rklbIncomeQ = [
  q("2026-09-30", "Q3", 155),
  q("2026-06-30", "Q2", 145),
  q("2026-03-31", "Q1", 123),
  q("2025-12-31", "Q4", 180),
];
const rklbCashQ = [
  { date: "2026-09-30", freeCashFlow: -40, operatingCashFlow: -20, capitalExpenditure: -20 },
  { date: "2026-06-30", freeCashFlow: -55, operatingCashFlow: -30, capitalExpenditure: -25 },
  { date: "2026-03-31", freeCashFlow: -70, operatingCashFlow: -40, capitalExpenditure: -30 },
  { date: "2025-12-31", freeCashFlow: -58, operatingCashFlow: -35, capitalExpenditure: -23 },
];
const rklbMargin = ttmFcfMargin(rklbIncomeQ, rklbCashQ);
const rklbTtmFcf = -40 + -55 + -70 + -58;
const rklbTtmRev = 155 + 145 + 123 + 180;
assert(
  rklbMargin != null && Math.abs(rklbMargin - rklbTtmFcf / rklbTtmRev) < 1e-9,
  "TTM FCF margin uses last four quarters of cash flow and revenue",
);
assert(
  rklbMargin != null && Math.abs(rklbMargin - -0.535) > 0.05,
  "quarterly TTM FCF margin is not the stale FY-style -53.5% figure",
);

const built = buildFundamentalInputsFromPackage({
  profile: {
    marketCap: 1_000_000_000,
    sector: "Technology",
    sectorKey: "technology",
    industry: "Semiconductors",
    industryKey: "semiconductors",
  },
  price: 100,
  ratiosTtm: null,
  keyMetricsTtm: null,
  incomeTtm: [{ revenue: 130, epsdiluted: 3, netIncome: 40, operatingIncome: 50, grossProfit: 90 }],
  incomeQuarter: nvdaIncomeQ,
  incomeAnnual: [
    {
      date: "2026-01-26",
      revenue: 130,
      epsdiluted: 3,
      netIncome: 40,
      operatingIncome: 50,
      grossProfit: 90,
    },
    {
      date: "2025-01-27",
      revenue: 79,
      epsdiluted: 1.8,
      netIncome: 22,
      operatingIncome: 28,
      grossProfit: 50,
    },
  ],
  balanceTtm: [
    {
      totalDebt: 10,
      cashAndCashEquivalents: 20,
      totalStockholdersEquity: 50,
      totalAssets: 80,
      totalCurrentAssets: 30,
      totalCurrentLiabilities: 10,
    },
  ],
  balanceAnnual: [
    {
      date: "2026-01-26",
      totalDebt: 10,
      cashAndCashEquivalents: 20,
      totalStockholdersEquity: 50,
      totalEquity: 50,
      totalAssets: 80,
      totalCurrentAssets: 30,
      totalCurrentLiabilities: 10,
    },
    {
      date: "2025-01-27",
      totalDebt: 12,
      cashAndCashEquivalents: 16,
      totalStockholdersEquity: 42,
      totalEquity: 42,
      totalAssets: 70,
      totalCurrentAssets: 26,
      totalCurrentLiabilities: 11,
    },
  ],
  balanceQuarter: [
    {
      date: "2026-10-26",
      totalDebt: 10,
      cashAndCashEquivalents: 20,
      cashAndShortTermInvestments: 22,
      totalStockholdersEquity: 50,
      totalEquity: 50,
      totalAssets: 80,
      totalCurrentAssets: 30,
      totalCurrentLiabilities: 10,
    },
  ],
  cashflowTtm: [{ freeCashFlow: 20, operatingCashFlow: 30, capitalExpenditure: -10 }],
  cashflowQuarter: nvdaIncomeQ.map((row, i) => ({
    date: row.date,
    freeCashFlow: 8 - i * 0.2,
    operatingCashFlow: 12,
    capitalExpenditure: -4,
  })),
  cashflowAnnual: [
    { date: "2026-01-26", freeCashFlow: 20, operatingCashFlow: 30, capitalExpenditure: -10 },
    { date: "2025-01-27", freeCashFlow: 12, operatingCashFlow: 20, capitalExpenditure: -8 },
  ],
  scores: null,
  estimates: [
    {
      date: "2027-01-31",
      __period: "annual",
      revenueAvg: 255,
      epsAvg: 6,
    },
  ],
  growth: [{ revenueGrowth: 0.655, freeCashFlowGrowth: 0.737 }],
});

assert(built.growthPeriod === "ttm", "package growth period is tagged TTM when 8 quarters exist");
assert(
  built.revenueGrowth != null && Math.abs(built.revenueGrowth - (nvdaTtm ?? 0)) < 1e-9,
  "build-fundamentals uses TTM YoY instead of FY package growth",
);
assert(built.revenueGrowthMrq != null, "MRQ YoY is surfaced on fundamentals");
assert(
  built.revenueEstimateGrowth != null &&
    Math.abs(built.revenueEstimateGrowth - (255 - 130) / 130) < 1e-9,
  "forward growth is FY1 vs last completed FY",
);
assert(
  built.fcfMargin != null && built.fcfMargin > 0,
  "TTM FCF margin follows quarterly cash-flow sums",
);

if (failed) {
  console.error(`\n${failed} assertion(s) failed`);
  process.exit(1);
}
console.log("\nall growth math unit checks passed");
