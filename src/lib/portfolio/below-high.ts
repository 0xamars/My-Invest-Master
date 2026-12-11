import type { AssetType } from "@/types/portfolio";

/** Bars that start within this many days of the fetch window are truncated. */
const FULL_HISTORY_GAP_MS = 45 * 24 * 60 * 60 * 1000;

export type BelowHighColumnLabel = "Below all-time high" | "Below 6-year high";

export type CloseBar = {
  time: number;
  close: number;
};

/**
 * Highest daily close in the bars we actually have.
 * Returns null when there is no usable close.
 */
export function highestCloseFromBars(
  bars: readonly CloseBar[],
): { highestClose: number; earliestTime: number } | null {
  let highest = -Infinity;
  let earliest = Infinity;
  for (const bar of bars) {
    if (Number.isFinite(bar.close) && bar.close > highest) highest = bar.close;
    if (Number.isFinite(bar.time) && bar.time < earliest) earliest = bar.time;
  }
  if (!Number.isFinite(highest) || highest <= 0 || !Number.isFinite(earliest)) {
    return null;
  }
  return { highestClose: highest, earliestTime: earliest };
}

/**
 * True when the first bar starts well after the history window, so the
 * window holds the name's whole life. A series that begins on the window
 * edge is truncated to about six years.
 */
export function historyCoversFullLife(
  earliestTimeMs: number,
  windowStartIso: string,
): boolean {
  const start = Date.parse(`${windowStartIso}T00:00:00.000Z`);
  if (!Number.isFinite(start) || !Number.isFinite(earliestTimeMs)) return false;
  return earliestTimeMs > start + FULL_HISTORY_GAP_MS;
}

/**
 * price / highest close − 1, as a percent.
 * Crypto, cash, custom, or missing inputs return null. Never a stand-in zero.
 * A real zero means the price is exactly at the highest close.
 */
export function belowHighPercent(input: {
  assetType: AssetType;
  price: number | null;
  highestClose: number | null;
}): number | null {
  if (input.assetType !== "stock") return null;
  if (input.price == null || !Number.isFinite(input.price) || input.price <= 0) {
    return null;
  }
  if (
    input.highestClose == null ||
    !Number.isFinite(input.highestClose) ||
    input.highestClose <= 0
  ) {
    return null;
  }
  return (input.price / input.highestClose - 1) * 100;
}

export function belowHighColumnLabel(
  rows: readonly { percent: number | null; fullHistory: boolean }[],
): BelowHighColumnLabel {
  const known = rows.filter((row) => row.percent != null);
  if (known.length > 0 && known.every((row) => row.fullHistory)) {
    return "Below all-time high";
  }
  return "Below 6-year high";
}

export function belowHighRowLabel(fullHistory: boolean): BelowHighColumnLabel {
  return fullHistory ? "Below all-time high" : "Below 6-year high";
}
