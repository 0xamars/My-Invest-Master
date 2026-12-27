/**
 * Forecast card geometry: 2Y history downsample, fan-cone layout,
 * right-axis pill collision, and analyst-rating needle.
 * Display-only. Never invents prices, counts, or history.
 */
import type { ForecastRatings } from "@/lib/analysis/forecast";
import type { OhlcBar } from "@/lib/analysis/rating/types";

/** Unix seconds sneak into cached rows. Charts compare against millisecond cutoffs. */
function normalizeHistoryTime(time: number): number {
  if (!Number.isFinite(time) || time <= 0) return time;
  if (time < 1e11) return time * 1000;
  return time;
}

export const FORECAST_HISTORY_MS = 2 * 365.25 * 24 * 60 * 60 * 1000;
export const FORECAST_HORIZON_MS = 365.25 * 24 * 60 * 60 * 1000;
export const FORECAST_PAST_FRACTION = 0.65;
export const FORECAST_WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export type ForecastHistoryPoint = {
  time: number;
  close: number;
};

export type ForecastPillId = "max" | "avg" | "current" | "min";

export type ForecastConeKind = "split" | "above" | "below" | "flat" | "none";

export type ForecastNeedle = {
  score: number;
  /** Degrees from the left end of the semicircle (180 = Strong Sell, 0 = Strong Buy). */
  angleDeg: number;
  label: string;
};

export type ForecastPillLayout = {
  id: ForecastPillId;
  price: number;
  /** Uncollided y of the price on the axis. */
  anchorY: number;
  /** Collision-resolved pill center y. */
  y: number;
};

const CONSENSUS_LABELS = [
  "Strong Buy",
  "Buy",
  "Hold",
  "Sell",
  "Strong Sell",
] as const;

export function downsampleForecastHistory(
  bars: Array<Pick<OhlcBar, "time" | "close"> | ForecastHistoryPoint>,
  nowMs: number = Date.now(),
): ForecastHistoryPoint[] {
  const cutoff = nowMs - FORECAST_HISTORY_MS;
  const window: ForecastHistoryPoint[] = [];
  for (const bar of bars) {
    const time = normalizeHistoryTime(bar.time);
    const close = bar.close;
    if (!Number.isFinite(time) || !Number.isFinite(close) || close <= 0) continue;
    if (time < cutoff || time > nowMs + 24 * 60 * 60 * 1000) continue;
    window.push({ time, close });
  }
  window.sort((a, b) => a.time - b.time);
  if (window.length <= 2) return window;

  const weekly: ForecastHistoryPoint[] = [];
  let bucket = -1;
  for (const point of window) {
    const key = Math.floor(point.time / FORECAST_WEEK_MS);
    if (key !== bucket) {
      weekly.push(point);
      bucket = key;
    } else {
      weekly[weekly.length - 1] = point;
    }
  }
  const first = window[0]!;
  const last = window[window.length - 1]!;
  if (weekly[0]?.time !== first.time) weekly.unshift(first);
  if (weekly[weekly.length - 1]?.time !== last.time) weekly.push(last);
  return weekly;
}

export function normalizeForecastHistory(raw: unknown): ForecastHistoryPoint[] {
  if (!Array.isArray(raw)) return [];
  const points: ForecastHistoryPoint[] = [];
  for (const row of raw) {
    if (!row || typeof row !== "object") continue;
    const time = normalizeHistoryTime(Number((row as { time?: unknown }).time));
    const close = Number((row as { close?: unknown }).close);
    if (!Number.isFinite(time) || !Number.isFinite(close) || close <= 0) continue;
    points.push({ time, close });
  }
  return points.sort((a, b) => a.time - b.time);
}

export function forecastPriceDomain(input: {
  history: ForecastHistoryPoint[];
  current: number | null;
  low: number | null;
  average: number | null;
  high: number | null;
}): { min: number; max: number } | null {
  const values: number[] = [];
  for (const point of input.history) {
    if (point.close > 0) values.push(point.close);
  }
  for (const value of [input.current, input.low, input.average, input.high]) {
    if (value != null && Number.isFinite(value) && value > 0) values.push(value);
  }
  if (values.length === 0) return null;
  let min = Math.min(...values);
  let max = Math.max(...values);
  if (max <= min) {
    const pad = Math.max(min * 0.04, 0.5);
    return { min: Math.max(0, min - pad), max: max + pad };
  }
  const pad = (max - min) * 0.08;
  min = Math.max(0, min - pad);
  max = max + pad;
  return { min, max };
}

export function priceToY(
  price: number,
  domain: { min: number; max: number },
  top: number,
  height: number,
): number {
  const span = domain.max - domain.min || 1;
  const t = (price - domain.min) / span;
  const clamped = Math.min(1, Math.max(0, t));
  return top + (1 - clamped) * height;
}

export function forecastConeKind(
  current: number | null,
  low: number | null,
  high: number | null,
): ForecastConeKind {
  if (
    current == null ||
    low == null ||
    high == null ||
    !(current > 0) ||
    !(low > 0) ||
    !(high > 0)
  ) {
    return "none";
  }
  if (low > current && high > current) return "above";
  if (high < current && low < current) return "below";
  if (low === current && high === current) return "flat";
  return "split";
}

export function avoidPillCollisions(
  items: Array<{ id: ForecastPillId; price: number; anchorY: number }>,
  bounds: { minY: number; maxY: number; gap: number },
): ForecastPillLayout[] {
  if (items.length === 0) return [];
  const gap = Math.max(1, bounds.gap);
  const sorted = items
    .map((item, index) => ({ ...item, index }))
    .sort((a, b) => a.anchorY - b.anchorY || a.index - b.index);

  const ys = sorted.map((item) => item.anchorY);
  for (let i = 1; i < ys.length; i += 1) {
    if (ys[i]! < ys[i - 1]! + gap) ys[i] = ys[i - 1]! + gap;
  }
  if (ys[ys.length - 1]! > bounds.maxY) {
    ys[ys.length - 1] = bounds.maxY;
    for (let i = ys.length - 2; i >= 0; i -= 1) {
      if (ys[i]! > ys[i + 1]! - gap) ys[i] = ys[i + 1]! - gap;
    }
  }
  if (ys[0]! < bounds.minY) {
    ys[0] = bounds.minY;
    for (let i = 1; i < ys.length; i += 1) {
      if (ys[i]! < ys[i - 1]! + gap) ys[i] = ys[i - 1]! + gap;
    }
  }

  return sorted.map((item, i) => ({
    id: item.id,
    price: item.price,
    anchorY: item.anchorY,
    y: ys[i]!,
  }));
}

export function layoutForecastPills(input: {
  current: number | null;
  low: number | null;
  average: number | null;
  high: number | null;
  domain: { min: number; max: number };
  top: number;
  height: number;
  pillHeight: number;
  gap?: number;
}): ForecastPillLayout[] {
  const items: Array<{ id: ForecastPillId; price: number; anchorY: number }> = [];
  const push = (id: ForecastPillId, price: number | null) => {
    if (price == null || !Number.isFinite(price) || price <= 0) return;
    items.push({
      id,
      price,
      anchorY: priceToY(price, input.domain, input.top, input.height),
    });
  };
  push("max", input.high);
  push("avg", input.average);
  push("current", input.current);
  push("min", input.low);

  const half = input.pillHeight / 2;
  return avoidPillCollisions(items, {
    minY: input.top + half,
    maxY: input.top + input.height - half,
    gap: input.pillHeight + (input.gap ?? 4),
  });
}

export function consensusNeedle(
  ratings: ForecastRatings | null | undefined,
): ForecastNeedle | null {
  if (!ratings || ratings.total <= 0) return null;
  const score =
    (1 * ratings.strongSell +
      2 * ratings.sell +
      3 * ratings.hold +
      4 * ratings.buy +
      5 * ratings.strongBuy) /
    ratings.total;
  if (!Number.isFinite(score)) return null;
  const clamped = Math.min(5, Math.max(1, score));
  const angleDeg = 180 - ((clamped - 1) / 4) * 180;
  const provider = ratings.consensus?.trim() ?? "";
  const matched = CONSENSUS_LABELS.find(
    (label) => label.toLowerCase() === provider.toLowerCase(),
  );
  return {
    score: clamped,
    angleDeg,
    label: matched ?? labelFromScore(clamped),
  };
}

export function labelFromScore(score: number): string {
  if (score >= 4.5) return "Strong Buy";
  if (score >= 3.5) return "Buy";
  if (score >= 2.5) return "Hold";
  if (score >= 1.5) return "Sell";
  return "Strong Sell";
}

export function priceTargetSummarySentence(input: {
  analystsCount: number | null | undefined;
  high: number | null | undefined;
  low: number | null | undefined;
  formatPrice: (value: number) => string;
}): string | null {
  const high =
    input.high != null && Number.isFinite(input.high) && input.high > 0
      ? input.high
      : null;
  const low =
    input.low != null && Number.isFinite(input.low) && input.low > 0
      ? input.low
      : null;
  if (high == null || low == null) return null;
  const n =
    input.analystsCount != null &&
    Number.isFinite(input.analystsCount) &&
    input.analystsCount > 0
      ? Math.round(input.analystsCount)
      : null;
  const max = input.formatPrice(high);
  const min = input.formatPrice(low);
  if (n != null) {
    const noun = n === 1 ? "analyst" : "analysts";
    return `The ${n} ${noun} offering 1-year price forecasts have a max estimate of ${max} and a min estimate of ${min}.`;
  }
  return `Analysts offering 1-year price forecasts have a max estimate of ${max} and a min estimate of ${min}.`;
}

export function formatForecastPrice(value: number): string {
  if (!Number.isFinite(value)) return "—";
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (abs >= 1000) {
    return `${sign}${abs.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
  return `${sign}${abs.toFixed(2)}`;
}

export function formatForecastAxis(value: number): string {
  if (!Number.isFinite(value)) return "—";
  const abs = Math.abs(value);
  if (abs >= 100) return abs.toFixed(0);
  if (abs >= 10) return abs.toFixed(1);
  return abs.toFixed(2);
}

export function formatForecastDelta(value: number): string {
  if (!Number.isFinite(value)) return "—";
  const sign = value > 0 ? "+" : value < 0 ? "-" : "";
  return `${sign}${formatForecastPrice(Math.abs(value))}`;
}

export function formatForecastPct(fraction: number): string {
  if (!Number.isFinite(fraction)) return "—";
  const pct = fraction * 100;
  const sign = pct > 0 ? "+" : "";
  return `${sign}${pct.toFixed(2)}%`;
}

export function targetDelta(
  target: number | null | undefined,
  current: number | null | undefined,
): { dollars: number; pct: number } | null {
  if (
    target == null ||
    current == null ||
    !Number.isFinite(target) ||
    !Number.isFinite(current) ||
    current <= 0
  ) {
    return null;
  }
  return { dollars: target - current, pct: (target - current) / current };
}

export function forecastPillText(input: {
  id: ForecastPillId;
  price: number;
  current: number | null;
}): string {
  const price = formatForecastPrice(input.price);
  if (input.id === "current") return `Current | ${price}`;
  const delta = targetDelta(input.price, input.current);
  const label =
    input.id === "max" ? "Max" : input.id === "avg" ? "Avg" : "Min";
  if (!delta) return `${label} | ${price}`;
  return `${label} ${formatForecastPct(delta.pct)} | ${price}`;
}

export function historySpanMs(history: ForecastHistoryPoint[]): number {
  if (history.length < 2) return 0;
  return history[history.length - 1]!.time - history[0]!.time;
}

export function pastWindowLabel(history: ForecastHistoryPoint[]): string {
  const span = historySpanMs(history);
  if (span >= FORECAST_HISTORY_MS * 0.75) return "PAST 2Y";
  if (span > 0) return "PAST";
  return "PAST 2Y";
}

export function forecastXTicks(input: {
  history: ForecastHistoryPoint[];
  nowMs?: number;
  stepMonths?: number;
}): Array<{ time: number; label: string; zone: "past" | "forecast" }> {
  const now = input.nowMs ?? Date.now();
  const lastHist = input.history[input.history.length - 1]?.time ?? now;
  const start =
    input.history[0]?.time ?? lastHist - FORECAST_HISTORY_MS;
  const end = lastHist + FORECAST_HORIZON_MS;
  const step = Math.max(1, input.stepMonths ?? 6);
  const ticks: Array<{ time: number; label: string; zone: "past" | "forecast" }> =
    [];
  const cursor = new Date(start);
  cursor.setUTCDate(1);
  cursor.setUTCHours(0, 0, 0, 0);
  if (cursor.getTime() < start) cursor.setUTCMonth(cursor.getUTCMonth() + 1);

  while (cursor.getTime() <= end) {
    const time = cursor.getTime();
    const month = cursor.getUTCMonth();
    const year = cursor.getUTCFullYear();
    const showYear = month === 0 || ticks.length === 0;
    const label = showYear
      ? String(year)
      : cursor.toLocaleString("en-US", { month: "short", timeZone: "UTC" });
    ticks.push({
      time,
      label,
      zone: time <= lastHist ? "past" : "forecast",
    });
    cursor.setUTCMonth(cursor.getUTCMonth() + step);
  }
  return ticks;
}

export function timeToPlotX(input: {
  time: number;
  pastStart: number;
  pastEnd: number;
  forecastEnd: number;
  plotWidth: number;
}): number {
  const pastW = input.plotWidth * FORECAST_PAST_FRACTION;
  if (input.time <= input.pastEnd) {
    const span = input.pastEnd - input.pastStart || 1;
    const t = (input.time - input.pastStart) / span;
    return Math.min(1, Math.max(0, t)) * pastW;
  }
  const span = input.forecastEnd - input.pastEnd || 1;
  const t = (input.time - input.pastEnd) / span;
  return pastW + Math.min(1, Math.max(0, t)) * (input.plotWidth - pastW);
}
