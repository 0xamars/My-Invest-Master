/**
 * Retire Portfolio Projections series colors, percentile labels, and view selector.
 *   npx tsx --tsconfig tsconfig.json scripts/test-retire-projection-chart-unit.mts
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  buildProjectionChartConfig,
  buildProjectionChartData,
  projectionChartViewLabel,
  projectionChartViewSelectItems,
  MONTE_CARLO_BAD_PERCENTILE,
  MONTE_CARLO_GOOD_PERCENTILE,
  MONTE_CARLO_TYPICAL_PERCENTILE,
  PROJECTION_BAD_LINE,
  PROJECTION_BAND_FILL,
  PROJECTION_BASELINE_LINE,
  PROJECTION_CHART_VIEWS,
  PROJECTION_GOOD_LINE,
  PROJECTION_MONTE_CARLO_LABELS,
  PROJECTION_MONTE_CARLO_SERIES_ORDER,
  PROJECTION_NEGATIVE,
  PROJECTION_POSITIVE,
  PROJECTION_PRIMARY_LINE,
  PROJECTION_SECONDARY_LINE,
  PROJECTION_TYPICAL_LINE,
  PROJECTION_WITHDRAWAL_BAR,
} from "../src/lib/retirement/chart-data.ts";
import type { YearProjection } from "../src/types/retirement.ts";

let failed = 0;
function assert(cond: boolean, msg: string) {
  if (!cond) {
    failed += 1;
    console.error(`FAIL ${msg}`);
  } else {
    console.log(`ok ${msg}`);
  }
}

const monteCarloSrc = readFileSync(
  join(process.cwd(), "src/lib/retirement/monte-carlo.ts"),
  "utf8",
);
assert(
  monteCarloSrc.includes("p10: percentile(sorted, 0.1)") &&
    monteCarloSrc.includes("p50: percentile(sorted, 0.5)") &&
    monteCarloSrc.includes("p90: percentile(sorted, 0.9)"),
  "Monte Carlo still computes the 10th, 50th, and 90th percentiles",
);
assert(MONTE_CARLO_BAD_PERCENTILE === 10, "Bad is labeled from the 10th percentile");
assert(
  MONTE_CARLO_TYPICAL_PERCENTILE === 50,
  "Typical is labeled from the 50th percentile",
);
assert(MONTE_CARLO_GOOD_PERCENTILE === 90, "Good is labeled from the 90th percentile");
assert(
  PROJECTION_MONTE_CARLO_LABELS.bad === "Bad (10th pct)",
  "Bad legend label includes the 10th percentile",
);
assert(
  PROJECTION_MONTE_CARLO_LABELS.typical === "Typical (50th pct)",
  "Typical legend label includes the 50th percentile",
);
assert(
  PROJECTION_MONTE_CARLO_LABELS.good === "Good (90th pct)",
  "Good legend label includes the 90th percentile",
);
assert(
  PROJECTION_MONTE_CARLO_LABELS.closingBalance === "Steady-rate baseline",
  "Closing balance legend label names the steady-rate baseline",
);

const seriesColors = [
  PROJECTION_GOOD_LINE,
  PROJECTION_TYPICAL_LINE,
  PROJECTION_BAD_LINE,
  PROJECTION_BASELINE_LINE,
];
assert(
  new Set(seriesColors).size === 4,
  "Good, Typical, Bad, and Closing balance use four distinct colors",
);
assert(
  seriesColors.every((color) => !color.includes("brand-green-deep")),
  "Monte Carlo series colors do not use --brand-green-deep",
);
assert(
  PROJECTION_GOOD_LINE !== PROJECTION_TYPICAL_LINE &&
    PROJECTION_TYPICAL_LINE !== PROJECTION_BASELINE_LINE,
  "Typical is distinct from Good and from Closing balance",
);
assert(
  PROJECTION_BAND_FILL === "var(--chart-projection-band)",
  "the Bad-to-Good band uses the dedicated mid-tone fill token",
);

const monteCarloConfig = buildProjectionChartConfig("total-closing", [], {
  monteCarlo: true,
});
assert(
  monteCarloConfig.good?.label === "Good (90th pct)" &&
    monteCarloConfig.good?.color === PROJECTION_GOOD_LINE,
  "Good config uses the 90th-percentile label and green series color",
);
assert(
  monteCarloConfig.typical?.label === "Typical (50th pct)" &&
    monteCarloConfig.typical?.color === PROJECTION_TYPICAL_LINE,
  "Typical config uses the 50th-percentile label and mid-tone series color",
);
assert(
  monteCarloConfig.bad?.label === "Bad (10th pct)" &&
    monteCarloConfig.bad?.color === PROJECTION_BAD_LINE,
  "Bad config uses the 10th-percentile label and coral series color",
);
assert(
  monteCarloConfig.closingBalance?.label === "Steady-rate baseline" &&
    monteCarloConfig.closingBalance?.color === PROJECTION_BASELINE_LINE,
  "Closing balance config uses the steady-rate label and baseline color",
);
assert(
  new Set(
    Object.values(monteCarloConfig).map((entry) => entry.color),
  ).size === 4,
  "Monte Carlo chart config colors stay unique",
);

const closingOnly = buildProjectionChartConfig("total-closing", []);
assert(
  closingOnly.closingBalance?.label === "Closing balance" &&
    closingOnly.closingBalance?.color === PROJECTION_PRIMARY_LINE,
  "the deterministic Total view keeps the original Closing balance label",
);

for (const view of PROJECTION_CHART_VIEWS) {
  const config = buildProjectionChartConfig(view.id, [
    {
      id: "asset-1",
      symbol: "AAA",
      name: "Sample",
      type: "stock",
      quantity: 1,
      unitPrice: 10,
      expectedCagr: 5,
      accountKind: "tfsa",
      owner: "person1",
      annualContribution: 0,
    },
  ]);
  const colors = Object.values(config).map((entry) => entry.color);
  assert(
    colors.every((color) => !color.includes("brand-green-deep")),
    `${view.id} config does not use --brand-green-deep`,
  );
  assert(
    new Set(colors).size === colors.length,
    `${view.id} config colors stay unique`,
  );
}

const incomeConfig = buildProjectionChartConfig("income-vs-spend", []);
assert(
  incomeConfig.income?.color === PROJECTION_POSITIVE &&
    incomeConfig.lifestyleSpending?.color === PROJECTION_NEGATIVE &&
    incomeConfig.portfolioWithdrawal?.color === PROJECTION_WITHDRAWAL_BAR,
  "Income vs Spend keeps income, spending, and withdrawal on distinct colors",
);
assert(
  buildProjectionChartConfig("opening-vs-closing", []).openingBalance?.color ===
    PROJECTION_SECONDARY_LINE,
  "Opening vs Closing keeps opening on the secondary line color",
);

const sampleProjection = {
  year: 2026,
  age: 65,
  spouseAge: null,
  openingBalance: 100,
  balanceAfterAppreciation: 110,
  assetAppreciation: 10,
  contribution: 0,
  income: 0,
  lifestyleSpending: 0,
  portfolioWithdrawal: 0,
  closingBalance: 110,
  assetBreakdown: {},
} as YearProjection;
const mapped = buildProjectionChartData(
  [sampleProjection],
  [],
  [{ year: 2026, age: 65, spouseAge: null, p10: 80, p50: 100, p90: 140 }],
);
assert(
  mapped[0]?.bad === 80 && mapped[0]?.typical === 100 && mapped[0]?.good === 140,
  "chart rows still map p10/p50/p90 onto Bad/Typical/Good without changing values",
);

assert(
  projectionChartViewLabel("total-closing", true) === "Bad, typical, good",
  "Monte Carlo total view uses the Bad, typical, good label",
);
assert(
  projectionChartViewLabel("total-closing", false) === "Total (Closing)",
  "deterministic total view keeps Total (Closing)",
);
const monteCarloItems = projectionChartViewSelectItems(true);
assert(
  monteCarloItems["total-closing"] === "Bad, typical, good",
  "Select items map total-closing to Bad, typical, good",
);
assert(
  PROJECTION_CHART_VIEWS.every(
    (option) =>
      projectionChartViewSelectItems(false)[option.id] === option.label &&
      projectionChartViewSelectItems(false)[option.id] !== option.id,
  ),
  "every view option maps to a human-readable label instead of its raw id",
);

const css = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");
assert(
  css.includes("--chart-projection-good: #6ee7a0") &&
    css.includes("--chart-projection-typical: #7eb6e0") &&
    css.includes("--chart-projection-bad: #ff9a9a") &&
    css.includes("--chart-projection-baseline: #f6f1e8"),
  "Heat dark tokens keep Good green, Typical sky, Bad coral, and baseline cream",
);
assert(
  css.includes("--chart-projection-good: #246b38") &&
    css.includes("--chart-projection-typical: #2f6ea8") &&
    css.includes("--chart-projection-bad: #b42318") &&
    css.includes("--chart-projection-baseline: #1c120c"),
  "Heat light tokens keep the same four series roles",
);

const chartUi = readFileSync(
  join(process.cwd(), "src/components/retirement/retirement-plan-projections-chart.tsx"),
  "utf8",
);
assert(
  chartUi.includes("items={viewSelectItems}"),
  "the view selector passes Base UI items so the trigger can show labels",
);
assert(
  chartUi.includes("projectionChartViewLabel"),
  "the view selector renders human-readable labels",
);
assert(
  !chartUi.includes("brand-green-deep"),
  "the projections chart no longer strokes Good with --brand-green-deep",
);
assert(
  chartUi.includes("stroke={PROJECTION_GOOD_LINE}") &&
    chartUi.includes("stroke={PROJECTION_TYPICAL_LINE}") &&
    chartUi.includes("stroke={PROJECTION_BAD_LINE}") &&
    chartUi.includes("stroke={PROJECTION_BASELINE_LINE}"),
  "the four Monte Carlo series use the distinct projection line tokens",
);
assert(
  chartUi.includes('strokeDasharray="6 4"'),
  "Closing balance uses a dashed baseline when Monte Carlo bands are shown",
);
assert(
  chartUi.includes("fill={PROJECTION_BAND_FILL}"),
  "the shaded band uses the Typical mid-tone fill",
);
assert(
  chartUi.includes("flex-wrap"),
  "the legend wraps so percentile labels stay readable on a narrow chart",
);
assert(
  PROJECTION_MONTE_CARLO_SERIES_ORDER.join(",") ===
    "bad,typical,good,closingBalance",
  "legend order is Bad, Typical, Good, then Closing balance",
);
assert(
  chartUi.includes("PROJECTION_MONTE_CARLO_SERIES_ORDER"),
  "the chart sorts legend and tooltip items into the Monte Carlo order",
);
assert(
  chartUi.includes("calc(100vw-3.5rem)"),
  "the hover tooltip stays within a 390px viewport",
);
assert(
  chartUi.includes("buildProjectionXAxisTicks(yearValues, narrow"),
  "mobile year-tick spacing stays wired",
);
assert(
  chartUi.includes("<ProjectionChartLegend items={legendItems} />"),
  "the legend renders below the chart so it cannot cover year ticks",
);
const designCss = readFileSync(
  join(process.cwd(), "src/app/design-system.css"),
  "utf8",
);
assert(
  designCss.includes("min-height: 260px"),
  "projection chart min-height no longer reserves the old in-chart legend band",
);
assert(
  chartUi.includes("bottom: narrow ? 44 : 40"),
  "axis bottom margin leaves room for year labels without a leftover legend band",
);
assert(
  chartUi.includes('caption: "Target year"') &&
    chartUi.includes('caption: "Depletion year"'),
  "Target and Depletes milestone captions stay wired",
);

if (failed > 0) {
  console.error(`\n${failed} assertion(s) failed`);
  process.exit(1);
}

console.log("\nRetire projection chart tests passed");
