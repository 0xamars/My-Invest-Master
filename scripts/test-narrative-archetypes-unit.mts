/**
 * Live-QA archetypes: NVDA, TSLA, AMZN, RKLB narrative consistency.
 *   npx tsx --tsconfig tsconfig.json scripts/test-narrative-archetypes-unit.mts
 */
import { classifyCapitalProfile } from "../src/lib/analysis/rating/industry-model.ts";
import { pillarTakeaway } from "../src/lib/analysis/fundamental-copy.ts";
import {
  claimsCashBurn,
  hasSignOrValuationContradiction,
  isJargonHeavy,
  isOutlookShallow,
  isRecitationHeavy,
  narrativeHardFailureReasons,
  narrativeRewriteReasons,
  narrativeStyleReasons,
} from "../src/lib/analysis/narrative/parse.ts";
import {
  inferOutlookBusinessType,
} from "../src/lib/analysis/narrative/outlook-lock.ts";
import { buildFallbackOutlook } from "../src/lib/analysis/narrative/outlook-fallback.ts";
import { ensureOutlookCoverage } from "../src/lib/analysis/narrative/outlook-coverage.ts";
import { toNarrativePromptSnapshot, buildNarrativeContext } from "../src/lib/analysis/narrative/context.ts";
import {
  isRoutineInsiderCountEvent,
  narrativeRecentEvents,
} from "../src/lib/analysis/narrative/server-facts.ts";
import { NARRATIVE_PROMPT_VERSION } from "../src/lib/ai/prompts/narrative-bundle.ts";
import type {
  AnalysisNarrativeBundle,
  NarrativeContext,
  NarrativeDatedFacts,
} from "../src/lib/analysis/narrative/types.ts";
import type { FundamentalResult, PillarScore } from "../src/lib/analysis/rating/types.ts";

let failed = 0;
function assert(cond: boolean, msg: string) {
  if (!cond) {
    failed += 1;
    console.error(`FAIL ${msg}`);
  } else {
    console.log(`ok ${msg}`);
  }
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
    revenue: 120_000_000_000,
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

function bundle(
  summary: string,
  extra: Partial<AnalysisNarrativeBundle> = {},
): AnalysisNarrativeBundle {
  return {
    fundamentalOverview:
      extra.fundamentalOverview ?? "Profits, growth, and cash are the story.",
    pillars: extra.pillars ?? {
      financialStrength: "Balance sheet is adequate.",
      profitability: "Margins are mixed.",
      growth: "Growth is the main driver.",
      valuation: "Valuation depends on the facts.",
    },
    technicalOverview: "Price is near its recent range.",
    technical: { priceZone: "Near fair.", meanExtension: "Near its average." },
    futureOutlook: extra.futureOutlook ?? {
      opportunities: [
        { title: "Core demand", body: "The main products still have to win repeat demand." },
      ],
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

function ctx(
  partial: Partial<NarrativeContext> & { datedFacts: NarrativeDatedFacts },
): NarrativeContext {
  return {
    symbol: "NVDA",
    name: "NVIDIA",
    sector: "Technology",
    industry: "Semiconductors",
    description: "GPUs and accelerated computing.",
    path: null,
    capitalOverlay: "industry_peer",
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
      earnings: "profitable",
      cash: "converting",
      margins: "strong",
      growth: "elite",
      balanceSheet: "fortress",
      valuationConstraint: "not_the_story",
    },
    ...partial,
  };
}

function fsPillar(metrics: PillarScore["metrics"], score = 62): PillarScore {
  return {
    id: "financial_strength",
    label: "Financial Strength",
    score,
    metrics,
    metricsUsed: metrics.length,
    metricsAvailable: metrics.length,
  };
}

function fundamentalStub(
  industry: string,
  soft: boolean,
): FundamentalResult {
  return {
    available: true,
    score: 70,
    version: "v1.2",
    pillars: [],
    outlook: {
      company: "Neutral",
      industry: "Neutral",
      adjustment: 0,
      reason: "stub",
    },
    classification: {
      businessModel: "industry_peer",
      businessModelLabel: "Peer",
      industry,
      industryKey: industry.toLowerCase(),
      sector: "Consumer Cyclical",
      sectorKey: "consumer-cyclical",
      growthProfile: "reinvesting_growth_compounder",
      growthProfileLabel: "Reinvesting",
      criticalFlags: [],
      reinvestmentSoftWeighting: soft,
      fundamentalPeriod: "ttm",
      periodSelectionReason: null,
      ttmSource: "constructed",
    },
    notes: [],
    peerContext: {
      basis: "none",
      label: "None",
      peerCount: 0,
      industryKey: null,
      industry,
      sectorKey: null,
      sector: null,
    },
  } as FundamentalResult;
}

// --- NVDA: high growth, positive OCF & FCF, Data Center first ---
const nvdaFacts = facts({
  segments: [
    { name: "Data Center", revenue: 115, share: 0.88, kind: "product" },
    { name: "Gaming", revenue: 11, share: 0.08, kind: "product" },
  ],
});
const nvdaBundle = bundle(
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
const nvdaCtx = ctx({ datedFacts: nvdaFacts });
assert(
  !hasSignOrValuationContradiction(nvdaBundle, nvdaCtx),
  "NVDA accurate high-growth cash-converting prose passes validation",
);
assert(
  narrativeHardFailureReasons(nvdaBundle, nvdaCtx).length === 0,
  "realistic NVDA bundle passes narrativeHardFailureReasons",
);
assert(
  inferOutlookBusinessType(nvdaCtx) === "semi",
  "NVDA stays a semiconductor outlook family",
);

// --- TSLA: TTM vs MRQ divergence + gross up / operating down ---
const tslaFacts = facts({
  revenueGrowthTtm: 0.083,
  revenueGrowthMrq: -0.002,
  forwardRevenueGrowth: 0.12,
  grossMargin: 0.193,
  priorGrossMargin: 0.17,
  operatingMargin: 0.0335,
  priorOperatingMargin: 0.0474,
  netMargin: 0.031,
  priorNetMargin: 0.052,
  operatingCashFlow: 18.7e9,
  freeCashFlow: 3.3e9,
  cashClass: "converting",
  revenue: 103e9,
  trailingPe: 180,
  companyKind: "cyclical",
  segments: [
    { name: "Automotive", revenue: 80, share: 0.78, kind: "product" },
    { name: "Energy generation and storage", revenue: 12, share: 0.12, kind: "product" },
  ],
});
const tslaBundle = bundle(
  "Tesla sells electric vehicles and energy storage. Trailing sales grew 8.3% while the latest quarter was roughly flat. Gross margin rose even as operating margin fell.",
  {
    fundamentalOverview:
      "Tesla is still profitable, but operating margin compressed even as gross margin improved.",
    summaryBullets: [
      "Tesla sells electric vehicles and energy storage.",
      "Trailing sales grew 8.3% while the latest quarter was roughly flat.",
      "Gross margin rose even as operating margin fell.",
      "Cash generation stayed positive.",
      "Watch whether auto pricing keeps operating profit compressed.",
    ],
    futureOutlook: {
      opportunities: [
        { title: "Energy storage scale", body: "Tesla energy storage can offset uneven car sales if project margins hold." },
        { title: "FSD software attach", body: "Paid driver-assist can lift mix if owners keep the subscription." },
      ],
      risks: [
        { title: "Auto margin pressure", body: "Price competition can keep operating margin compressed versus last year." },
        { title: "Capex and cash", body: "Factory and autonomy spend can keep free cash flow uneven." },
      ],
    },
  },
);
const tslaCtx = ctx({
  symbol: "TSLA",
  name: "Tesla, Inc.",
  industry: "Auto - Manufacturers",
  sector: "Consumer Cyclical",
  description: "Tesla designs electric vehicles and energy generation and storage systems.",
  datedFacts: tslaFacts,
  copyLanguage: {
    earnings: "profitable",
    cash: "converting",
    margins: "compressed",
    growth: "slow",
    balanceSheet: "fortress",
    valuationConstraint: "expensive",
  },
});
assert(
  !hasSignOrValuationContradiction(tslaBundle, tslaCtx),
  "TSLA mixed margin directions and TTM vs MRQ growth pass validation",
);
assert(
  narrativeRewriteReasons(tslaBundle, tslaCtx).every((r) => r !== "gross_margin_direction" && r !== "operating_margin_direction"),
  "TSLA named margin checks stay metric-specific",
);
assert(
  narrativeHardFailureReasons(tslaBundle, tslaCtx).length === 0,
  "realistic TSLA bundle passes narrativeHardFailureReasons",
);
assert(
  inferOutlookBusinessType(tslaCtx) === "ev_energy",
  "TSLA stays EV + energy",
);
const tslaFb = buildFallbackOutlook(tslaCtx);
assert(
  tslaFb.opportunities.some((o) => /energy|storage|fsd|robotaxi/i.test(`${o.title} ${o.body}`)),
  "TSLA fallback uses the EV/energy template rather than a generic cycle card",
);
assert(
  !tslaFb.opportunities.some((o) => /cycle recovery/i.test(o.title)),
  "TSLA fallback is not the generic cyclical template",
);

// --- AMZN: huge OCF, negative FCF, AWS/retail/ads, drone/Kuiper words ---
assert(
  classifyCapitalProfile({
    industryKey: "specialty-retail",
    sectorKey: "consumer-cyclical",
    industry: "Specialty Retail",
    sector: "Consumer Cyclical",
    profitMargins: 0.11,
    operatingMargins: 0.11,
    freeCashflow: -46.9e9,
    operatingCashflow: 168e9,
    totalRevenue: 700e9,
    revenueGrowth: 0.12,
  }) === "industry_peer",
  "AMZN-like profitable cash generator is not early_growth just because FCF is negative",
);

const amznFacts = facts({
  revenueGrowthTtm: 0.12,
  revenueGrowthMrq: 0.13,
  operatingCashFlow: 168.3e9,
  capitalExpenditure: -215.2e9,
  freeCashFlow: -46.9e9,
  cashClass: "heavy_capex_generator",
  revenue: 700e9,
  operatingMargin: 0.11,
  netMargin: 0.09,
  priorOperatingMargin: 0.1,
  trailingPe: 32,
  companyKind: "standard",
  segments: [
    { name: "Online stores", revenue: 250, share: 0.4, kind: "product" },
    { name: "AWS", revenue: 110, share: 0.18, kind: "product" },
    { name: "Advertising", revenue: 56, share: 0.09, kind: "product" },
  ],
});
const amznCtx = ctx({
  symbol: "AMZN",
  name: "Amazon.com, Inc.",
  industry: "Specialty Retail",
  sector: "Consumer Cyclical",
  description:
    "Amazon retail and AWS cloud. The company also develops drone delivery, Kuiper satellites, and devices.",
  capitalOverlay: "early_growth",
  datedFacts: amznFacts,
  copyLanguage: {
    earnings: "profitable",
    cash: "heavy_capex",
    margins: "strong",
    growth: "solid",
    balanceSheet: "adequate",
    valuationConstraint: "not_the_story",
  },
});
assert(
  inferOutlookBusinessType(amznCtx) !== "early_hardware",
  "AMZN is not early hardware even with drone/Kuiper words and an early_growth overlay",
);
assert(
  inferOutlookBusinessType(amznCtx) === "platform",
  "AMZN classifies as a diversified commerce/cloud platform",
);
const amznBundle = bundle(
  "Amazon still makes most of its sales from retail, while AWS and ads drive more of the profit. Operating cash flow funds heavy capex, so free cash flow is negative.",
  {
    fundamentalOverview:
      "Amazon is profitable. Operating cash is strongly positive, and free cash flow is negative because of heavy AWS and logistics capex.",
    summaryBullets: [
      "Amazon still makes most of its sales from retail, while AWS and ads drive more of the profit.",
      "Trailing sales grew 12.0% and operating margin stayed healthy.",
      "Operating cash flow funds heavy capex, so free cash flow is negative.",
      "Watch whether AWS growth stays ahead of that spend.",
    ],
    futureOutlook: {
      opportunities: [
        { title: "AWS cloud demand", body: "Amazon Web Services can keep growing if enterprise cloud and AI spend stay strong." },
        { title: "Advertising mix", body: "Ads can lift margins if sellers keep buying sponsored placements." },
      ],
      risks: [
        { title: "Capex vs cash", body: "Heavy AWS and logistics capex can keep free cash flow weak even with strong operating cash." },
        { title: "Retail competition", body: "Rivals can pressure retail prices and fulfillment costs." },
      ],
    },
  },
);
assert(
  !hasSignOrValuationContradiction(amznBundle, amznCtx),
  "AMZN positive OCF and negative FCF prose passes validation",
);
assert(
  narrativeHardFailureReasons(amznBundle, amznCtx).length === 0,
  "realistic AMZN bundle passes narrativeHardFailureReasons",
);
assert(
  !isOutlookShallow(amznBundle, amznCtx),
  "AMZN AWS/retail/ads outlook is not rejected as early-hardware shallow copy",
);
const amznFb = buildFallbackOutlook(amznCtx);
const amznFbBlob = [...amznFb.opportunities, ...amznFb.risks]
  .map((i) => `${i.title} ${i.body}`)
  .join(" ");
assert(
  !/private wireless|fcc- or faa-class|drone and autonomy/i.test(amznFbBlob),
  "AMZN fallback is not the early-hardware radios/drones template",
);
assert(
  /cloud|aws|retail|advertis|capex/i.test(amznFbBlob),
  "AMZN fallback stays grounded in commerce, cloud, ads, or capex",
);

const amznTakeaway = pillarTakeaway(
  fsPillar([
    {
      id: "fcf_level",
      label: "Free Cash Flow",
      value: -46.9e9,
      display: "-46.90B",
      score: 55,
      skipped: false,
      note: "Reinvesting heavily; balance sheet remains solid — FCF soft-weighted",
    },
    {
      id: "fcf_quality",
      label: "FCF Conversion",
      value: -0.28,
      display: "-0.28x",
      score: 48,
      skipped: false,
      note: "FCF conversion soft-weighted — reinvestment profile, not distress",
    },
    {
      id: "ocf_to_debt",
      label: "OCF / Debt",
      value: 1.8,
      display: "1.80x",
      score: 70,
      skipped: false,
    },
  ]),
  fundamentalStub("Specialty Retail", true),
);
assert(
  !/solvency hinges on liquidity runway/i.test(amznTakeaway),
  "AMZN cash generation pillar does not call heavy capex a solvency runway problem",
);
assert(
  /operating cash flow is positive/i.test(amznTakeaway) && /capex/i.test(amznTakeaway),
  "AMZN cash generation pillar describes positive operating cash funding heavy capex",
);

// --- RKLB: true cash burn, dilution, concrete cash ---
assert(
  classifyCapitalProfile({
    industryKey: "aerospace-defense",
    sectorKey: "industrials",
    industry: "Aerospace & Defense",
    sector: "Industrials",
    profitMargins: -0.3,
    operatingMargins: -0.28,
    freeCashflow: -325e6,
    operatingCashflow: -192e6,
    totalRevenue: 880e6,
    revenueGrowth: 0.4,
  }) === "early_growth",
  "RKLB-like unprofitable grower stays early_growth",
);

const rklbFacts = facts({
  revenueGrowthTtm: 0.48,
  operatingMargin: -0.28,
  netMargin: -0.3,
  operatingCashFlow: -192e6,
  capitalExpenditure: -134e6,
  freeCashFlow: -325e6,
  cashClass: "cash_burner",
  revenue: 880e6,
  trailingPe: null,
  priceToSales: 45,
  evToSales: 42,
  cashAndShortTermInvestments: 4.608e9,
  shareCountDilutionYoy: 0.234,
  runwayYears: 14.2,
  companyKind: "unprofitable",
  segments: [
    { name: "Launch services", revenue: 280, share: 0.64, kind: "product" },
    { name: "Space systems", revenue: 156, share: 0.36, kind: "product" },
  ],
});
const rklbCtx = ctx({
  symbol: "RKLB",
  name: "Rocket Lab",
  industry: "Aerospace & Defense",
  sector: "Industrials",
  description: "Rocket Lab provides launch services and space systems.",
  capitalOverlay: "early_growth",
  datedFacts: rklbFacts,
  copyLanguage: {
    earnings: "unprofitable",
    cash: "burning",
    margins: "compressed",
    growth: "elite",
    balanceSheet: "adequate",
    valuationConstraint: "expensive",
  },
});
const rklbBundle = bundle(
  "Rocket Lab is unprofitable and still burning cash while it scales launch and space systems.",
  {
    fundamentalOverview:
      "Rocket Lab is unprofitable, with operating losses and cash burn. Liquidity runway depends on the cash pile and dilution.",
    summaryBullets: [
      "Rocket Lab is unprofitable and still burning cash.",
      "Trailing sales grew 48.0% while operating losses continued.",
      "Cash and short-term investments are USD 4.6B and share count rose 23.4%.",
      "Watch whether launch cadence can shrink the burn.",
    ],
    futureOutlook: {
      opportunities: [
        { title: "Launch cadence", body: "More paid launches can scale revenue if vehicles fly on time." },
      ],
      risks: [
        { title: "Cash burn", body: "Operating cash is still negative, so the USD 4.6B cash pile and dilution both matter." },
      ],
    },
  },
);
assert(
  !hasSignOrValuationContradiction(rklbBundle, rklbCtx),
  "RKLB cash-burn prose with grounded cash and dilution figures passes validation",
);
assert(
  narrativeHardFailureReasons(rklbBundle, rklbCtx).length === 0,
  "realistic RKLB bundle passes narrativeHardFailureReasons",
);
const rklbRichOnSales = bundle(
  "Rocket Lab is unprofitable and still burning cash while it scales launch and space systems.",
  {
    fundamentalOverview:
      "Rocket Lab is unprofitable, with operating losses and cash burn.",
    pillars: {
      financialStrength: "Cash and short-term investments are USD 4.6B.",
      profitability: "Operating losses continued.",
      growth: "Trailing sales grew 48.0%.",
      valuation:
        "Valuation looks rich on sales at about 35.5x EV/Sales given negative earnings and negative cash flow.",
    },
    summaryBullets: [
      "Rocket Lab is unprofitable and still burning cash.",
      "Valuation looks rich on sales at about 35.5x EV/Sales given negative earnings and negative cash flow.",
      "Cash and short-term investments are USD 4.6B and share count rose 23.4%.",
      "Watch whether launch cadence can shrink the burn.",
    ],
    futureOutlook: rklbBundle.futureOutlook,
  },
);
assert(
  !narrativeHardFailureReasons(rklbRichOnSales, rklbCtx).includes(
    "rich_on_negative_earnings",
  ),
  "RKLB rich-on-sales prose with negative earnings does not trigger rich_on_negative_earnings",
);
const rklbRichOnEarnings = bundle(
  "Rocket Lab is unprofitable and still burning cash while it scales launch and space systems.",
  {
    fundamentalOverview:
      "Rocket Lab is unprofitable, with operating losses and cash burn.",
    pillars: {
      financialStrength: "Cash and short-term investments are USD 4.6B.",
      profitability: "Operating losses continued.",
      growth: "Trailing sales grew 48.0%.",
      valuation: "Valuation looks rich on current earnings and cash flow.",
    },
    summaryBullets: [
      "Rocket Lab is unprofitable and still burning cash.",
      "Valuation looks rich on current earnings and cash flow.",
      "Cash and short-term investments are USD 4.6B and share count rose 23.4%.",
      "Watch whether launch cadence can shrink the burn.",
    ],
    futureOutlook: rklbBundle.futureOutlook,
  },
);
assert(
  narrativeHardFailureReasons(rklbRichOnEarnings, rklbCtx).includes(
    "rich_on_negative_earnings",
  ),
  "RKLB rich-on-current-earnings prose still triggers rich_on_negative_earnings",
);
assert(
  !isOutlookShallow(rklbBundle, rklbCtx),
  "RKLB launch and cash-burn outlook is not shallow",
);
const rklbFb = buildFallbackOutlook(rklbCtx);
const rklbFbBlob = [...rklbFb.opportunities, ...rklbFb.risks]
  .map((i) => `${i.title} ${i.body}`)
  .join(" ");
assert(/burn|runway|cash/i.test(rklbFbBlob), "RKLB fallback keeps the cash-burn warning");
assert(/4\.6B/.test(rklbFbBlob), "RKLB fallback cites the concrete cash figure");
assert(/23\.4%/.test(rklbFbBlob), "RKLB fallback cites the concrete dilution percent");

const rklbTakeaway = pillarTakeaway(
  fsPillar(
    [
      {
        id: "fcf_level",
        label: "Free Cash Flow",
        value: -325e6,
        display: "-0.33B",
        score: 55,
        skipped: false,
        note: "Reinvesting heavily; balance sheet remains solid — FCF soft-weighted",
      },
      {
        id: "fcf_quality",
        label: "FCF Conversion",
        value: 1.7,
        display: "1.70x",
        score: 12,
        skipped: false,
        note: "FCF conversion not rewarded — OCF and FCF are both negative",
      },
      {
        id: "ocf_to_debt",
        label: "OCF / Debt",
        value: -1.6,
        display: "-1.60x",
        score: 20,
        skipped: false,
      },
    ],
    58,
  ),
  fundamentalStub("Aerospace & Defense", true),
);
assert(
  /solvency hinges on liquidity runway|cash flow is negative|watch liquidity/i.test(
    rklbTakeaway,
  ),
  "RKLB cash-burn warning stays intact on the cash generation pillar",
);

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
      sector: "Industrials",
      industry: "Aerospace & Defense",
      businessModel: "early_growth",
      businessModelLabel: "Early growth",
      growthProfileLabel: "Growth",
      fundamentalPeriod: "ttm",
      industryKey: "aerospace-defense",
      sectorKey: "industrials",
    },
    pillars: [],
    nonOperatingVehicle: null,
  },
} as never;
const rklbPrompt = toNarrativePromptSnapshot(
  buildNarrativeContext({
    symbol: "RKLB",
    name: "Rocket Lab",
    rating: dummyRating,
    datedFacts: rklbFacts,
  }),
);
assert(
  rklbPrompt.datedFacts?.balanceSheet.cashAndShortTermInvestments?.includes("4.6B") === true,
  "RKLB prompt fact sheet includes the concrete cash figure",
);
assert(
  rklbPrompt.datedFacts?.balanceSheet.shareCountDilutionYoy === "+23.4%",
  "RKLB prompt fact sheet includes the concrete dilution percent",
);

assert(
  inferOutlookBusinessType({
    symbol: "ONDS",
    name: "Ondas Holdings",
    industry: "Communication Equipment",
    description:
      "Ondas Holdings provides private wireless, industrial radios, and drone systems for rail and critical infrastructure.",
  }) === "early_hardware",
  "ONDS remains early hardware",
);

assert(
  NARRATIVE_PROMPT_VERSION === "v27-dated-facts-ttm",
  "narrative cache version is v27-dated-facts-ttm",
);

const tslaLiveFacts = facts({
  revenueGrowthTtm: 0.083,
  revenueGrowthMrq: -0.002,
  forwardRevenueGrowth: 0.12,
  grossMargin: 0.193,
  priorGrossMargin: 0.17,
  operatingMargin: 0.0335,
  priorOperatingMargin: 0.0474,
  netMargin: 0.031,
  priorNetMargin: 0.052,
  operatingCashFlow: 14.2e9,
  capitalExpenditure: -11.4e9,
  freeCashFlow: 2.8e9,
  cashClass: "heavy_capex_generator",
  revenue: 103e9,
  trailingPe: 180,
  companyKind: "cyclical",
  segments: [
    { name: "Automotive", revenue: 80, share: 0.78, kind: "product" },
    { name: "Energy generation and storage", revenue: 12, share: 0.12, kind: "product" },
  ],
});
const tslaLiveCtx = ctx({
  symbol: "TSLA",
  name: "Tesla, Inc.",
  industry: "Auto - Manufacturers",
  sector: "Consumer Cyclical",
  description: "Tesla designs electric vehicles and energy generation and storage systems.",
  datedFacts: tslaLiveFacts,
  copyLanguage: {
    earnings: "profitable",
    cash: "heavy_capex",
    margins: "compressed",
    growth: "slow",
    balanceSheet: "fortress",
    valuationConstraint: "expensive",
  },
});
const tslaLiveBundle = bundle(
  "Tesla still sells electric vehicles first, with energy generation and storage as the second line. Trailing sales grew 8.3% while the latest quarter was roughly flat at -0.2%. Gross margin was 19.3% and operating margin was 3.4%. Operating cash flow is funding heavy capex. Watch automotive deliveries and energy storage margins.",
  {
    fundamentalOverview:
      "Tesla is profitable. Gross margin improved, operating margin is compressed, and operating cash flow is funding heavy capex.",
    pillars: {
      financialStrength: "The balance sheet stays strong while capex stays large.",
      profitability: "Gross margin is 19.3% and operating margin is 3.4%.",
      growth: "Trailing sales grew 8.3% while the latest quarter was roughly flat.",
      valuation: "The stock already looks expensive versus current profits.",
    },
    summaryBullets: [
      "Tesla still sells electric vehicles first, with energy generation and storage as the second line.",
      "Trailing sales grew 8.3% while the latest quarter was roughly flat at -0.2%.",
      "Gross margin was 19.3% and operating margin was 3.4%.",
      "Operating cash flow is funding heavy capex.",
      "Watch automotive deliveries and energy storage margins.",
    ],
    futureOutlook: {
      opportunities: [
        { title: "Automotive deliveries", body: "Vehicle deliveries can stabilize if pricing holds and new models ramp." },
        { title: "Energy storage scale", body: "Energy generation and storage can offset uneven car sales if project margins hold." },
        { title: "FSD software attach", body: "Paid FSD can lift mix if owners keep the subscription." },
      ],
      risks: [
        { title: "Auto margin pressure", body: "Price competition can keep automotive margins compressed versus last year." },
        { title: "Heavy capex load", body: "Factory, energy, and autonomy capex can keep free cash flow uneven." },
      ],
    },
  },
);
const tslaCovered = ensureOutlookCoverage(tslaLiveBundle, tslaLiveCtx);
assert(
  narrativeHardFailureReasons(tslaCovered, tslaLiveCtx).length === 0,
  "TSLA dated prose plus ensureOutlookCoverage has zero hard failures",
);
assert(
  narrativeRewriteReasons(tslaCovered, tslaLiveCtx).every((r) =>
    narrativeStyleReasons(tslaCovered, tslaLiveCtx).includes(r),
  ),
  "any remaining TSLA rewrite reasons after coverage are style-only",
);
assert(
  !isRecitationHeavy(tslaLiveBundle),
  "TSLA dated percent citations are not recitation-heavy",
);
assert(
  !isJargonHeavy({
    ...tslaLiveBundle,
    summary:
      "Tesla capex, free cash flow, gross margin, operating margin, EV, FSD, EPS, and EBITDA stay in plain English. Trailing TTM sales grew 8.3%.",
  }),
  "plain finance terms including TTM, capex, FCF, margins, EV, FSD, EPS, and EBITDA are not jargon-heavy",
);
assert(
  !isOutlookShallow(tslaLiveBundle, tslaLiveCtx),
  "TSLA automotive, deliveries, energy storage, FSD, margins, and capex outlook is not shallow",
);

const tslaAutoOutlook = {
  ...tslaLiveBundle,
  futureOutlook: {
    opportunities: [
      { title: "Automotive deliveries", body: "Vehicle deliveries and automotive margins are the main operating path if pricing holds." },
      { title: "Energy generation", body: "Energy generation and storage, including Megapack, can offset uneven car sales." },
    ],
    risks: [
      { title: "Delivery misses", body: "A delivery miss or thinner automotive margins would hit the core segment first." },
      { title: "Capex load", body: "Heavy capex can keep free cash flow uneven even if deliveries look fine." },
    ],
  },
};
assert(
  !isOutlookShallow(tslaAutoOutlook, tslaLiveCtx),
  "TSLA outlook grounded in automotive deliveries, energy storage, Megapack, margins, and capex is accepted",
);

assert(
  !hasSignOrValuationContradiction(
    bundle("Tesla is not burning cash; operating cash flow is funding heavy capex."),
    tslaLiveCtx,
  ),
  "negated not-burning-cash wording does not trip heavy_capex_called_cash_burn",
);
assert(
  !hasSignOrValuationContradiction(
    bundle("Amazon funds AWS build-out without burning operating cash."),
    amznCtx,
  ),
  "without burning operating cash does not trip heavy_capex_called_cash_burn",
);
assert(
  !claimsCashBurn("The firm is not burning cash after the factory ramp."),
  "not burning cash is negation-aware",
);
assert(
  !claimsCashBurn("Spend rose without burning cash."),
  "without burning cash is negation-aware",
);
assert(
  !claimsCashBurn("This is not a cash-burn story."),
  "not a cash-burn is negation-aware",
);
assert(
  !claimsCashBurn("Free cash flow dipped rather than burning cash."),
  "rather than burning cash is negation-aware",
);
assert(
  !claimsCashBurn("There is no cash burn while operating cash stays positive."),
  "no cash burn is negation-aware",
);
assert(
  !claimsCashBurn("Capex rose without the firm burning operating cash."),
  "without the firm burning operating cash is negation-aware",
);
assert(
  claimsCashBurn("The company is still burning cash after a heavy build-out."),
  "un-negated burning-cash claims still match",
);
assert(
  hasSignOrValuationContradiction(
    bundle("The company is still burning cash after a heavy build-out."),
    tslaLiveCtx,
  ),
  "positive-OCF heavy-capex TSLA still cannot be called a cash burner",
);

const tslaLiveFb = buildFallbackOutlook(tslaLiveCtx);
const tslaLiveFbBlob = [...tslaLiveFb.opportunities, ...tslaLiveFb.risks]
  .map((i) => `${i.title} ${i.body}`)
  .join(" ");
assert(
  !/cash[- ]burn/i.test(tslaLiveFbBlob),
  "ev_energy fallback does not contain cash-burn for positive-OCF companies",
);
assert(
  tslaLiveFb.risks.some((r) => /heavy capex load/i.test(r.title)),
  "ev_energy fallback names the heavy capex load",
);

const insiderSale = {
  type: "insider" as const,
  summary:
    "Net insider selling showed 55 open-market sales and no purchases over 90 days through 2026-12-01.",
  date: "2026-12-01",
};
const maEvent = {
  type: "ma" as const,
  summary: "Agreed to acquire Example Co.",
  date: "2026-11-15",
};
assert(
  isRoutineInsiderCountEvent(insiderSale),
  "routine insider sale-count events are classified as filler",
);
assert(
  narrativeRecentEvents([insiderSale, maEvent]).length === 1 &&
    narrativeRecentEvents([insiderSale, maEvent])[0]?.type === "ma",
  "routine insider selling count events are omitted from Summary facts",
);
const amznInsiderSnap = toNarrativePromptSnapshot(
  buildNarrativeContext({
    symbol: "AMZN",
    name: "Amazon.com, Inc.",
    rating: dummyRating,
    recentEvents: [insiderSale, maEvent],
    datedFacts: amznFacts,
  }),
);
assert(
  amznInsiderSnap.recentEvents.every((e) => e.type !== "insider"),
  "AMZN prompt snapshot omits routine insider sale-count events",
);
assert(
  amznInsiderSnap.recentEvents.some((e) => e.type === "ma"),
  "material M&A events stay in Summary facts",
);

if (failed) {
  console.error(`\n${failed} assertion(s) failed`);
  process.exit(1);
}
console.log("\nall narrative archetype unit checks passed");
