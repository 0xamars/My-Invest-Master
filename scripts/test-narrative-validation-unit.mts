/**
 * Post-generation sign / valuation / contradiction checks.
 *   npx tsx --tsconfig tsconfig.json scripts/test-narrative-validation-unit.mts
 */
import {
  hasSignOrValuationContradiction,
  isSummaryShallow,
} from "../src/lib/analysis/narrative/parse.ts";
import type {
  AnalysisNarrativeBundle,
  NarrativeContext,
  NarrativeDatedFacts,
} from "../src/lib/analysis/narrative/types.ts";
import { NARRATIVE_PROMPT_VERSION } from "../src/lib/ai/prompts/narrative-bundle.ts";

let failed = 0;
function assert(cond: boolean, msg: string) {
  if (!cond) {
    failed += 1;
    console.error(`FAIL ${msg}`);
  } else {
    console.log(`ok ${msg}`);
  }
}

function bundle(summary: string, extra: Partial<AnalysisNarrativeBundle> = {}): AnalysisNarrativeBundle {
  return {
    fundamentalOverview: extra.fundamentalOverview ?? "Profits and growth are the story.",
    pillars: {
      financialStrength: "Balance sheet is adequate.",
      profitability: "Margins are mixed.",
      growth: "Growth is the main driver.",
      valuation: "Valuation depends on the facts.",
    },
    technicalOverview: "Price is near its recent range.",
    technical: { priceZone: "Near fair.", meanExtension: "Near its average." },
    futureOutlook: extra.futureOutlook ?? {
      opportunities: [{ title: "Core demand", body: "The main products still have to win repeat demand." }],
      risks: [{ title: "Competition", body: "Rivals can take share on price." }],
    },
    summary,
    summaryBullets: extra.summaryBullets ?? [
      summary,
      "Growth and margins are the operating story.",
      "Cash generation depends on capex.",
      "Watch the next product cycle.",
    ],
  };
}

function facts(partial: Partial<NarrativeDatedFacts>): NarrativeDatedFacts {
  return {
    currency: "USD",
    dataThrough: "Q3 2026",
    updatedAt: "2026-12-27",
    periodLabel: "Data through Q3 2026 · Updated Dec 27",
    growthPeriod: "ttm",
    revenueGrowthTtm: 0.93,
    revenueGrowthMrq: 0.62,
    earningsGrowthTtm: 0.8,
    earningsGrowthMrq: 0.5,
    fcfGrowthTtm: 0.4,
    fcfGrowthMrq: 0.2,
    forwardRevenueGrowth: 0.96,
    forwardEpsGrowth: 0.7,
    grossMargin: 0.75,
    operatingMargin: 0.62,
    netMargin: 0.55,
    priorGrossMargin: 0.73,
    priorOperatingMargin: 0.6,
    priorNetMargin: 0.53,
    operatingCashFlow: 80,
    capitalExpenditure: -10,
    freeCashFlow: 70,
    cashClass: "converting",
    revenue: 100,
    trailingPe: 15,
    forwardPe: 14,
    priceToSales: 12,
    evToSales: 12,
    pctOff52wHigh: -0.08,
    cashAndShortTermInvestments: 40,
    totalDebt: 10,
    shareCountDilutionYoy: 0.01,
    runwayYears: null,
    nextEarningsDate: "2027-02-20",
    segments: [{ name: "Data Center", revenue: 100, share: 0.88, kind: "product" }],
    companyKind: "standard",
    ...partial,
  };
}

function ctx(dated: NarrativeDatedFacts, earnings: NarrativeContext["copyLanguage"]["earnings"] = "profitable"): NarrativeContext {
  return {
    symbol: "NVDA",
    name: "NVIDIA",
    sector: "Technology",
    industry: "Semiconductors",
    description: "GPUs and accelerated computing.",
    path: null,
    capitalOverlay: null,
    vehicle: null,
    period: "ttm",
    confidence: "High",
    scores: {
      overall: 80,
      fundamental: 82,
      technical: 70,
      financialStrength: 85,
      profitability: 90,
      growth: 92,
      valuation: 55,
    },
    display10: {
      overall: "8.0",
      fundamental: "8.2",
      technical: "7.0",
      financialStrength: "8.5",
      profitability: "9.0",
      growth: "9.2",
      valuation: "5.5",
    },
    pillarMetrics: {
      financialStrength: [],
      profitability: [],
      growth: [],
      valuation: [],
    },
    packageFacts: [],
    technical: {
      zone: "yellow",
      zoneLabel: "FAIR",
      relativeLabel: null,
      nearLabel: null,
      mediumLabel: null,
      longLabel: null,
    },
    notes: [],
    recentEvents: [],
    sbcBurden: null,
    valuationLanguage: { basis: "includes_forward" },
    streetTarget: null,
    copyLanguage: {
      earnings,
      cash: dated.cashClass === "heavy_capex_generator" ? "heavy_capex" : dated.cashClass === "cash_burner" ? "burning" : "converting",
      margins: "strong",
      growth: "elite",
      balanceSheet: "fortress",
      valuationConstraint: "not_the_story",
    },
    datedFacts: dated,
  };
}

assert(NARRATIVE_PROMPT_VERSION.startsWith("v26"), "prompt version bumped so old cache keys miss");

assert(
  hasSignOrValuationContradiction(
    bundle("The stock looks rich on current earnings and cash flow."),
    ctx(
      facts({
        netMargin: -0.2,
        operatingMargin: -0.15,
        freeCashFlow: -50,
        trailingPe: null,
        cashClass: "cash_burner",
        companyKind: "unprofitable",
      }),
      "unprofitable",
    ),
  ),
  "negative earnings/FCF cannot be called rich on earnings",
);

assert(
  hasSignOrValuationContradiction(
    bundle("Gross margin fell even as demand stayed strong."),
    ctx(facts({ grossMargin: 0.193, priorGrossMargin: 0.176 })),
  ),
  "cannot say gross margin fell when it rose",
);

assert(
  hasSignOrValuationContradiction(
    bundle("The company is still burning cash after a heavy build-out."),
    ctx(
      facts({
        operatingCashFlow: 168.3,
        capitalExpenditure: -215.2,
        freeCashFlow: -46.9,
        cashClass: "heavy_capex_generator",
        netMargin: 0.08,
      }),
    ),
  ),
  "positive-OCF capex investment cannot be called cash burn",
);

assert(
  hasSignOrValuationContradiction(
    bundle("At 15x earnings the stock already prices a lot of expected success."),
    ctx(facts({ trailingPe: 15, revenueGrowthTtm: 0.93 })),
  ),
  "mid-teens PE with very fast growth cannot be called priced for success",
);

assert(
  hasSignOrValuationContradiction(
    bundle("Revenue grew 12.0% and the setup looks fine."),
    ctx(facts({ revenueGrowthTtm: 0.933 })),
  ),
  "ungrounded percents that are not in dated facts fail validation",
);

assert(
  !hasSignOrValuationContradiction(
    bundle("Revenue grew 93.3% while Data Center stayed the main engine."),
    ctx(facts({ revenueGrowthTtm: 0.933 })),
  ),
  "grounded TTM growth percents pass validation",
);

assert(
  !isSummaryShallow(
    bundle("A fast grower with high margins.", {
      summaryBullets: [
        "NVIDIA still sells the chips behind the current AI build-out.",
        "Trailing growth is very fast and margins stayed high.",
        "Cash conversion remains healthy.",
        "Watch whether data-center demand stays this strong.",
      ],
    }),
  ),
  "summary no longer requires a technical stretch sentence",
);

if (failed) {
  console.error(`\n${failed} assertion(s) failed`);
  process.exit(1);
}
console.log("\nall narrative validation unit checks passed");
