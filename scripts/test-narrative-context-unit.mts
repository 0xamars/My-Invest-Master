/**
 * Server-side narrative fact builder (no live FMP).
 *   npx tsx --tsconfig tsconfig.json scripts/test-narrative-context-unit.mts
 */
import {
  buildDatedFacts,
  classifyCashFlow,
  rankSegments,
  shareCountDilutionYoy,
} from "../src/lib/analysis/narrative/server-facts.ts";
import { toNarrativePromptSnapshot, buildNarrativeContext } from "../src/lib/analysis/narrative/context.ts";
import { readFileSync } from "node:fs";
import { join } from "node:path";

let failed = 0;
function assert(cond: boolean, msg: string) {
  if (!cond) {
    failed += 1;
    console.error(`FAIL ${msg}`);
  } else {
    console.log(`ok ${msg}`);
  }
}

const nvdaSegments = rankSegments(
  [
    {
      date: "2026-01-26",
      data: {
        "Data Center": 115_000_000_000,
        Gaming: 11_000_000_000,
        "Professional Visualization": 2_000_000_000,
        Automotive: 1_700_000_000,
      },
    },
  ],
  "product",
);
assert(nvdaSegments[0]?.name === "Data Center", "NVDA segments rank Data Center first");
assert(
  !nvdaSegments.some((s) => s.name === "Automotive"),
  "tiny segments below the materiality floor are dropped",
);

const amznSegments = rankSegments(
  [
    {
      data: {
        "Online stores": 250,
        AWS: 110,
        Advertising: 56,
        Devices: 8,
      },
    },
  ],
  "product",
  0.05,
);
assert(
  amznSegments.some((s) => s.name === "AWS") &&
    amznSegments.some((s) => s.name === "Advertising"),
  "AMZN ranking keeps AWS and Advertising",
);

assert(
  classifyCashFlow({
    operatingCashFlow: 168.3,
    capitalExpenditure: -215.2,
    freeCashFlow: -46.9,
    netIncome: 60,
  }) === "heavy_capex_generator",
  "AMZN-like positive OCF and larger capex is a heavy-capex generator",
);
assert(
  classifyCashFlow({
    operatingCashFlow: -80,
    capitalExpenditure: -20,
    freeCashFlow: -100,
    netIncome: -90,
  }) === "cash_burner",
  "RKLB-like negative OCF is a cash burner",
);

const dilution = shareCountDilutionYoy(
  [
    { weightedAverageShsOutDil: 120 },
    { weightedAverageShsOutDil: 118 },
    { weightedAverageShsOutDil: 116 },
    { weightedAverageShsOutDil: 114 },
    { weightedAverageShsOutDil: 100 },
  ],
  [],
);
assert(dilution != null && Math.abs(dilution - 0.2) < 1e-9, "YoY dilution uses latest vs year-ago quarter");

const facts = buildDatedFacts({
  currency: "CAD",
  updatedAt: "2026-12-27T12:00:00.000Z",
  industry: "Aerospace & Defense",
  sector: "Industrials",
  price: 20,
  week52High: 25,
  incomeQuarter: [
    { date: "2026-09-30", period: "Q3", calendarYear: "2026", revenue: 155, grossProfit: 50, operatingIncome: -20, netIncome: -30, epsdiluted: -0.1, weightedAverageShsOutDil: 120 },
    { date: "2026-06-30", period: "Q2", calendarYear: "2026", revenue: 145, grossProfit: 46, operatingIncome: -18, netIncome: -28, epsdiluted: -0.1, weightedAverageShsOutDil: 118 },
    { date: "2026-03-31", period: "Q1", calendarYear: "2026", revenue: 123, grossProfit: 40, operatingIncome: -16, netIncome: -25, epsdiluted: -0.09, weightedAverageShsOutDil: 116 },
    { date: "2025-12-31", period: "Q4", calendarYear: "2025", revenue: 180, grossProfit: 55, operatingIncome: -10, netIncome: -20, epsdiluted: -0.08, weightedAverageShsOutDil: 114 },
    { date: "2025-09-30", period: "Q3", calendarYear: "2025", revenue: 104, grossProfit: 30, operatingIncome: -22, netIncome: -32, epsdiluted: -0.12, weightedAverageShsOutDil: 100 },
    { date: "2025-06-30", period: "Q2", calendarYear: "2025", revenue: 106, grossProfit: 31, operatingIncome: -21, netIncome: -30, epsdiluted: -0.11, weightedAverageShsOutDil: 98 },
    { date: "2025-03-31", period: "Q1", calendarYear: "2025", revenue: 92, grossProfit: 27, operatingIncome: -19, netIncome: -28, epsdiluted: -0.1, weightedAverageShsOutDil: 96 },
    { date: "2024-12-31", period: "Q4", calendarYear: "2024", revenue: 132, grossProfit: 38, operatingIncome: -15, netIncome: -24, epsdiluted: -0.09, weightedAverageShsOutDil: 94 },
  ],
  incomeAnnual: [
    { date: "2025-12-31", revenue: 436, epsdiluted: -0.4, netIncome: -105, operatingIncome: -70, grossProfit: 140 },
    { date: "2024-12-31", revenue: 348, epsdiluted: -0.5, netIncome: -120, operatingIncome: -80, grossProfit: 110 },
  ],
  cashflowQuarter: [
    { freeCashFlow: -40, operatingCashFlow: -20, capitalExpenditure: -20 },
    { freeCashFlow: -55, operatingCashFlow: -30, capitalExpenditure: -25 },
    { freeCashFlow: -70, operatingCashFlow: -40, capitalExpenditure: -30 },
    { freeCashFlow: -58, operatingCashFlow: -35, capitalExpenditure: -23 },
    { freeCashFlow: -30, operatingCashFlow: -15, capitalExpenditure: -15 },
    { freeCashFlow: -28, operatingCashFlow: -14, capitalExpenditure: -14 },
    { freeCashFlow: -25, operatingCashFlow: -12, capitalExpenditure: -13 },
    { freeCashFlow: -22, operatingCashFlow: -10, capitalExpenditure: -12 },
  ],
  cashflowAnnual: [{ freeCashFlow: -180, operatingCashFlow: -90, capitalExpenditure: -90 }],
  balanceQuarter: [
    { cashAndShortTermInvestments: 520, totalDebt: 40 },
  ],
  fundamentals: {
    trailingPE: null,
    priceToSales: 18,
    revenueEstimateGrowth: 0.25,
    totalCash: 520,
    totalDebt: 40,
  },
  fy1Revenue: 545,
  productSegments: [{ data: { "Launch services": 280, "Space systems": 156 } }],
  earningsRows: [{ date: "2027-02-20" }, { date: "2026-11-10" }],
});

assert(facts.currency === "CAD", "currency is preserved");
assert(facts.dataThrough === "Q3 2026", "data-through label uses latest quarter");
assert(facts.periodLabel?.includes("Data through Q3 2026") === true, "period label is dated");
assert(facts.cashClass === "cash_burner", "loss-maker cash class is burner");
assert(facts.companyKind === "unprofitable", "negative margins mark unprofitable");
assert(facts.runwayYears != null && facts.runwayYears > 1, "runway uses cash over burn");
assert(facts.shareCountDilutionYoy != null && facts.shareCountDilutionYoy > 0.1, "dilution is computed");
assert(facts.nextEarningsDate === "2027-02-20", "next earnings date is the nearest future print");
assert(facts.segments[0]?.name === "Launch services", "product segments stay ranked");
assert(
  facts.forwardRevenueGrowth != null &&
    Math.abs(facts.forwardRevenueGrowth - (545 - 436) / 436) < 1e-9,
  "forward growth is FY vs FY",
);

const amznFacts = buildDatedFacts({
  currency: "USD",
  industry: "Internet Retail",
  incomeQuarter: [],
  incomeAnnual: [{ revenue: 600, netIncome: 50, operatingIncome: 70, grossProfit: 280 }],
  cashflowQuarter: [],
  cashflowAnnual: [
    { operatingCashFlow: 168.3, capitalExpenditure: -215.2, freeCashFlow: -46.9 },
  ],
  balanceQuarter: [{ cashAndShortTermInvestments: 80, totalDebt: 50 }],
  fundamentals: {
    operatingCashflow: 168.3,
    capitalExpenditure: -215.2,
    freeCashflow: -46.9,
    profitMargins: 0.08,
    operatingMargins: 0.11,
  },
});
assert(
  amznFacts.cashClass === "heavy_capex_generator",
  "positive OCF with larger capex is not classified as a cash burner",
);
assert(
  amznFacts.runwayYears == null,
  "positive operating cash does not invent a cash-burn runway from negative FCF",
);
assert(amznFacts.revenue === 600, "dated facts keep trailing/annual revenue for scale guards");
assert(
  facts.cashAndShortTermInvestments === 520,
  "RKLB-like cash figure is kept when the balance sheet has it",
);
assert(
  facts.shareCountDilutionYoy != null && facts.shareCountDilutionYoy > 0.1,
  "RKLB-like dilution percent is kept when share counts exist",
);

const route = readFileSync(
  join(process.cwd(), "src/app/api/analysis/narrative/route.ts"),
  "utf8",
);
assert(route.includes("buildServerNarrativeContext"), "narrative route builds context server-side");
assert(!route.includes("isContext(body.context)"), "narrative route no longer trusts browser context");
assert(route.includes("fmpDisplayDeniedResponse"), "narrative route keeps FMP display gating");
assert(route.includes("requireAssistantAuth"), "narrative route keeps auth");

const serverCtx = readFileSync(
  join(process.cwd(), "src/lib/analysis/narrative/server-context.ts"),
  "utf8",
);
assert(
  serverCtx.includes("datedFacts,") && serverCtx.includes("buildNarrativeContext"),
  "server context builds dated facts before narrative copy language",
);
assert(
  serverCtx.includes("narrativeRecentEvents"),
  "server narrative context drops routine insider sale-count events",
);

const generateSrc = readFileSync(
  join(process.cwd(), "src/lib/analysis/narrative/generate.ts"),
  "utf8",
);
assert(
  generateSrc.includes("narrativeRetrySystem(firstReasons)"),
  "validation retry receives the named failure reasons",
);
assert(
  generateSrc.includes("validation:${stage}:${ctx.symbol}"),
  "server logs the named validation rule and ticker",
);

const hook = readFileSync(
  join(process.cwd(), "src/hooks/use-analysis-narrative.ts"),
  "utf8",
);
assert(hook.includes("JSON.stringify({ symbol })"), "client posts only the symbol");
assert(!hook.includes("buildNarrativeContext"), "client no longer builds narrative context");

// Snapshot wiring: packageFacts + datedFacts must reach the model.
const dummyRating = {
  score: 70,
  confidence: "High",
  label: "Favorable",
  technical: {
    score: 60,
    notes: [],
    fib: { zone: "yellow", zoneLabel: "FAIR", relative: { statusLabel: null } },
    h4: { available: false, heatLabel: null },
    daily: { available: false, heatLabel: null },
    weekly: { available: false, heatLabel: null },
  },
  fundamental: {
    score: 72,
    notes: [],
    classification: {
      sector: "Technology",
      industry: "Semiconductors",
      businessModel: "industry_peer",
      businessModelLabel: "Peer",
      growthProfileLabel: "Growth",
      fundamentalPeriod: "ttm",
      industryKey: "semiconductors",
      sectorKey: "technology",
    },
    pillars: [],
    nonOperatingVehicle: null,
  },
} as never;

const ctx = buildNarrativeContext({
  symbol: "NVDA",
  name: "NVIDIA",
  rating: dummyRating,
  datedFacts: facts,
});
const snap = toNarrativePromptSnapshot(ctx);
assert(Array.isArray(snap.packageFacts), "prompt snapshot includes packageFacts");
assert(snap.datedFacts != null, "prompt snapshot includes datedFacts");

if (failed) {
  console.error(`\n${failed} assertion(s) failed`);
  process.exit(1);
}
console.log("\nall narrative context unit checks passed");
