import type { OhlcBar } from "@/lib/analysis/rating/types";
import { fmpFetch, num } from "@/lib/market-data/fmp/client";
import { toFmpEquitySymbol } from "@/lib/market/csv";

type FmpIntradayRow = {
  date?: string;
  open?: number;
  high?: number;
  low?: number;
  close?: number;
  volume?: number;
};

/** Unix seconds sneak into cached rows. Charts compare against millisecond cutoffs. */
export function normalizeOhlcTime(time: number): number {
  if (!Number.isFinite(time) || time <= 0) return time;
  if (time < 1e11) return time * 1000;
  return time;
}

function tzOffsetMs(utcMs: number, timeZone: string): number {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    })
      .formatToParts(new Date(utcMs))
      .map((part) => [part.type, part.value]),
  );
  const asIfUtc = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    Number(parts.hour),
    Number(parts.minute),
    Number(parts.second),
  );
  return asIfUtc - utcMs;
}

function zonedLocalToUtcMs(localIso: string, timeZone: string): number {
  const asUtc = Date.parse(`${localIso}Z`);
  if (!Number.isFinite(asUtc)) return asUtc;
  const first = asUtc - tzOffsetMs(asUtc, timeZone);
  return asUtc - tzOffsetMs(first, timeZone);
}

/**
 * FMP daily dates are calendar days. Intraday stamps are exchange-local
 * without a zone, so treat naive datetimes as America/New_York.
 */
export function parseFmpMarketTime(raw: string): number {
  const trimmed = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return Date.parse(`${trimmed}T00:00:00Z`);
  }
  const match = trimmed.match(
    /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}(?::\d{2})?)$/,
  );
  if (!match) return normalizeOhlcTime(Date.parse(trimmed));
  const clock = match[2]!.length === 5 ? `${match[2]}:00` : match[2]!;
  return zonedLocalToUtcMs(`${match[1]}T${clock}`, "America/New_York");
}

function toBar(row: {
  date?: string;
  open?: number | null;
  high?: number | null;
  low?: number | null;
  close?: number | null;
  volume?: number | null;
}): OhlcBar | null {
  if (!row.date) return null;
  const time = normalizeOhlcTime(parseFmpMarketTime(row.date));
  const close = num(row.close) ?? num((row as { price?: unknown }).price);
  const open = num(row.open) ?? close;
  const high = num(row.high) ?? close;
  const low = num(row.low) ?? close;
  if (
    !Number.isFinite(time) ||
    close == null ||
    open == null ||
    high == null ||
    low == null ||
    close <= 0
  ) {
    return null;
  }
  return {
    time,
    open,
    high,
    low,
    close,
    volume: num(row.volume),
  };
}

/** Full EOD rows use close. The light chart uses price. Both are FMP. */
export function ohlcBarsFromFmpDailyPayload(
  data: unknown,
  options?: { from?: string },
): OhlcBar[] {
  const record =
    data && typeof data === "object"
      ? (data as { historical?: unknown })
      : null;
  const rows = Array.isArray(data)
    ? data
    : Array.isArray(record?.historical)
      ? record.historical
      : [];

  const cutoff = options?.from ? Date.parse(options.from) : null;
  const bars: OhlcBar[] = [];
  for (const row of rows) {
    if (!row || typeof row !== "object") continue;
    const bar = toBar(row as Parameters<typeof toBar>[0]);
    if (!bar) continue;
    if (cutoff != null && Number.isFinite(cutoff) && bar.time < cutoff) {
      continue;
    }
    bars.push(bar);
  }
  return bars.sort((a, b) => a.time - b.time);
}

/**
 * Canonical daily history window — month-rounded so cache keys stay stable
 * across the day and cover 5Y charts + technical series in one FMP call.
 */
export function canonicalDailyFrom(): string {
  const d = new Date();
  d.setFullYear(d.getFullYear() - 6);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}-01`;
}

/** Deep EOD window for MAX / short 5Y caches. Stable cache key. */
export function canonicalMaxFrom(): string {
  return "1970-01-01";
}

/**
 * Daily OHLC from FMP stable historical-price-eod/full.
 * Default request is the canonical ~6y window (one cache key per symbol),
 * then filters to `from` in memory when a shorter window is requested.
 * `deep` asks FMP for the full listed history used by MAX.
 */
async function readDailyPath(
  path: "/historical-price-eod/full" | "/historical-price-eod/light",
  symbol: string,
  options?: { from?: string; to?: string; deep?: boolean },
): Promise<OhlcBar[]> {
  const data = await fmpFetch<unknown>({
    path,
    query: {
      symbol,
      from: options?.deep ? canonicalMaxFrom() : canonicalDailyFrom(),
      to: options?.to,
    },
    revalidate: 3600,
  });
  return ohlcBarsFromFmpDailyPayload(data, { from: options?.from });
}

export async function fetchFmpDailyBars(
  symbol: string,
  options?: { from?: string; to?: string; deep?: boolean },
): Promise<OhlcBar[]> {
  const upper = toFmpEquitySymbol(symbol);
  if (!upper) return [];
  try {
    const full = await readDailyPath(
      "/historical-price-eod/full",
      upper,
      options,
    );
    if (full.length >= 2) return full;
  } catch {
    // Full history is missing on some keys. The light chart is still FMP.
  }
  try {
    return await readDailyPath("/historical-price-eod/light", upper, options);
  } catch {
    return [];
  }
}

export async function fetchFmpDailyBarsDeep(symbol: string): Promise<OhlcBar[]> {
  return fetchFmpDailyBars(symbol, { deep: true });
}

/**
 * Intraday bars (1hour). Used to build 4H confluence without inventing prices.
 */
export async function fetchFmpHourlyBars(
  symbol: string,
): Promise<OhlcBar[]> {
  const upper = toFmpEquitySymbol(symbol);
  if (!upper) return [];
  try {
    const rows = await fmpFetch<FmpIntradayRow[]>({
      path: "/historical-chart/1hour",
      query: { symbol: upper },
      revalidate: 900,
    });
    if (!Array.isArray(rows)) return [];
    const bars: OhlcBar[] = [];
    for (const row of rows) {
      const bar = toBar(row);
      if (bar) bars.push(bar);
    }
    return bars.sort((a, b) => a.time - b.time);
  } catch {
    return [];
  }
}

async function fetchFmpChartBars(
  symbol: string,
  interval: "5min" | "15min" | "1hour",
  revalidate: number,
): Promise<OhlcBar[]> {
  const upper = toFmpEquitySymbol(symbol);
  if (!upper) return [];
  try {
    const rows = await fmpFetch<FmpIntradayRow[]>({
      path: `/historical-chart/${interval}`,
      query: { symbol: upper },
      revalidate,
    });
    if (!Array.isArray(rows)) return [];
    const bars: OhlcBar[] = [];
    for (const row of rows) {
      const bar = toBar(row);
      if (bar) bars.push(bar);
    }
    return bars.sort((a, b) => a.time - b.time);
  } catch {
    return [];
  }
}

/**
 * Intraday bars for the company Price chart 1D range.
 * Prefers 5-min, then 15-min, both through the existing FMP client.
 */
export async function fetchFmpIntradayBars(symbol: string): Promise<OhlcBar[]> {
  const five = await fetchFmpChartBars(symbol, "5min", 120);
  if (five.length >= 2) return five;
  return fetchFmpChartBars(symbol, "15min", 180);
}

export async function fetchFmpAth(symbol: string): Promise<number | null> {
  // Reuse canonical daily cache — avoid a separate 30y pull.
  const bars = await fetchFmpDailyBars(symbol);
  let ath = 0;
  for (const bar of bars) {
    if (bar.high > ath) ath = bar.high;
  }
  return ath > 0 ? ath : null;
}
