import { isFmpConfigured } from "@/lib/market-data/config";
import { isFmpRateLimited } from "@/lib/market-data/fmp/client";
import {
  toFmpCryptoSymbol,
  toQuoteSymbol,
} from "@/lib/market-data/fmp/symbols";
import { canonicalDailyFrom } from "@/lib/market-data/fmp/history";
import { getCachedQuotes } from "@/lib/market-data/warehouse/cached-quotes";
import { getCachedOhlcBars } from "@/lib/market-data/warehouse/cached-history";
import {
  fiscalDateFromRow,
  fmpFetchFinancialEstimatesAnnual,
  fmpFetchFinancialScores,
  fmpFetchGrowth,
  fmpFetchIncome,
  fmpFetchKeyMetricsTtm,
  fmpFetchQuoteChange,
  fmpFetchRatiosTtm,
  fmpFetchStreetConsensusBundle,
  periodLabelFromRow,
} from "@/lib/market-data/warehouse/fmp-ingest";
import * as store from "@/lib/market-data/warehouse/store";
import {
  DATASET_TTL_MS,
  ESTIMATES_EMPTY_TOKEN,
  STREET_CONSENSUS_EMPTY_TOKEN,
  emptyRetryTtl,
  isFresh,
  newestTimestamp,
  type WarehouseDataset,
} from "@/lib/market-data/warehouse/ttl";
import type { JsonRow } from "@/lib/market-data/warehouse/types";
import {
  highestCloseFromBars,
  historyCoversFullLife,
} from "@/lib/portfolio/below-high";
import { isE2eTestMode } from "@/lib/e2e/mode";
import { e2eWatchlistCompareRow } from "@/lib/e2e/watchlist-fixtures";
import { assembleWatchlistCells } from "@/lib/watchlist/assemble";
import type { WatchlistCompareRow } from "@/lib/watchlist/present";

const FILL_LIMIT = 2;

export type CompareRequestItem = {
  symbol: string;
  name: string;
  asset: "stock" | "crypto";
};

type CacheHit<T> = {
  value: T;
  updatedAt: string | null;
  hasData: boolean;
};

function fmpSymbol(symbol: string, asset: "stock" | "crypto"): string {
  const upper = symbol.trim().toUpperCase();
  return asset === "crypto" ? toFmpCryptoSymbol(upper) : toQuoteSymbol(upper);
}

function asRows(data: JsonRow | JsonRow[] | null): JsonRow[] {
  if (!data) return [];
  if (store.isEmptyMarker(data)) return [];
  const rows = Array.isArray(data) ? data : [data];
  return rows.filter((row) => row && row.__empty !== true);
}

function asRow(data: JsonRow | JsonRow[] | null): JsonRow | null {
  return asRows(data)[0] ?? null;
}

function minTime(values: Array<string | null>): string | null {
  let best: string | null = null;
  let bestTime = Number.POSITIVE_INFINITY;
  for (const value of values) {
    if (!value) continue;
    const time = Date.parse(value);
    if (!Number.isFinite(time)) continue;
    if (time < bestTime) {
      bestTime = time;
      best = value;
    }
  }
  return best;
}

async function settle<T>(input: {
  symbol: string;
  dataset: WarehouseDataset;
  fill: boolean;
  emptyToken?: string;
  read: () => Promise<CacheHit<T>>;
  isEmpty: (value: T) => boolean;
  fetchFmp: () => Promise<T>;
  write: (value: T) => Promise<void>;
}): Promise<{ value: T; updatedAt: string | null; stale: boolean }> {
  const cached = await input.read();
  const refresh = await store.getRefreshState(input.symbol, input.dataset);
  const checkedAt = newestTimestamp(
    refresh?.last_success_at,
    refresh?.last_attempt_at,
  );
  const emptyConfirmed = input.emptyToken
    ? refresh?.error_message === input.emptyToken
    : refresh?.status === "empty" ||
      refresh?.error_message === "fmp_empty" ||
      refresh?.error_message?.startsWith("fmp_empty") === true;
  const ttl = DATASET_TTL_MS[input.dataset];
  const dataFresh =
    cached.hasData &&
    (isFresh(cached.updatedAt, ttl) ||
      (checkedAt != null && isFresh(checkedAt, ttl)));
  const emptyFresh =
    emptyConfirmed && checkedAt != null && isFresh(checkedAt, emptyRetryTtl(input.dataset));
  const fresh = dataFresh || emptyFresh;
  if (fresh || !input.fill) {
    return {
      value: cached.value,
      updatedAt: cached.updatedAt ?? checkedAt,
      stale: !fresh,
    };
  }
  if (!isFmpConfigured() || isFmpRateLimited()) {
    return { value: cached.value, updatedAt: cached.updatedAt, stale: false };
  }

  try {
    const fetched = await input.fetchFmp();
    if (!input.isEmpty(fetched)) {
      await input.write(fetched);
      await store.upsertRefreshState({
        symbol: input.symbol,
        dataset: input.dataset,
        status: "ok",
        success: true,
      });
      return {
        value: fetched,
        updatedAt: new Date().toISOString(),
        stale: false,
      };
    }
    await store.upsertRefreshState({
      symbol: input.symbol,
      dataset: input.dataset,
      status: "empty",
      errorMessage: input.emptyToken ?? "fmp_empty",
      success: true,
    });
    return {
      value: cached.hasData ? cached.value : fetched,
      updatedAt: cached.hasData ? cached.updatedAt : new Date().toISOString(),
      stale: false,
    };
  } catch {
    return { value: cached.value, updatedAt: cached.updatedAt, stale: false };
  }
}

async function loadStatements(
  symbol: string,
  period: "annual" | "quarter",
  fill: boolean,
): Promise<{ rows: JsonRow[]; updatedAt: string | null; stale: boolean }> {
  const dataset: WarehouseDataset =
    period === "annual" ? "income_annual" : "income_quarter";
  const limit = period === "annual" ? 4 : 5;
  const loaded = await settle<JsonRow[]>({
    symbol,
    dataset,
    fill,
    read: async () => {
      const { rows, updatedAt } = await store.readStatements(
        symbol,
        "income",
        period,
      );
      const live = rows.filter((row) => row.__empty !== true);
      return { value: live, updatedAt, hasData: live.length > 0 };
    },
    isEmpty: (rows) => rows.length === 0,
    fetchFmp: () => fmpFetchIncome(symbol, period, limit),
    write: async (rows) => {
      await store.writeStatements({
        symbol,
        statementType: "income",
        periodType: period,
        rows: rows.map((data) => ({
          fiscalDate: fiscalDateFromRow(data),
          periodLabel: periodLabelFromRow(data),
          data,
        })),
      });
    },
  });
  return { rows: loaded.value, updatedAt: loaded.updatedAt, stale: loaded.stale };
}

async function loadRatios(symbol: string, fill: boolean) {
  return settle<JsonRow | null>({
    symbol,
    dataset: "ratios_ttm",
    fill,
    read: async () => {
      const ratios = await store.readRatios(symbol, "ttm");
      const row = ratios.rows.find((item) => item.__empty !== true) ?? null;
      if (row) return { value: row, updatedAt: ratios.updatedAt, hasData: true };
      const metrics = await store.readMetrics(symbol, "ratios_ttm");
      const fallback = asRow(metrics.data);
      return {
        value: fallback,
        updatedAt: newestTimestamp(metrics.updatedAt, metrics.asOf),
        hasData: fallback != null,
      };
    },
    isEmpty: (row) => row == null,
    fetchFmp: async () => (await fmpFetchRatiosTtm(symbol))[0] ?? null,
    write: async (row) => {
      if (!row) return;
      await store.writeRatios({
        symbol,
        periodType: "ttm",
        rows: [{ fiscalDate: "1970-01-01", data: row }],
      });
      await store.writeMetrics({ symbol, dataset: "ratios_ttm", data: row });
    },
  });
}

async function loadKeyMetrics(symbol: string, fill: boolean) {
  return settle<JsonRow | null>({
    symbol,
    dataset: "key_metrics_ttm",
    fill,
    read: async () => {
      const metrics = await store.readMetrics(symbol, "key_metrics_ttm");
      const row = asRow(metrics.data);
      return {
        value: row,
        updatedAt: newestTimestamp(metrics.updatedAt, metrics.asOf),
        hasData: row != null,
      };
    },
    isEmpty: (row) => row == null,
    fetchFmp: async () => (await fmpFetchKeyMetricsTtm(symbol))[0] ?? null,
    write: async (row) => {
      if (!row) return;
      await store.writeMetrics({
        symbol,
        dataset: "key_metrics_ttm",
        data: row,
      });
    },
  });
}

async function loadGrowth(symbol: string, fill: boolean) {
  return settle<JsonRow[]>({
    symbol,
    dataset: "growth",
    fill,
    read: async () => {
      const metrics = await store.readMetrics(symbol, "growth");
      const rows = asRows(metrics.data);
      return {
        value: rows,
        updatedAt: newestTimestamp(metrics.updatedAt, metrics.asOf),
        hasData: rows.length > 0,
      };
    },
    isEmpty: (rows) => rows.length === 0,
    fetchFmp: async () => {
      const growth = await fmpFetchGrowth(symbol);
      return [...growth.incomeGrowth, ...growth.financialGrowth];
    },
    write: async (rows) => {
      await store.writeMetrics({ symbol, dataset: "growth", data: rows });
    },
  });
}

async function loadEstimates(symbol: string, fill: boolean) {
  return settle<JsonRow[]>({
    symbol,
    dataset: "estimates",
    fill,
    emptyToken: ESTIMATES_EMPTY_TOKEN,
    read: async () => {
      const metrics = await store.readMetrics(symbol, "estimates");
      const rows = asRows(metrics.data);
      return {
        value: rows,
        updatedAt: newestTimestamp(metrics.updatedAt, metrics.asOf),
        hasData: rows.length > 0,
      };
    },
    isEmpty: (rows) => rows.length === 0,
    fetchFmp: () => fmpFetchFinancialEstimatesAnnual(symbol),
    write: async (rows) => {
      const existing = await store.readMetrics(symbol, "estimates");
      const prior = asRows(existing.data);
      const kept = prior.filter((row) => {
        const period = row.__period ?? row.period;
        return period !== "annual" && period !== "FY";
      });
      await store.writeMetrics({
        symbol,
        dataset: "estimates",
        data: [...rows, ...kept],
      });
    },
  });
}

async function loadScores(symbol: string, fill: boolean) {
  return settle<JsonRow | null>({
    symbol,
    dataset: "financial_scores",
    fill,
    read: async () => {
      const metrics = await store.readMetrics(symbol, "financial_scores");
      const row = asRow(metrics.data);
      return {
        value: row,
        updatedAt: newestTimestamp(metrics.updatedAt, metrics.asOf),
        hasData: row != null,
      };
    },
    isEmpty: (row) => row == null,
    fetchFmp: async () => (await fmpFetchFinancialScores(symbol))[0] ?? null,
    write: async (row) => {
      if (!row) return;
      await store.writeMetrics({
        symbol,
        dataset: "financial_scores",
        data: row,
      });
    },
  });
}

async function loadStreet(symbol: string, fill: boolean) {
  return settle<JsonRow | null>({
    symbol,
    dataset: "street_consensus",
    fill,
    emptyToken: STREET_CONSENSUS_EMPTY_TOKEN,
    read: async () => {
      const metrics = await store.readMetrics(
        symbol,
        "estimates",
        "street_consensus",
      );
      const row = asRow(metrics.data);
      return {
        value: row,
        updatedAt: newestTimestamp(metrics.updatedAt, metrics.asOf),
        hasData: row != null,
      };
    },
    isEmpty: (row) => row == null,
    fetchFmp: () => fmpFetchStreetConsensusBundle(symbol),
    write: async (row) => {
      if (!row) return;
      await store.writeMetrics({
        symbol,
        dataset: "estimates",
        periodType: "street_consensus",
        data: row,
      });
    },
  });
}

async function loadQuoteChange(symbol: string, fill: boolean) {
  return settle<JsonRow | null>({
    symbol,
    dataset: "quote_change",
    fill,
    read: async () => {
      const metrics = await store.readMetrics(symbol, "quote_change");
      const row = asRow(metrics.data);
      return {
        value: row,
        updatedAt: newestTimestamp(metrics.updatedAt, metrics.asOf),
        hasData: row != null,
      };
    },
    isEmpty: (row) => row == null,
    fetchFmp: () => fmpFetchQuoteChange(symbol),
    write: async (row) => {
      if (!row) return;
      await store.writeMetrics({
        symbol,
        dataset: "quote_change",
        data: row,
      });
    },
  });
}

async function loadHistory(symbol: string, fill: boolean) {
  const cached = await store.readPriceHistory(symbol, "daily");
  const refresh = await store.getRefreshState(symbol, "price_daily");
  const checkedAt = newestTimestamp(
    refresh?.last_success_at,
    refresh?.last_attempt_at,
  );
  const emptyConfirmed =
    refresh?.status === "empty" ||
    refresh?.error_message === "fmp_empty" ||
    refresh?.error_message?.startsWith("fmp_empty") === true;
  const hasData = cached.bars.length > 0;
  const fresh =
    (hasData && isFresh(cached.updatedAt, DATASET_TTL_MS.price_daily)) ||
    (emptyConfirmed &&
      checkedAt != null &&
      isFresh(checkedAt, emptyRetryTtl("price_daily")));
  if (fresh || !fill) {
    return {
      bars: cached.bars,
      updatedAt: cached.updatedAt ?? checkedAt,
      stale: !fresh,
    };
  }
  const bars = await getCachedOhlcBars(symbol, "daily");
  return {
    bars,
    updatedAt: new Date().toISOString(),
    stale: false,
  };
}

async function buildRow(
  item: CompareRequestItem,
  quote: {
    price: number | null;
    marketCap: number | null;
    yearHigh: number | null;
    priceAvg50: number | null;
    priceAvg200: number | null;
    updatedAt: string | null;
  } | null,
  fill: boolean,
): Promise<{ row: WatchlistCompareRow; stale: boolean }> {
  const symbol = fmpSymbol(item.symbol, item.asset);
  const stock = item.asset === "stock";
  if (fill) {
    await store.ensureMarketSymbol({
      symbol,
      name: item.name,
      assetType: item.asset,
    });
  }

  const blankRows: JsonRow[] = [];
  const [annual, quarter, ratios, metrics, growth, estimates, scores, street, change, history] =
    stock
      ? await Promise.all([
          loadStatements(symbol, "annual", fill),
          loadStatements(symbol, "quarter", fill),
          loadRatios(symbol, fill),
          loadKeyMetrics(symbol, fill),
          loadGrowth(symbol, fill),
          loadEstimates(symbol, fill),
          loadScores(symbol, fill),
          loadStreet(symbol, fill),
          loadQuoteChange(symbol, fill),
          loadHistory(symbol, fill),
        ])
      : [
          { rows: blankRows, updatedAt: null, stale: false },
          { rows: blankRows, updatedAt: null, stale: false },
          { value: null, updatedAt: null, stale: false },
          { value: null, updatedAt: null, stale: false },
          { value: blankRows, updatedAt: null, stale: false },
          { value: blankRows, updatedAt: null, stale: false },
          { value: null, updatedAt: null, stale: false },
          { value: null, updatedAt: null, stale: false },
          await loadQuoteChange(symbol, fill),
          { bars: [], updatedAt: null, stale: false },
        ];

  const summary = highestCloseFromBars(
    history.bars.map((bar) => ({ time: bar.time, close: bar.close })),
  );
  const fullHistory = summary
    ? historyCoversFullLife(summary.earliestTime, canonicalDailyFrom())
    : false;
  const stale = [
    annual.stale,
    quarter.stale,
    ratios.stale,
    metrics.stale,
    growth.stale,
    estimates.stale,
    scores.stale,
    street.stale,
    change.stale,
    history.stale,
  ].some(Boolean);

  const row: WatchlistCompareRow = {
    symbol: item.symbol.trim().toUpperCase(),
    name: item.name,
    asset: item.asset,
    price: quote?.price ?? null,
    marketCap: quote?.marketCap ?? null,
    asOf: minTime([
      quote?.updatedAt ?? null,
      annual.updatedAt,
      quarter.updatedAt,
      ratios.updatedAt,
      metrics.updatedAt,
      growth.updatedAt,
      estimates.updatedAt,
      scores.updatedAt,
      street.updatedAt,
      change.updatedAt,
      history.updatedAt,
    ]),
    fullHistory,
    pending: stale,
    cells: assembleWatchlistCells({
      asset: item.asset,
      price: quote?.price ?? null,
      marketCap: quote?.marketCap ?? null,
      yearHigh: quote?.yearHigh ?? null,
      priceAvg50: quote?.priceAvg50 ?? null,
      priceAvg200: quote?.priceAvg200 ?? null,
      ratios: ratios.value,
      keyMetrics: metrics.value,
      growthRows: growth.value,
      incomeAnnual: annual.rows,
      incomeQuarter: quarter.rows,
      estimates: estimates.value,
      scores: scores.value,
      street: street.value,
      quoteChange: change.value,
      highestClose: summary?.highestClose ?? null,
    }),
  };
  return { row, stale };
}

/**
 * Quotes are batched. Fundamentals are read from the shared warehouse.
 * `fill` refreshes stale datasets for at most two symbols so a page open
 * can paint from cache and finish the rest in the background.
 */
export async function loadWatchlistCompare(input: {
  items: CompareRequestItem[];
  fill: boolean;
}): Promise<{ rows: WatchlistCompareRow[]; pending: string[] }> {
  const items = input.items.slice(0, 40);
  if (isE2eTestMode()) {
    return {
      rows: items.map((item) =>
        e2eWatchlistCompareRow(item.symbol, item.name, item.asset),
      ),
      pending: [],
    };
  }
  const quotes = await getCachedQuotes(
    items.map((item) => ({ symbol: item.symbol, asset: item.asset })),
  );
  const stored = await store.readQuotes(
    items.map((item) => fmpSymbol(item.symbol, item.asset)),
  );
  const storedBySymbol = new Map(
    stored.map((row) => [row.symbol.toUpperCase(), row]),
  );

  const staleSymbols: string[] = [];
  const built = await Promise.all(
    items.map(async (item) => {
      const key = item.symbol.trim().toUpperCase();
      const quote = quotes.get(key) ?? quotes.get(item.symbol) ?? null;
      const storedRow = storedBySymbol.get(fmpSymbol(item.symbol, item.asset));
      const updatedAt = storedRow
        ? newestTimestamp(storedRow.as_of, storedRow.updated_at)
        : null;
      const result = await buildRow(
        { ...item, symbol: key },
        {
          price: quote?.price ?? null,
          marketCap: quote?.marketCap ?? null,
          yearHigh: quote?.week52High ?? null,
          priceAvg50: quote?.priceAvg50 ?? null,
          priceAvg200: quote?.priceAvg200 ?? null,
          updatedAt,
        },
        false,
      );
      if (result.stale) staleSymbols.push(key);
      return result.row;
    }),
  );

  if (!input.fill || staleSymbols.length === 0) {
    return { rows: built, pending: staleSymbols };
  }

  const fillSet = new Set(staleSymbols.slice(0, FILL_LIMIT));
  const rows = await Promise.all(
    built.map(async (row) => {
      if (!fillSet.has(row.symbol)) return row;
      const item = items.find(
        (candidate) => candidate.symbol.trim().toUpperCase() === row.symbol,
      );
      if (!item) return row;
      const quote = quotes.get(row.symbol) ?? null;
      const storedRow = storedBySymbol.get(fmpSymbol(item.symbol, item.asset));
      const refreshed = await buildRow(
        { ...item, symbol: row.symbol },
        {
          price: quote?.price ?? row.price,
          marketCap: quote?.marketCap ?? row.marketCap,
          yearHigh: quote?.week52High ?? null,
          priceAvg50: quote?.priceAvg50 ?? null,
          priceAvg200: quote?.priceAvg200 ?? null,
          updatedAt: storedRow
            ? newestTimestamp(storedRow.as_of, storedRow.updated_at)
            : row.asOf,
        },
        true,
      );
      return { ...refreshed.row, pending: false };
    }),
  );

  return {
    rows,
    pending: staleSymbols.filter((symbol) => !fillSet.has(symbol)),
  };
}
