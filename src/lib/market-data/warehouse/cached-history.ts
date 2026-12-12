import type { OhlcBar } from "@/lib/analysis/rating/types";
import { isFmpConfigured } from "@/lib/market-data/config";
import { isFmpRateLimited } from "@/lib/market-data/fmp/client";
import {
  fetchFmpDailyBars,
  fetchFmpHourlyBars,
  normalizeOhlcTime,
} from "@/lib/market-data/fmp/history";
import { toFmpEquitySymbol } from "@/lib/market/csv";
import { isE2eTestMode } from "@/lib/e2e/mode";
import * as store from "@/lib/market-data/warehouse/store";
import {
  DATASET_TTL_MS,
  emptyRetryTtl,
  isFresh,
  isUsableStale,
  newestTimestamp,
  PRICE_HISTORY_EMPTY_TOKEN,
  type WarehouseDataset,
} from "@/lib/market-data/warehouse/ttl";

export type HistoryTimeframe = "daily" | "hourly";

const DATASET: Record<HistoryTimeframe, WarehouseDataset> = {
  daily: "price_daily",
  hourly: "price_hourly",
};

const inflight = new Map<string, Promise<OhlcBar[]>>();

async function loadBars(
  symbol: string,
  timeframe: HistoryTimeframe,
): Promise<OhlcBar[]> {
  const dataset = DATASET[timeframe];
  const ttl = DATASET_TTL_MS[dataset];
  const emptyTtl = emptyRetryTtl(dataset);
  const [{ bars, updatedAt }, refresh] = await Promise.all([
    store.readPriceHistory(symbol, timeframe),
    store.getRefreshState(symbol, dataset),
  ]);
  const normalizedBars = bars.map((bar) => ({
    ...bar,
    time: normalizeOhlcTime(bar.time),
  }));
  const hasBars = normalizedBars.length > 0;
  const checkedAt = newestTimestamp(
    refresh?.last_success_at,
    refresh?.last_attempt_at,
  );
  const emptyConfirmed = refresh?.error_message === PRICE_HISTORY_EMPTY_TOKEN;

  if (hasBars && isFresh(updatedAt, ttl)) return normalizedBars;
  if (emptyConfirmed && checkedAt && isFresh(checkedAt, emptyTtl)) {
    return normalizedBars;
  }
  if (hasBars && checkedAt && isFresh(checkedAt, ttl)) return normalizedBars;

  const canFetch =
    (isFmpConfigured() || isE2eTestMode()) && !isFmpRateLimited();
  if (!canFetch) {
    return hasBars && isUsableStale(updatedAt, ttl) ? normalizedBars : [];
  }

  let fresh: OhlcBar[] = [];
  try {
    fresh =
      timeframe === "hourly"
        ? await fetchFmpHourlyBars(symbol)
        : await fetchFmpDailyBars(symbol);
  } catch {
    fresh = [];
  }

  if (fresh.length > 0) {
    try {
      await store.ensureMarketSymbols([
        {
          symbol,
          assetType:
            symbol.endsWith("USD") && symbol.length > 3 ? "crypto" : "stock",
        },
      ]);
      await store.ensureMarketSymbol({ symbol });
      await store.writePriceHistory({ symbol, timeframe, bars: fresh });
      await store.upsertRefreshState({
        symbol,
        dataset,
        status: "ok",
        success: true,
      });
    } catch {
      // A missing GRANT or warehouse outage must not drop bars we already have.
    }
    return fresh;
  }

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
  if (hasBars && isUsableStale(updatedAt, ttl)) return normalizedBars;
  return [];
}

/** Daily/hourly bars from `price_history`, refreshed through FMP when stale. */
export async function getCachedOhlcBars(
  symbol: string,
  timeframe: HistoryTimeframe,
): Promise<OhlcBar[]> {
  const upper = toFmpEquitySymbol(symbol);
  if (!upper) return [];
  const key = `${timeframe}:${upper}`;
  const pending = inflight.get(key);
  if (pending) return pending;
  const run = loadBars(upper, timeframe);
  inflight.set(key, run);
  try {
    return await run;
  } finally {
    inflight.delete(key);
  }
}
