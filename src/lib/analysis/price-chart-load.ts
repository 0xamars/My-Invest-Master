/**
 * Load company Price chart series from cached FMP history.
 * 1Y stays on the warehouse daily cache so first paint stays fast.
 * 5Y/MAX fetch deeper EOD only when the cached window is short.
 * 1D uses FMP 5-min/15-min bars for the latest session.
 */
import {
  DEFAULT_PRICE_CHART_RANGE,
  historyCoversRange,
  periodDelta,
  prepareChartPoints,
  priceChartPeriodLabel,
  toPriceChartPoints,
  type PriceChartDelta,
  type PriceChartPoint,
  type PriceChartRange,
} from "@/lib/analysis/price-chart";
import type { OhlcBar } from "@/lib/analysis/rating/types";
import { isE2eTestMode } from "@/lib/e2e/mode";
import { isFmpConfigured } from "@/lib/market-data/config";
import { isFmpRateLimited } from "@/lib/market-data/fmp/client";
import {
  fetchFmpDailyBars,
  fetchFmpDailyBarsDeep,
  fetchFmpIntradayBars,
  normalizeOhlcTime,
} from "@/lib/market-data/fmp/history";
import { toFmpEquitySymbol } from "@/lib/market/csv";
import { getCachedOhlcBars } from "@/lib/market-data/warehouse/cached-history";
import * as store from "@/lib/market-data/warehouse/store";
import {
  isFresh,
  isUsableStale,
  PRICE_HISTORY_EMPTY_TOKEN,
} from "@/lib/market-data/warehouse/ttl";

export type PriceChartPayload = {
  range: PriceChartRange;
  points: PriceChartPoint[];
  delta: PriceChartDelta | null;
  periodLabel: string;
  source: "eod" | "intraday";
  intradayAvailable: boolean | null;
  unavailableReason: string | null;
};

const DAILY_MAX_TIMEFRAME = "daily_max";
const INTRADAY_TIMEFRAME = "intraday";
const DAILY_MAX_TTL_MS = 12 * 60 * 60_000;
const INTRADAY_TTL_MS = 5 * 60_000;
const INTRADAY_EMPTY_TTL_MS = 30 * 60_000;

const inflight = new Map<string, Promise<OhlcBar[]>>();

function withInflight(
  key: string,
  load: () => Promise<OhlcBar[]>,
): Promise<OhlcBar[]> {
  const pending = inflight.get(key);
  if (pending) return pending;
  const run = load().finally(() => {
    inflight.delete(key);
  });
  inflight.set(key, run);
  return run;
}

function normalizeBars(bars: OhlcBar[]): OhlcBar[] {
  return bars
    .map((bar) => ({ ...bar, time: normalizeOhlcTime(bar.time) }))
    .filter((bar) => Number.isFinite(bar.time) && bar.close > 0)
    .sort((a, b) => a.time - b.time);
}

async function persistBars(
  symbol: string,
  timeframe: string,
  bars: OhlcBar[],
  dataset: string,
): Promise<void> {
  try {
    await store.ensureMarketSymbols([
      {
        symbol,
        assetType:
          symbol.endsWith("USD") && symbol.length > 3 ? "crypto" : "stock",
      },
    ]);
    await store.ensureMarketSymbol({ symbol });
    await store.writePriceHistory({ symbol, timeframe, bars });
    await store.upsertRefreshState({
      symbol,
      dataset,
      status: "ok",
      success: true,
    });
  } catch {
    // A missing GRANT or warehouse outage must not drop bars we already have.
  }
}

async function persistEmpty(
  symbol: string,
  dataset: string,
): Promise<void> {
  try {
    await store.upsertRefreshState({
      symbol,
      dataset,
      status: "empty",
      errorMessage: PRICE_HISTORY_EMPTY_TOKEN,
      success: true,
    });
  } catch {
    // Negative cache is optional.
  }
}

async function loadCachedTimeframe(input: {
  symbol: string;
  timeframe: string;
  dataset: string;
  ttlMs: number;
  emptyTtlMs: number;
  fetchFresh: () => Promise<OhlcBar[]>;
}): Promise<OhlcBar[]> {
  return withInflight(`${input.timeframe}:${input.symbol}`, async () => {
    const [{ bars, updatedAt }, refresh] = await Promise.all([
      store.readPriceHistory(input.symbol, input.timeframe),
      store.getRefreshState(input.symbol, input.dataset),
    ]);
    const cached = normalizeBars(bars);
    const emptyConfirmed = refresh?.error_message === PRICE_HISTORY_EMPTY_TOKEN;
    const checkedAt = refresh?.last_success_at ?? refresh?.last_attempt_at ?? null;

    if (cached.length > 0 && isFresh(updatedAt, input.ttlMs)) return cached;
    if (
      emptyConfirmed &&
      cached.length === 0 &&
      checkedAt &&
      isFresh(checkedAt, input.emptyTtlMs)
    ) {
      return [];
    }

    const canFetch =
      (isFmpConfigured() || isE2eTestMode()) && !isFmpRateLimited();
    if (!canFetch) {
      return cached.length > 0 && isUsableStale(updatedAt, input.ttlMs)
        ? cached
        : [];
    }

    let fresh: OhlcBar[] = [];
    try {
      fresh = normalizeBars(await input.fetchFresh());
    } catch {
      fresh = [];
    }

    if (fresh.length > 0) {
      await persistBars(input.symbol, input.timeframe, fresh, input.dataset);
      return fresh;
    }

    await persistEmpty(input.symbol, input.dataset);
    if (cached.length > 0 && isUsableStale(updatedAt, input.ttlMs)) {
      return cached;
    }
    return [];
  });
}

async function loadDailyBars(symbol: string): Promise<OhlcBar[]> {
  const cached = await getCachedOhlcBars(symbol, "daily");
  if (cached.length >= 2) return cached;
  if (!(isFmpConfigured() || isE2eTestMode()) || isFmpRateLimited()) {
    return cached;
  }
  try {
    return normalizeBars(await fetchFmpDailyBars(symbol));
  } catch {
    return cached;
  }
}

async function loadDeepDailyBars(symbol: string): Promise<OhlcBar[]> {
  return loadCachedTimeframe({
    symbol,
    timeframe: DAILY_MAX_TIMEFRAME,
    dataset: "price_daily_max",
    ttlMs: DAILY_MAX_TTL_MS,
    emptyTtlMs: DAILY_MAX_TTL_MS,
    fetchFresh: () => fetchFmpDailyBarsDeep(symbol),
  });
}

async function loadIntradayBars(symbol: string): Promise<OhlcBar[]> {
  return loadCachedTimeframe({
    symbol,
    timeframe: INTRADAY_TIMEFRAME,
    dataset: "price_intraday",
    ttlMs: INTRADAY_TTL_MS,
    emptyTtlMs: INTRADAY_EMPTY_TTL_MS,
    fetchFresh: () => fetchFmpIntradayBars(symbol),
  });
}

function payload(input: {
  range: PriceChartRange;
  points: PriceChartPoint[];
  source: "eod" | "intraday";
  intradayAvailable: boolean | null;
  unavailableReason?: string | null;
}): PriceChartPayload {
  return {
    range: input.range,
    points: input.points,
    delta: periodDelta(input.points),
    periodLabel: priceChartPeriodLabel(input.range),
    source: input.source,
    intradayAvailable: input.intradayAvailable,
    unavailableReason: input.unavailableReason ?? null,
  };
}

export async function loadPriceChart(
  rawSymbol: string,
  range: PriceChartRange = DEFAULT_PRICE_CHART_RANGE,
  nowMs: number = Date.now(),
): Promise<PriceChartPayload> {
  const symbol = toFmpEquitySymbol(rawSymbol);
  if (!symbol) {
    return payload({
      range,
      points: [],
      source: range === "1D" ? "intraday" : "eod",
      intradayAvailable: range === "1D" ? false : null,
      unavailableReason: "Symbol is required",
    });
  }

  if (range === "1D") {
    const bars = await loadIntradayBars(symbol);
    const points = prepareChartPoints(bars, "1D", nowMs);
    if (points.length < 2) {
      return payload({
        range,
        points: [],
        source: "intraday",
        intradayAvailable: false,
        unavailableReason:
          "Intraday prices are unavailable for this ticker.",
      });
    }
    return payload({
      range,
      points,
      source: "intraday",
      intradayAvailable: true,
    });
  }

  let bars = await loadDailyBars(symbol);
  if (
    (range === "5Y" || range === "MAX") &&
    !historyCoversRange(bars, range, nowMs)
  ) {
    const deep = await loadDeepDailyBars(symbol);
    if (toPriceChartPoints(deep).length > toPriceChartPoints(bars).length) {
      bars = deep;
    }
  }

  const points = prepareChartPoints(bars, range, nowMs);
  return payload({
    range,
    points,
    source: "eod",
    intradayAvailable: null,
    unavailableReason:
      points.length < 2 ? "Price history unavailable for this range." : null,
  });
}
