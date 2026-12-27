/**
 * Company Price chart ranges: slice cached FMP bars, period delta,
 * weekly downsample, and latest-session 1D. Never invents prices.
 */
import type { OhlcBar } from "@/lib/analysis/rating/types";
import { normalizeOhlcTime } from "@/lib/market-data/fmp/history";

export const PRICE_CHART_RANGES = [
  "1D",
  "1W",
  "1M",
  "3M",
  "YTD",
  "1Y",
  "5Y",
  "MAX",
] as const;

export type PriceChartRange = (typeof PRICE_CHART_RANGES)[number];

export const DEFAULT_PRICE_CHART_RANGE: PriceChartRange = "1Y";

export type PriceChartPoint = {
  time: number;
  close: number;
};

export type PriceChartDelta = {
  change: number;
  changePercent: number;
  start: number;
  end: number;
};

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEK_MS = 7 * DAY_MS;
const YEAR_MS = 365.25 * DAY_MS;

const RANGE_LOOKBACK_MS: Record<
  Exclude<PriceChartRange, "1D" | "YTD" | "MAX">,
  number
> = {
  "1W": 8 * DAY_MS,
  "1M": 35 * DAY_MS,
  "3M": 100 * DAY_MS,
  "1Y": 400 * DAY_MS,
  "5Y": 5.2 * YEAR_MS,
};

export function parsePriceChartRange(
  value: string | null | undefined,
): PriceChartRange {
  if (value && (PRICE_CHART_RANGES as readonly string[]).includes(value)) {
    return value as PriceChartRange;
  }
  return DEFAULT_PRICE_CHART_RANGE;
}

export function priceChartPeriodLabel(range: PriceChartRange): string {
  return range === "1D" ? "Latest session" : range;
}

export function marketDateKey(time: number): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(normalizeOhlcTime(time)));
}

export function toPriceChartPoints(
  bars: Array<Pick<OhlcBar, "time" | "close"> | PriceChartPoint>,
): PriceChartPoint[] {
  const points: PriceChartPoint[] = [];
  for (const bar of bars) {
    const time = normalizeOhlcTime(bar.time);
    const close = bar.close;
    if (!Number.isFinite(time) || time <= 0) continue;
    if (!Number.isFinite(close) || close <= 0) continue;
    points.push({ time, close });
  }
  points.sort((a, b) => a.time - b.time);
  return points;
}

export function ytdStartMs(nowMs: number): number {
  const year = new Date(nowMs).getUTCFullYear();
  return Date.UTC(year, 0, 1);
}

export function rangeStartMs(
  range: PriceChartRange,
  nowMs: number,
): number | null {
  if (range === "MAX" || range === "1D") return null;
  if (range === "YTD") return ytdStartMs(nowMs);
  return nowMs - RANGE_LOOKBACK_MS[range];
}

/** Keep bars on the latest New York session date present in the series. */
export function latestSessionPoints(
  bars: Array<Pick<OhlcBar, "time" | "close"> | PriceChartPoint>,
): PriceChartPoint[] {
  const points = toPriceChartPoints(bars);
  if (points.length === 0) return [];
  const lastKey = marketDateKey(points[points.length - 1]!.time);
  return points.filter((point) => marketDateKey(point.time) === lastKey);
}

export function slicePointsToRange(
  bars: Array<Pick<OhlcBar, "time" | "close"> | PriceChartPoint>,
  range: PriceChartRange,
  nowMs: number = Date.now(),
): PriceChartPoint[] {
  if (range === "1D") return latestSessionPoints(bars);
  const points = toPriceChartPoints(bars);
  if (range === "MAX") return points;
  const start = rangeStartMs(range, nowMs);
  if (start == null) return points;
  const sliced = points.filter((point) => point.time >= start);
  if (sliced.length >= 2) return sliced;
  // Short history: keep the last two real closes rather than inventing bars.
  if (points.length >= 2 && range !== "YTD") return points.slice(-2);
  return sliced;
}

export function periodDelta(
  points: PriceChartPoint[],
): PriceChartDelta | null {
  if (points.length < 2) return null;
  const start = points[0]!.close;
  const end = points[points.length - 1]!.close;
  if (!Number.isFinite(start) || !Number.isFinite(end) || start <= 0) {
    return null;
  }
  const change = end - start;
  return {
    change,
    changePercent: (change / start) * 100,
    start,
    end,
  };
}

/** Last close of each week, keeping the first and last real points. */
export function downsampleWeekly(
  points: PriceChartPoint[],
): PriceChartPoint[] {
  if (points.length <= 2) return points;
  const weekly: PriceChartPoint[] = [];
  let bucket = Number.NaN;
  for (const point of points) {
    const key = Math.floor(point.time / WEEK_MS);
    if (key !== bucket) {
      weekly.push(point);
      bucket = key;
    } else {
      weekly[weekly.length - 1] = point;
    }
  }
  const first = points[0]!;
  const last = points[points.length - 1]!;
  if (weekly[0]?.time !== first.time) weekly.unshift(first);
  if (weekly[weekly.length - 1]?.time !== last.time) weekly.push(last);
  return weekly;
}

export function prepareChartPoints(
  bars: Array<Pick<OhlcBar, "time" | "close"> | PriceChartPoint>,
  range: PriceChartRange,
  nowMs: number = Date.now(),
): PriceChartPoint[] {
  const sliced = slicePointsToRange(bars, range, nowMs);
  if (range === "5Y" || range === "MAX") return downsampleWeekly(sliced);
  return sliced;
}

export function historySpanMs(points: PriceChartPoint[]): number {
  if (points.length < 2) return 0;
  return points[points.length - 1]!.time - points[0]!.time;
}

export function historyCoversRange(
  bars: Array<Pick<OhlcBar, "time" | "close"> | PriceChartPoint>,
  range: PriceChartRange,
  nowMs: number = Date.now(),
): boolean {
  const points = toPriceChartPoints(bars);
  if (points.length < 2) return false;
  if (range === "1D") return false;
  if (range === "MAX") return historySpanMs(points) >= 6.2 * YEAR_MS;
  const start = rangeStartMs(range, nowMs);
  if (start == null) return true;
  return points[0]!.time <= start + 21 * DAY_MS;
}

/** Evenly spaced real timestamps so axis labels stay unique and uncrowded. */
export function pickPriceChartTicks(
  points: PriceChartPoint[],
  maxTicks = 5,
): number[] {
  if (points.length === 0) return [];
  const cap = Math.max(2, maxTicks);
  if (points.length <= cap) return points.map((point) => point.time);
  const ticks: number[] = [];
  for (let i = 0; i < cap; i += 1) {
    const index = Math.round((i * (points.length - 1)) / (cap - 1));
    const time = points[index]!.time;
    if (ticks[ticks.length - 1] !== time) ticks.push(time);
  }
  return ticks;
}

/** 1D bars are real clock times. Daily/weekly EOD bars are calendar dates at midnight UTC. */
function priceChartTimeZone(range: PriceChartRange): string {
  return range === "1D" ? "America/New_York" : "UTC";
}

export function formatPriceChartAxisTick(
  time: number,
  range: PriceChartRange,
): string {
  const date = new Date(normalizeOhlcTime(time));
  const timeZone = priceChartTimeZone(range);
  if (range === "1D") {
    return date.toLocaleTimeString("en-US", {
      timeZone,
      hour: "numeric",
      minute: "2-digit",
    });
  }
  if (range === "1W" || range === "1M" || range === "3M") {
    return date.toLocaleDateString("en-US", {
      timeZone,
      month: "short",
      day: "numeric",
    });
  }
  if (range === "5Y" || range === "MAX") {
    return date.toLocaleDateString("en-US", {
      timeZone,
      year: "numeric",
    });
  }
  return date.toLocaleDateString("en-US", {
    timeZone,
    month: "short",
    year: range === "1Y" || range === "YTD" ? "2-digit" : undefined,
  });
}

export function formatPriceChartTooltipTime(
  time: number,
  range: PriceChartRange,
): string {
  const date = new Date(normalizeOhlcTime(time));
  const timeZone = priceChartTimeZone(range);
  if (range === "1D") {
    return date.toLocaleString("en-US", {
      timeZone,
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  }
  return date.toLocaleDateString("en-US", {
    timeZone,
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/**
 * Period-delta percent. Keep 1 decimal for ordinary moves; use 2 decimals
 * when a nonzero change would otherwise round to signed 0.0%.
 */
export function formatPriceChartChangePercent(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  if (safe === 0 || Object.is(safe, -0)) return "0.0%";
  const digits = Math.abs(safe) < 0.1 ? 2 : 1;
  const rounded = Number(safe.toFixed(digits));
  if (rounded === 0) return "0.0%";
  const sign = rounded > 0 ? "+" : "";
  return `${sign}${rounded.toFixed(digits)}%`;
}
