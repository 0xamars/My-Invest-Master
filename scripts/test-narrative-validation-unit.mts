/**
 * Post-generation sign / valuation / contradiction checks.
 *   npx tsx --tsconfig tsconfig.json scripts/test-narrative-validation-unit.mts
 */
import {
  hasSignOrValuationContradiction,
  isJargonHeavy,
  isOutlookShallow,
  isSummaryShallow,
  narrativeHardFailureReasons,
  narrativeRewriteReasons,
  narrativeStyleReasons,
  pickNarrativeDraft,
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

assert(NARRATIVE_PROMPT_VERSION.startsWith("v27"), "prompt version bumped so old cache keys miss");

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

const nvdaPass = bundle(
  "NVIDIA still sells the chips behind the current AI build-out, led by Data Center.",
  {
    summaryBullets: [
      "NVIDIA still sells the chips behind the current AI build-out, led by Data Center.",
      "Trailing sales grew 93.0% and margins stayed high.",
      "Operating cash flow and free cash flow are both positive.",
      "Watch whether Data Center demand stays this strong.",
    ],
    futureOutlook: {
      opportunities: [
        { title: "Data Center GPUs", body: "Accelerator demand can stay strong if cloud buyers keep building clusters." },
        { title: "Gaming second engine", body: "Gaming is smaller than Data Center and only matters if the cycle holds." },
      ],
      risks: [
        { title: "Cloud buyer pause", body: "A handful of large cloud buyers can slow orders and hit growth." },
        { title: "Rival accelerators", body: "Custom chips and merchant rivals can take sockets on price or power." },
      ],
    },
  },
);
const nvdaPassCtx = ctx(facts({ revenueGrowthTtm: 0.93 }));

assert(
  narrativeHardFailureReasons(nvdaPass, nvdaPassCtx).length === 0,
  "realistic NVDA bundle has zero hard consistency failures",
);

const tradeAdvice = {
  ...nvdaPass,
  summary: "NVIDIA still sells Data Center chips. This is a good time to buy.",
  summaryBullets: [
    "NVIDIA still sells Data Center chips.",
    "This is a good time to buy.",
    "Trailing sales grew 93.0% and margins stayed high.",
    "Watch whether Data Center demand stays this strong.",
  ],
};
assert(
  narrativeHardFailureReasons(tradeAdvice, nvdaPassCtx).includes("trade_advice"),
  "trade_advice remains a hard consistency failure",
);

const invented = {
  ...nvdaPass,
  summary:
    "NVIDIA still sells Data Center chips. Insiders showed 12 open-market sales last quarter.",
  summaryBullets: [
    "NVIDIA still sells Data Center chips.",
    "Insiders showed 12 open-market sales last quarter.",
    "Trailing sales grew 93.0% and margins stayed high.",
    "Watch whether Data Center demand stays this strong.",
  ],
};
assert(
  narrativeHardFailureReasons(invented, nvdaPassCtx).includes("unlisted_events"),
  "unlisted_events remains a hard consistency failure",
);

const signFailCtx = ctx(
  facts({
    netMargin: -0.2,
    operatingMargin: -0.15,
    freeCashFlow: -50,
    trailingPe: null,
    cashClass: "cash_burner",
    companyKind: "unprofitable",
  }),
  "unprofitable",
);
const signFail = bundle(
  "NVIDIA is unprofitable. The stock looks rich on current earnings and cash flow.",
  {
    fundamentalOverview: "NVIDIA is unprofitable, with operating losses.",
    summaryBullets: [
      "NVIDIA is unprofitable, with operating losses.",
      "The stock looks rich on current earnings and cash flow.",
      "Cash conversion is the watch item.",
      "Data Center demand still has to hold.",
    ],
    futureOutlook: nvdaPass.futureOutlook,
  },
);
assert(
  narrativeHardFailureReasons(signFail, signFailCtx).some((r) =>
    r === "rich_on_negative_earnings" || r === "sign_or_valuation_contradiction",
  ),
  "sign_or_valuation_contradiction remains a hard consistency failure",
);

const jargonOnly = {
  ...nvdaPass,
  summary:
    "NVIDIA still sells Data Center chips and the cash-compounder story is intact.",
  summaryBullets: [
    "NVIDIA still sells Data Center chips and the cash-compounder story is intact.",
    "Trailing sales grew 93.0% and margins stayed high.",
    "Operating cash flow and free cash flow are both positive.",
    "Watch whether Data Center demand stays this strong.",
  ],
};
assert(
  narrativeHardFailureReasons(jargonOnly, nvdaPassCtx).length === 0,
  "jargon_heavy alone is not a hard consistency failure",
);
assert(
  narrativeStyleReasons(jargonOnly, nvdaPassCtx).includes("jargon_heavy"),
  "jargon_heavy remains a style rewrite reason",
);
assert(
  narrativeRewriteReasons(jargonOnly, nvdaPassCtx).includes("jargon_heavy"),
  "style reasons still trigger the targeted rewrite list",
);

const shallowOutlook = {
  ...nvdaPass,
  futureOutlook: {
    opportunities: [
      { title: "Core demand", body: "The main products still have to win repeat demand." },
    ],
    risks: [{ title: "Competition", body: "Rivals can take share on price." }],
  },
};
assert(
  narrativeHardFailureReasons(shallowOutlook, nvdaPassCtx).length === 0,
  "outlook_shallow alone is not a hard consistency failure",
);
assert(
  narrativeStyleReasons(shallowOutlook, nvdaPassCtx).includes("outlook_shallow"),
  "outlook_shallow remains a style rewrite reason",
);

const recitationOnly = {
  ...nvdaPass,
  summary:
    "NVIDIA Data Center 12.1 13.2 14.3 15.4 16.5 17.6 18.7 19.8 still leads the AI build-out.",
  summaryBullets: [
    "NVIDIA Data Center 12.1 13.2 14.3 15.4 16.5 17.6 18.7 19.8 still leads the AI build-out.",
    "Trailing sales grew 93.0% and margins stayed high.",
    "Operating cash flow and free cash flow are both positive.",
    "Watch whether Data Center demand stays this strong.",
  ],
};
assert(
  narrativeHardFailureReasons(recitationOnly, nvdaPassCtx).length === 0,
  "recitation_heavy alone is not a hard consistency failure",
);
assert(
  narrativeStyleReasons(recitationOnly, nvdaPassCtx).includes("recitation_heavy"),
  "recitation_heavy remains a style rewrite reason",
);

assert(
  pickNarrativeDraft(tradeAdvice, nvdaPass, nvdaPassCtx) === nvdaPass,
  "retry wins when only the first draft has a hard failure",
);
assert(
  pickNarrativeDraft(nvdaPass, jargonOnly, nvdaPassCtx) === nvdaPass,
  "among two hard-passing drafts, fewer style reasons wins",
);
assert(
  pickNarrativeDraft(jargonOnly, nvdaPass, nvdaPassCtx) === nvdaPass,
  "a cleaner retry replaces a hard-passing but jargon-heavy first draft",
);

assert(
  !isJargonHeavy({
    ...nvdaPass,
    summary:
      "NVIDIA EV/Sales, EPS, FCF, FY1, YoY, MRQ, capex, gross margin, operating margin, EBITDA, SBC, diluted shares, runway, and a rich multiple stay plain.",
  }),
  "plain finance terms from the prompt and fact sheet are not jargon-heavy",
);
assert(
  isJargonHeavy({
    ...nvdaPass,
    summary: "NVIDIA still screens as a cash-compounder with embedded expectations.",
  }),
  "sell-side filler still counts as jargon-heavy",
);

assert(
  !isOutlookShallow(
    {
      ...nvdaPass,
      futureOutlook: {
        opportunities: [
          { title: "AWS cloud demand", body: "Amazon Web Services can keep growing if enterprise spend stays strong." },
          { title: "Retail mix", body: "Online stores still have to win repeat demand if fulfillment costs hold." },
        ],
        risks: [
          { title: "Capex vs cash", body: "Heavy capex can keep free cash flow weak even with strong operating cash." },
          { title: "Regulators", body: "Regulators can slow a product launch even if retail demand holds." },
        ],
      },
    },
    {
      symbol: "AMZN",
      name: "Amazon.com, Inc.",
      industry: "Specialty Retail",
      description: "Amazon retail and AWS cloud.",
      sector: "Consumer Cyclical",
    },
  ),
  "AMZN Amazon Web Services / retail outlook with bare regulators is not shallow",
);

if (failed) {
  console.error(`\n${failed} assertion(s) failed`);
  process.exit(1);
}
console.log("\nall narrative validation unit checks passed");
