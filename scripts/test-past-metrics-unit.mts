/**
 * Past-tab CAGR, YoY, and compact labels. Missing and negative cases stay honest.
 *   npx tsx --tsconfig tsconfig.json scripts/test-past-metrics-unit.mts
 */
import {
  PAST_NA,
  PAST_NM,
  buildPastSummary,
  cagr,
  chartDomain,
  chartHeaderStats,
  emptyChartPoint,
  fillAnnualGaps,
  formatAxisValue,
  formatCagr,
  formatCagrSpanLabel,
  formatCompactMoney,
  formatEps,
  formatFiscalYear,
  formatMarginPct,
  formatPoints,
  formatQuarterLabel,
  formatYoy,
  marginPointChange,
  seriesCagr,
  seriesCagr10y,
  seriesCagr5y,
  slowestYearLabel,
  yoyChangeSafe,
} from "../src/lib/ticker/past-metrics.ts";
import type { TickerChartPoint, TickerTrendPoint } from "../src/lib/ticker/score-types.ts";

function assert(condition: unknown, message: string) {
  if (!condition) throw new Error(message);
}

function close(actual: number | null, expected: number, message: string) {
  assert(actual != null && Math.abs(actual - expected) < 1e-9, message);
}

close(cagr(100, 200, 5), 2 ** (1 / 5) - 1, "5y CAGR from 100 to 200");
assert(cagr(100, 200, 0) == null, "zero-year CAGR is n/a");
assert(cagr(0, 200, 5) == null, "CAGR start of 0 is n/a");
assert(cagr(-10, 200, 5) == null, "CAGR negative start is n/a");
assert(cagr(100, 0, 5) == null, "CAGR end of 0 is n/a");
assert(cagr(100, -4, 5) == null, "CAGR negative end is n/a");
assert(cagr(null, 200, 5) == null, "CAGR missing start is n/a");
assert(cagr(100, null, 5) == null, "CAGR missing end is n/a");
assert(cagr(100, 200, null) == null, "CAGR missing years is n/a");
assert(formatCagr(null) === PAST_NA, "missing CAGR prints n/a");
assert(formatCagr(cagr(-1, 4, 5)) === PAST_NA, "negative-base CAGR prints n/a");

const up = yoyChangeSafe(120, 100);
assert(up.status === "pct" && Math.abs(up.value - 0.2) < 1e-9, "positive YoY is a percent");
const down = yoyChangeSafe(80, 100);
assert(down.status === "pct" && Math.abs(down.value + 0.2) < 1e-9, "decline YoY is a percent");
const fromLoss = yoyChangeSafe(10, -5);
assert(fromLoss.status === "abs" && fromLoss.value === 15, "negative base YoY is an absolute change");
const stillLoss = yoyChangeSafe(-2, -8);
assert(stillLoss.status === "abs" && stillLoss.value === 6, "loss-to-smaller-loss YoY is absolute");
const profitToLoss = yoyChangeSafe(-18_700_000_000, 1_700_000_000);
assert(
  profitToLoss.status === "abs" && profitToLoss.value === -20_400_000_000,
  "profit-to-loss YoY is an absolute change",
);
assert(yoyChangeSafe(10, 0).status === "nm", "zero base YoY is n/m");
assert(yoyChangeSafe(null, 10).status === "na", "missing latest YoY is n/a");
assert(yoyChangeSafe(10, null).status === "na", "missing prior YoY is n/a");
assert(
  formatYoy(fromLoss, "money") === "n/m · +$15 vs prior year",
  "negative-base money YoY prints n/m and the absolute change",
);
assert(
  formatYoy(profitToLoss, "money") === "n/m · -$20.4B vs prior year",
  "sign-flipping money YoY prints n/m and the absolute change",
);
assert(formatYoy({ status: "nm" }, "eps") === PAST_NM, "zero-base YoY prints n/m");
assert(formatYoy({ status: "na" }, "money") === PAST_NA, "missing YoY prints n/a");
assert(formatYoy(up, "money") === "+20.0%", "positive YoY prints a signed percent");
assert(formatCagrSpanLabel("Revenue CAGR", 9, 10) === "Revenue CAGR 9y", "CAGR label uses the actual span");
assert(formatCagrSpanLabel("EPS CAGR", null, 5) === "EPS CAGR 5y", "missing span keeps the requested label");
assert(slowestYearLabel(0.084) === "Slowest year · revenue growth", "positive minimum growth is Slowest year");
assert(slowestYearLabel(-0.02) === "Worst year · revenue growth", "negative minimum growth is Worst year");
assert(formatEps(4.9) === "$4.90", "diluted EPS prints as dollars");

assert(formatCompactMoney(1_200_000_000) === "$1.2B", "compact billions");
assert(formatCompactMoney(350_000_000) === "$350M", "compact millions");
assert(formatCompactMoney(-1_100_000_000) === "-$1.1B", "compact negative money");
assert(formatCompactMoney(null) === "Unknown", "missing money stays Unknown");
assert(formatCompactMoney(0) === "$0", "zero money stays compact");
assert(formatAxisValue(0, "money") === "$0", "zero axis label is $0");
assert(formatEps(3.45) === "$3.45", "EPS keeps two decimals");
assert(formatEps(-2.64) === "-$2.64", "negative EPS keeps the sign");
assert(formatMarginPct(0.234) === "23.4%", "margin ratio prints as percent");
assert(formatMarginPct(23.4) === "23.4%", "already-percent margin stays percent");
assert(formatPoints(2.4) === "+2.4 pp", "margin trend uses percentage points");
assert(formatPoints(-1.2) === "-1.2 pp", "negative margin trend keeps the sign");
assert(formatFiscalYear("2016-12") === "2016", "year-month periods collapse to the fiscal year");
assert(formatFiscalYear("2016") === "2016", "fiscal year stays four digits");
assert(formatQuarterLabel("2016", 4) === "2016 Q4", "quarter labels use year then quarter");
assert(formatAxisValue(1_200_000_000, "money") === "$1.2B", "money axis is compact");
assert(formatAxisValue(0.23, "margin") === "23%", "margin axis is a percent");
assert(formatAxisValue(3.45, "eps") === "$3.45", "EPS axis keeps dollars");

close(marginPointChange(0.18, 0.15), 3, "margin change is in percentage points");
assert(marginPointChange(0.18, null) == null, "missing prior margin change is empty");

const gapped: TickerChartPoint[] = [
  { period: "2016-12", revenue: 100, netIncome: 10, epsDiluted: 1 },
  { period: "2017", revenue: 110, netIncome: 11, epsDiluted: 1.1 },
  { period: "2019", revenue: 90, netIncome: -4, epsDiluted: -0.4 },
  { period: "2020", revenue: 130, netIncome: 12, epsDiluted: 1.2 },
];
const filled = fillAnnualGaps(gapped, emptyChartPoint);
assert(
  filled.map((row) => row.period).join(",") === "2016,2017,2018,2019,2020",
  "missing years stay on the axis",
);
assert(filled[2]?.revenue == null, "filled years stay Unknown");
assert(filled[0]?.period === "2016", "filled series uses fiscal years");

const decade: TickerChartPoint[] = [];
for (let year = 2015; year <= 2025; year += 1) {
  if (year === 2018) {
    decade.push({ period: String(year), revenue: null, netIncome: null, epsDiluted: null });
    continue;
  }
  const age = year - 2015;
  decade.push({
    period: String(year),
    revenue: 100 * 1.1 ** age,
    netIncome: year === 2019 ? -5 : 10 + age,
    epsDiluted: year === 2019 ? -0.4 : 1 + age * 0.1,
  });
}

const start5 = 100 * 1.1 ** 5;
const end5 = 100 * 1.1 ** 10;
close(
  seriesCagr(decade, "revenue", 5),
  (end5 / start5) ** (1 / 5) - 1,
  "series 5y CAGR uses T and T-5",
);
assert(seriesCagr5y(decade, "revenue").years === 5, "5y CAGR reports a 5-year span");
assert(seriesCagr10y(decade, "revenue").years === 10, "10y CAGR reports a 10-year span when T-10 exists");

const nineYear: TickerChartPoint[] = decade.filter((row) => row.period !== "2015");
const nine = seriesCagr10y(nineYear, "revenue");
assert(nine.years === 9, "a 2017-to-2026 style window reports a 9-year span");
assert(nine.value != null, "a 9-year window still computes a CAGR");
assert(
  formatCagrSpanLabel("Revenue CAGR", nine.years, 10) === "Revenue CAGR 9y",
  "a 9-year rate is labeled 9y CAGR",
);
assert(seriesCagr(decade, "epsDiluted", 5) != null, "positive EPS CAGR computes");
const lossEnd = decade.map((row) =>
  row.period === "2025" ? { ...row, epsDiluted: -1 } : row,
);
assert(seriesCagr(lossEnd, "epsDiluted", 5) == null, "CAGR ending negative is n/a");

const header = chartHeaderStats(decade, "revenue", "money");
assert(header.latestYear === "2025", "header latest year is the newest fiscal year");
assert(header.yoy.status === "pct", "header YoY is a percent on a positive base");
assert(header.cagr5y.value != null && header.cagr10y.value != null, "header carries 5y and 10y CAGR");
assert(header.cagr10y.years === 10, "header 10y CAGR keeps the actual span");

const lossHeader = chartHeaderStats(
  [
    { period: "2024", revenue: 10, netIncome: -8, epsDiluted: -0.8 },
    { period: "2025", revenue: 12, netIncome: 3, epsDiluted: 0.3 },
  ],
  "netIncome",
  "money",
);
assert(lossHeader.yoy.status === "abs", "header YoY from a loss is an absolute change");
assert(
  formatYoy(lossHeader.yoy, "money") === "n/m · +$11 vs prior year",
  "loss-to-profit YoY prints n/m and the dollar change",
);

const marginHeader = chartHeaderStats(
  [
    { period: "2020", fcfMargin: 0.1 },
    { period: "2024", fcfMargin: 0.12 },
    { period: "2025", fcfMargin: 0.15 },
  ],
  "fcfMargin",
  "margin",
);
close(marginHeader.latest, 0.15, "margin header latest stays a ratio");
close(marginHeader.yoyPoints, 3, "margin header YoY is percentage points");
close(marginHeader.vsFiveYearsPoints, 5, "margin header vs 5y ago is percentage points");

const trends: TickerTrendPoint[] = [
  {
    period: "2020",
    freeCashFlow: 8,
    grossMargin: 0.4,
    operatingMargin: 0.2,
    netMargin: 0.1,
    fcfMargin: 0.11,
  },
  {
    period: "2025",
    freeCashFlow: 12,
    grossMargin: 0.42,
    operatingMargin: 0.22,
    netMargin: 0.12,
    fcfMargin: 0.16,
  },
];
const summary = buildPastSummary(decade, trends);
assert(summary.bestYear != null, "best year is labeled from revenue growth");
assert(summary.worstYear != null, "worst year is labeled from revenue growth");
assert(
  (summary.bestYear?.growth ?? 0) >= (summary.worstYear?.growth ?? 0),
  "best year growth is at least the worst year",
);
close(summary.fcfMarginPointChange, 5, "FCF margin trend is latest vs 5y ago in points");
assert(summary.revenueCagr5y.value != null, "summary includes revenue 5y CAGR");
assert(summary.revenueCagr10y.years === 10, "summary 10y CAGR uses a true 10-year span when present");
assert(
  slowestYearLabel(summary.worstYear?.growth) === "Slowest year · revenue growth",
  "an all-growth window labels the minimum as Slowest year",
);

const domain = chartDomain([-4, 10, null]);
assert(domain[0] < -4, "domain pads below the most negative value");
assert(domain[1] > 10, "domain pads above the max");
assert(domain[0] < 0 && domain[1] > 0, "domain includes zero when values cross it");
const positiveDomain = chartDomain([10, 20, 30]);
assert(positiveDomain[0] === 0, "all-positive domain stays at zero");
assert(positiveDomain[1] > 30, "all-positive domain pads above the max");

console.log("past metrics ok");
