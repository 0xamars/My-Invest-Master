/**
 * Trailing and forward growth math for Analysis.
 * TTM = latest 4 quarters vs the prior 4. MRQ = latest quarter vs year-ago quarter.
 * Forward growth is like-for-like: next FY estimate vs last completed FY actual.
 */
import type { JsonRow } from "@/lib/market-data/warehouse/types";
import { num } from "@/lib/market-data/fmp/client";

export type GrowthPeriodTag = "ttm" | "mrq" | "fy";

export type ResolvedGrowth = {
  value: number | null;
  period: GrowthPeriodTag | null;
};

type Row = JsonRow;

function pick(row: Row | null | undefined, ...keys: string[]): number | null {
  if (!row) return null;
  for (const key of keys) {
    const v = num(row[key]);
    if (v != null) return v;
  }
  return null;
}

export function yoyGrowth(
  latest: number | null,
  prior: number | null,
): number | null {
  if (latest == null || prior == null || prior === 0) return null;
  const g = (latest - prior) / Math.abs(prior);
  return Number.isFinite(g) ? g : null;
}

/** Sum a flow field across `count` quarterly rows starting at `start`. */
export function sumQuarterWindow(
  quarters: Row[],
  start: number,
  count: number,
  ...keys: string[]
): number | null {
  if (quarters.length < start + count) return null;
  let sum = 0;
  let found = 0;
  for (let i = start; i < start + count; i += 1) {
    const v = pick(quarters[i], ...keys);
    if (v == null) return null;
    sum += v;
    found += 1;
  }
  return found === count ? sum : null;
}

export function ttmSum(
  quarters: Row[],
  ...keys: string[]
): number | null {
  return sumQuarterWindow(quarters, 0, 4, ...keys);
}

export function priorTtmSum(
  quarters: Row[],
  ...keys: string[]
): number | null {
  return sumQuarterWindow(quarters, 4, 4, ...keys);
}

/** Latest 4 quarters vs the prior 4. Needs 8 quarterly rows with the field. */
export function ttmYoyGrowth(
  quarters: Row[],
  ...keys: string[]
): number | null {
  return yoyGrowth(ttmSum(quarters, ...keys), priorTtmSum(quarters, ...keys));
}

/** Latest quarter vs the same quarter a year earlier. */
export function mrqYoyGrowth(
  quarters: Row[],
  ...keys: string[]
): number | null {
  if (quarters.length < 5) return null;
  return yoyGrowth(pick(quarters[0], ...keys), pick(quarters[4], ...keys));
}

export function fyYoyGrowth(
  annual: Row[],
  ...keys: string[]
): number | null {
  if (annual.length < 2) return null;
  return yoyGrowth(pick(annual[0], ...keys), pick(annual[1], ...keys));
}

/**
 * Prefer TTM YoY from quarterly history. Fall back to FY only when
 * quarterly history cannot support a TTM comparison.
 */
export function resolveTrailingGrowth(input: {
  quarters: Row[];
  annual: Row[];
  packageGrowth?: number | null;
  keys: string[];
}): ResolvedGrowth {
  const ttm = ttmYoyGrowth(input.quarters, ...input.keys);
  if (ttm != null) return { value: ttm, period: "ttm" };
  const fy = fyYoyGrowth(input.annual, ...input.keys);
  if (fy != null) return { value: fy, period: "fy" };
  if (input.packageGrowth != null && Number.isFinite(input.packageGrowth)) {
    return { value: input.packageGrowth, period: "fy" };
  }
  return { value: null, period: null };
}

/** Next FY estimate vs last completed FY actual. Never vs TTM. */
export function likeForLikeForwardGrowth(
  nextFyEstimate: number | null | undefined,
  lastFyActual: number | null | undefined,
): number | null {
  if (nextFyEstimate == null || lastFyActual == null) return null;
  return yoyGrowth(nextFyEstimate, lastFyActual);
}

export function lastCompletedFiscalActual(
  annual: Row[],
  ...keys: string[]
): number | null {
  return pick(annual[0], ...keys);
}

export function ttmFreeCashFlow(quarters: Row[]): number | null {
  const reported = ttmSum(quarters, "freeCashFlow");
  if (reported != null) return reported;
  const ocf = ttmSum(quarters, "operatingCashFlow");
  const capex = ttmSum(quarters, "capitalExpenditure");
  if (ocf == null || capex == null) return null;
  return capex <= 0 ? ocf + capex : ocf - Math.abs(capex);
}

export function ttmFcfMargin(
  incomeQuarters: Row[],
  cashflowQuarters: Row[],
): number | null {
  const revenue = ttmSum(incomeQuarters, "revenue");
  const fcf = ttmFreeCashFlow(cashflowQuarters);
  if (revenue == null || revenue === 0 || fcf == null) return null;
  const m = fcf / revenue;
  return Number.isFinite(m) ? m : null;
}

export function latestQuarterLabel(row: Row | null | undefined): string | null {
  if (!row) return null;
  const period = typeof row.period === "string" ? row.period.trim() : "";
  const yearRaw =
    (typeof row.calendarYear === "string" && row.calendarYear) ||
    (typeof row.fiscalYear === "string" && row.fiscalYear) ||
    (typeof row.date === "string" ? row.date.slice(0, 4) : "");
  const year = yearRaw.trim();
  if (/^Q[1-4]$/i.test(period) && /^\d{4}$/.test(year)) {
    return `${period.toUpperCase()} ${year}`;
  }
  if (typeof row.date === "string" && /^\d{4}-\d{2}/.test(row.date)) {
    const month = Number(row.date.slice(5, 7));
    const y = row.date.slice(0, 4);
    if (month >= 1 && month <= 12) {
      const q = Math.ceil(month / 3);
      return `Q${q} ${y}`;
    }
  }
  if (/^\d{4}$/.test(year)) return `FY ${year}`;
  return null;
}

export function growthPeriodLabel(period: GrowthPeriodTag | null): string {
  if (period === "ttm") return "TTM YoY";
  if (period === "mrq") return "MRQ YoY";
  if (period === "fy") return "FY YoY";
  return "YoY";
}
