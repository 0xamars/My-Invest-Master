/**
 * Past-tab growth, change, and label helpers.
 * Missing or non-positive CAGR inputs stay n/a. Values are never invented.
 */
import { TICKER_UNKNOWN } from "@/lib/ticker/format";
import type { TickerChartPoint, TickerTrendPoint } from "@/lib/ticker/score-types";

export const PAST_NA = "n/a";
export const PAST_NM = "n/m";

export type PastMetricKind = "money" | "eps" | "margin";

export type YoyChange =
  | { status: "pct"; value: number }
  | { status: "abs"; value: number }
  | { status: "nm" }
  | { status: "na" };

export type YearExtreme = {
  year: string;
  growth: number;
};

export type SeriesCagr = {
  value: number | null;
  years: number | null;
};

export type PastSummary = {
  revenueCagr5y: SeriesCagr;
  revenueCagr10y: SeriesCagr;
  epsCagr5y: SeriesCagr;
  epsCagr10y: SeriesCagr;
  fcfMarginLatest: number | null;
  fcfMarginFiveYearsAgo: number | null;
  fcfMarginPointChange: number | null;
  bestYear: YearExtreme | null;
  worstYear: YearExtreme | null;
};

export type ChartHeaderStats = {
  latest: number | null;
  latestYear: string | null;
  yoy: YoyChange;
  yoyPoints: number | null;
  cagr5y: SeriesCagr;
  cagr10y: SeriesCagr;
  vsFiveYearsPoints: number | null;
};

const EMPTY_CAGR: SeriesCagr = { value: null, years: null };

const YEAR_RE = /^(\d{4})/;

export function fiscalYearKey(period: string | null | undefined): string | null {
  if (!period) return null;
  const match = period.trim().match(YEAR_RE);
  return match?.[1] ?? null;
}

/** Fiscal year labels are always four digits, e.g. 2016. */
export function formatFiscalYear(period: string | null | undefined): string {
  return fiscalYearKey(period) ?? TICKER_UNKNOWN;
}

export function quarterNumber(
  period: string | null | undefined,
  date?: string | null,
): number | null {
  const fromPeriod = period?.trim().toUpperCase().match(/^Q([1-4])$/);
  if (fromPeriod) return Number(fromPeriod[1]);
  const monthSource = date ?? period ?? "";
  const monthMatch = monthSource.match(/^\d{4}-(\d{2})/);
  if (!monthMatch) return null;
  const month = Number(monthMatch[1]);
  if (month >= 1 && month <= 3) return 1;
  if (month <= 6) return 2;
  if (month <= 9) return 3;
  if (month <= 12) return 4;
  return null;
}

/** Quarterly labels stay consistent: 2016 Q4. */
export function formatQuarterLabel(
  year: string | null | undefined,
  quarter: number | null,
): string {
  const fy = fiscalYearKey(year);
  if (!fy || quarter == null) return TICKER_UNKNOWN;
  return `${fy} Q${quarter}`;
}

export function asFinite(value: number | null | undefined): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

/** Margins from statements are ratios (0.23). Values already in percent stay as-is. */
export function asMarginRatio(value: number | null | undefined): number | null {
  const n = asFinite(value);
  if (n == null) return null;
  return Math.abs(n) > 1.5 ? n / 100 : n;
}

/**
 * Compound annual growth. n/a when years are missing, non-positive,
 * or either endpoint is missing or <= 0.
 */
export function cagr(
  start: number | null | undefined,
  end: number | null | undefined,
  years: number | null | undefined,
): number | null {
  const from = asFinite(start);
  const to = asFinite(end);
  const span = asFinite(years);
  if (from == null || to == null || span == null) return null;
  if (span <= 0 || from <= 0 || to <= 0) return null;
  const value = (to / from) ** (1 / span) - 1;
  return Number.isFinite(value) ? value : null;
}

/**
 * Year-over-year change. A zero, negative, or sign-flipping base is not a percent.
 * Those cases keep the absolute change so the label can say n/m.
 */
export function yoyChangeSafe(
  latest: number | null | undefined,
  prior: number | null | undefined,
): YoyChange {
  const now = asFinite(latest);
  const then = asFinite(prior);
  if (now == null || then == null) return { status: "na" };
  if (then === 0) return { status: "nm" };
  if (then < 0 || now < 0) return { status: "abs", value: now - then };
  const value = (now - then) / then;
  return Number.isFinite(value) ? { status: "pct", value } : { status: "na" };
}

/** Margin change in percentage points. */
export function marginPointChange(
  latest: number | null | undefined,
  prior: number | null | undefined,
): number | null {
  const now = asMarginRatio(latest);
  const then = asMarginRatio(prior);
  if (now == null || then == null) return null;
  const points = (now - then) * 100;
  return Number.isFinite(points) ? points : null;
}

function trimCompact(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 100) return abs.toFixed(0);
  const text = abs.toFixed(1);
  return text.endsWith(".0") ? text.slice(0, -2) : text;
}

export function formatCompactMoney(value: number | null | undefined): string {
  const n = asFinite(value);
  if (n == null) return TICKER_UNKNOWN;
  const abs = Math.abs(n);
  const sign = n < 0 ? "-" : "";
  if (abs >= 1_000_000_000_000) return `${sign}$${trimCompact(abs / 1_000_000_000_000)}T`;
  if (abs >= 1_000_000_000) return `${sign}$${trimCompact(abs / 1_000_000_000)}B`;
  if (abs >= 1_000_000) return `${sign}$${trimCompact(abs / 1_000_000)}M`;
  if (abs >= 1_000) return `${sign}$${trimCompact(abs / 1_000)}K`;
  if (abs === 0) return "$0";
  return `${sign}$${abs.toFixed(abs >= 10 ? 0 : 2)}`;
}

export function formatEps(value: number | null | undefined): string {
  const n = asFinite(value);
  if (n == null) return TICKER_UNKNOWN;
  const sign = n < 0 ? "-" : "";
  return `${sign}$${Math.abs(n).toFixed(2)}`;
}

export function formatMarginPct(value: number | null | undefined): string {
  const ratio = asMarginRatio(value);
  if (ratio == null) return TICKER_UNKNOWN;
  return `${(ratio * 100).toFixed(1)}%`;
}

export function formatSignedPercent(value: number | null | undefined): string {
  const n = asFinite(value);
  if (n == null) return PAST_NA;
  const pct = n * 100;
  const sign = pct > 0 ? "+" : "";
  return `${sign}${pct.toFixed(1)}%`;
}

export function formatCagr(value: number | null | undefined): string {
  return value == null || !Number.isFinite(value) ? PAST_NA : formatSignedPercent(value);
}

export function formatPoints(value: number | null | undefined): string {
  const n = asFinite(value);
  if (n == null) return PAST_NA;
  const sign = n > 0 ? "+" : "";
  return `${sign}${n.toFixed(1)} pp`;
}

export function formatAbsoluteChange(
  value: number,
  kind: PastMetricKind,
): string {
  if (kind === "eps") {
    const sign = value > 0 ? "+" : value < 0 ? "-" : "";
    return `${sign}$${Math.abs(value).toFixed(2)}`;
  }
  const sign = value > 0 ? "+" : "";
  return `${sign}${formatCompactMoney(value)}`;
}

export function formatYoy(
  change: YoyChange,
  kind: PastMetricKind,
): string {
  if (change.status === "na") return PAST_NA;
  if (change.status === "nm") return PAST_NM;
  if (change.status === "abs") {
    return `${PAST_NM} · ${formatAbsoluteChange(change.value, kind)} vs prior year`;
  }
  return formatSignedPercent(change.value);
}

export function formatCagrSpanLabel(
  metric: string,
  years: number | null | undefined,
  fallbackYears: number,
): string {
  const span = years != null && years > 0 ? years : fallbackYears;
  return `${metric} ${span}y`;
}

export function slowestYearLabel(growth: number | null | undefined): string {
  if (growth != null && growth >= 0) return "Slowest year · revenue growth";
  return "Worst year · revenue growth";
}

export function formatMetricValue(
  value: number | null | undefined,
  kind: PastMetricKind,
): string {
  if (kind === "money") return formatCompactMoney(value);
  if (kind === "eps") return formatEps(value);
  return formatMarginPct(value);
}

export function formatAxisValue(
  value: number,
  kind: PastMetricKind,
): string {
  if (!Number.isFinite(value)) return "";
  if (kind === "margin") return `${Math.round(value * 100)}%`;
  if (kind === "eps") return formatEps(value);
  return formatCompactMoney(value);
}

type YearPoint = { period: string };

function yearNumber(period: string): number | null {
  const year = fiscalYearKey(period);
  if (!year) return null;
  const n = Number(year);
  return Number.isFinite(n) ? n : null;
}

export function fillAnnualGaps<T extends YearPoint>(
  points: T[],
  empty: (year: string) => T,
): T[] {
  const numbered = points
    .map((point) => ({ point, year: yearNumber(point.period) }))
    .filter((row): row is { point: T; year: number } => row.year != null)
    .sort((a, b) => a.year - b.year);
  if (numbered.length === 0) return points;
  const byYear = new Map<number, T>();
  for (const row of numbered) {
    if (!byYear.has(row.year)) {
      byYear.set(row.year, { ...row.point, period: String(row.year) });
    }
  }
  const min = numbered[0]!.year;
  const max = numbered[numbered.length - 1]!.year;
  const filled: T[] = [];
  for (let year = min; year <= max; year += 1) {
    filled.push(byYear.get(year) ?? empty(String(year)));
  }
  return filled;
}

export function emptyChartPoint(year: string): TickerChartPoint {
  return { period: year, revenue: null, netIncome: null, epsDiluted: null };
}

export function emptyTrendPoint(year: string): TickerTrendPoint {
  return {
    period: year,
    freeCashFlow: null,
    grossMargin: null,
    operatingMargin: null,
    netMargin: null,
    fcfMargin: null,
  };
}

function sortedByYear<T extends YearPoint>(points: T[]): T[] {
  return [...points].sort((a, b) => {
    const ay = yearNumber(a.period) ?? 0;
    const by = yearNumber(b.period) ?? 0;
    return ay - by;
  });
}

function pointForYear<T extends YearPoint>(points: T[], year: number): T | null {
  return points.find((point) => yearNumber(point.period) === year) ?? null;
}

function latestYear<T extends YearPoint>(points: T[]): number | null {
  const years = points
    .map((point) => yearNumber(point.period))
    .filter((year): year is number => year != null);
  return years.length ? Math.max(...years) : null;
}

function oldestYear<T extends YearPoint>(points: T[]): number | null {
  const years = points
    .map((point) => yearNumber(point.period))
    .filter((year): year is number => year != null);
  return years.length ? Math.min(...years) : null;
}

function readNumber(point: object | null, key: string): number | null {
  if (!point) return null;
  return asFinite((point as Record<string, unknown>)[key] as number | null);
}

export function seriesCagr<T extends YearPoint>(
  points: T[],
  key: string,
  lookbackYears: number,
): number | null {
  return seriesCagrSpan(points, key, lookbackYears, lookbackYears).value;
}

/**
 * CAGR over a requested lookback. Uses T and T-N when that year exists.
 * If it does not, falls back to the oldest year and reports the actual span.
 * Never labels a shorter span as the requested N-year rate.
 */
export function seriesCagrSpan<T extends YearPoint>(
  points: T[],
  key: string,
  lookbackYears: number,
  minSpan: number,
): SeriesCagr {
  const ordered = sortedByYear(points);
  const endYear = latestYear(ordered);
  if (endYear == null) return EMPTY_CAGR;
  const exactStartYear = endYear - lookbackYears;
  const exactPoint = pointForYear(ordered, exactStartYear);
  const end = readNumber(pointForYear(ordered, endYear), key);
  if (exactPoint != null) {
    const exact = cagr(readNumber(exactPoint, key), end, lookbackYears);
    return exact == null ? EMPTY_CAGR : { value: exact, years: lookbackYears };
  }

  const startYear = oldestYear(ordered);
  if (startYear == null) return EMPTY_CAGR;
  const span = endYear - startYear;
  if (span < minSpan || span >= lookbackYears) return EMPTY_CAGR;
  const start = readNumber(pointForYear(ordered, startYear), key);
  const value = cagr(start, end, span);
  return value == null ? EMPTY_CAGR : { value, years: span };
}

export function seriesCagr5y<T extends YearPoint>(
  points: T[],
  key: string,
): SeriesCagr {
  return seriesCagrSpan(points, key, 5, 5);
}

/** 10-year window uses T-10 when present; otherwise the oldest year if the span is at least 8. */
export function seriesCagr10y<T extends YearPoint>(
  points: T[],
  key: string,
): SeriesCagr {
  return seriesCagrSpan(points, key, 10, 8);
}

export function revenueGrowthExtremes(
  points: TickerChartPoint[],
): { best: YearExtreme | null; worst: YearExtreme | null } {
  const ordered = sortedByYear(points);
  const scored: YearExtreme[] = [];
  for (let i = 1; i < ordered.length; i += 1) {
    const prior = ordered[i - 1]!;
    const current = ordered[i]!;
    const priorYear = yearNumber(prior.period);
    const currentYear = yearNumber(current.period);
    if (priorYear == null || currentYear == null || currentYear !== priorYear + 1) {
      continue;
    }
    const change = yoyChangeSafe(current.revenue, prior.revenue);
    if (change.status !== "pct") continue;
    scored.push({ year: formatFiscalYear(current.period), growth: change.value });
  }
  if (scored.length === 0) return { best: null, worst: null };
  let best = scored[0]!;
  let worst = scored[0]!;
  for (const row of scored) {
    if (row.growth > best.growth) best = row;
    if (row.growth < worst.growth) worst = row;
  }
  return { best, worst };
}

export function buildPastSummary(
  annual: TickerChartPoint[],
  trends: TickerTrendPoint[],
): PastSummary {
  const filledAnnual = fillAnnualGaps(annual, emptyChartPoint);
  const filledTrends = fillAnnualGaps(trends, emptyTrendPoint);
  const endYear = latestYear(filledTrends) ?? latestYear(filledAnnual);
  const latestFcf =
    endYear == null ? null : readNumber(pointForYear(filledTrends, endYear), "fcfMargin");
  const priorFcf =
    endYear == null
      ? null
      : readNumber(pointForYear(filledTrends, endYear - 5), "fcfMargin");
  const extremes = revenueGrowthExtremes(filledAnnual);
  return {
    revenueCagr5y: seriesCagr5y(filledAnnual, "revenue"),
    revenueCagr10y: seriesCagr10y(filledAnnual, "revenue"),
    epsCagr5y: seriesCagr5y(filledAnnual, "epsDiluted"),
    epsCagr10y: seriesCagr10y(filledAnnual, "epsDiluted"),
    fcfMarginLatest: asMarginRatio(latestFcf),
    fcfMarginFiveYearsAgo: asMarginRatio(priorFcf),
    fcfMarginPointChange: marginPointChange(latestFcf, priorFcf),
    bestYear: extremes.best,
    worstYear: extremes.worst,
  };
}

export function sequentialHeaderStats<T extends YearPoint>(
  points: T[],
  key: string,
  kind: PastMetricKind,
): ChartHeaderStats {
  const latestPoint = points[points.length - 1] ?? null;
  const priorPoint = points[points.length - 2] ?? null;
  const latest = readNumber(latestPoint, key);
  const prior = readNumber(priorPoint, key);
  if (kind === "margin") {
    return {
      latest: asMarginRatio(latest),
      latestYear: latestPoint?.period ?? null,
      yoy: { status: "na" },
      yoyPoints: marginPointChange(latest, prior),
      cagr5y: EMPTY_CAGR,
      cagr10y: EMPTY_CAGR,
      vsFiveYearsPoints: null,
    };
  }
  return {
    latest,
    latestYear: latestPoint?.period ?? null,
    yoy: yoyChangeSafe(latest, prior),
    yoyPoints: null,
    cagr5y: EMPTY_CAGR,
    cagr10y: EMPTY_CAGR,
    vsFiveYearsPoints: null,
  };
}

export function chartHeaderStats<T extends YearPoint>(
  points: T[],
  key: string,
  kind: PastMetricKind,
): ChartHeaderStats {
  const ordered = sortedByYear(points);
  const endYear = latestYear(ordered);
  const latestPoint = endYear == null ? null : pointForYear(ordered, endYear);
  const priorPoint = endYear == null ? null : pointForYear(ordered, endYear - 1);
  const fivePoint = endYear == null ? null : pointForYear(ordered, endYear - 5);
  const latest = readNumber(latestPoint, key);
  const prior = readNumber(priorPoint, key);
  const five = readNumber(fivePoint, key);
  if (kind === "margin") {
    return {
      latest: asMarginRatio(latest),
      latestYear: endYear == null ? null : String(endYear),
      yoy: { status: "na" },
      yoyPoints: marginPointChange(latest, prior),
      cagr5y: EMPTY_CAGR,
      cagr10y: EMPTY_CAGR,
      vsFiveYearsPoints: marginPointChange(latest, five),
    };
  }
  return {
    latest,
    latestYear: endYear == null ? null : String(endYear),
    yoy: yoyChangeSafe(latest, prior),
    yoyPoints: null,
    cagr5y: seriesCagr5y(ordered, key),
    cagr10y: seriesCagr10y(ordered, key),
    vsFiveYearsPoints: null,
  };
}

export function chartDomain(
  values: Array<number | null | undefined>,
  options?: { includeZero?: boolean; padRatio?: number },
): [number, number] {
  const nums = values.filter((value): value is number => asFinite(value) != null);
  const includeZero = options?.includeZero ?? true;
  const padRatio = options?.padRatio ?? 0.12;
  if (nums.length === 0) return includeZero ? [0, 1] : [0, 1];
  let min = Math.min(...nums);
  let max = Math.max(...nums);
  if (includeZero) {
    min = Math.min(min, 0);
    max = Math.max(max, 0);
  }
  if (min === max) {
    const bump = Math.abs(min) * 0.1 || 1;
    min -= bump;
    max += bump;
  }
  const pad = (max - min) * padRatio;
  const low = min >= 0 ? 0 : min - pad;
  const high = max <= 0 ? 0 : max + pad;
  return [low, high];
}

export function hasNegative(values: Array<number | null | undefined>): boolean {
  return values.some((value) => {
    const n = asFinite(value);
    return n != null && n < 0;
  });
}
