import { cycleTypeaheadIndex } from "@/lib/invest/discover-typeahead";
import type { AssetCatalogItem, AssetType } from "@/types/portfolio";

/** Live ticker lookup waits this long after the last keystroke. */
export const TICKER_AUTOCOMPLETE_DEBOUNCE_MS = 200;

/** No row is highlighted until the user arrows or hovers. */
export const TICKER_AUTOCOMPLETE_NO_HIGHLIGHT = -1;

const GENERIC_VENUE = new Set([
  "stock",
  "etf",
  "equity",
  "cryptocurrency",
  "crypto",
]);

export type TickerSearchHit = {
  symbol: string;
  name: string;
  exchange: string | null;
  type: AssetType;
  badge: "ETF" | "Crypto" | null;
  item: AssetCatalogItem;
};

export type AssetSearchApiResult = AssetCatalogItem & {
  exchange: string | null;
};

export type TickerAutocompleteEnterResult =
  | { kind: "select"; hit: TickerSearchHit }
  | { kind: "typed"; query: string; symbol: string | null }
  | { kind: "empty" };

/** Collapse whitespace so `  Broadcom   Inc ` and `Broadcom Inc` share a lookup. */
export function normalizeTickerSearchQuery(raw: string): string {
  return raw.trim().replace(/\s+/g, " ");
}

export function shouldApplyTickerSearchResponse(
  requestId: number,
  latestRequestId: number,
): boolean {
  return requestId === latestRequestId;
}

export function createLatestRequestGate() {
  let latest = 0;
  return {
    next(): number {
      latest += 1;
      return latest;
    },
    isCurrent(requestId: number): boolean {
      return shouldApplyTickerSearchResponse(requestId, latest);
    },
    get latest(): number {
      return latest;
    },
  };
}

export function moveTickerAutocompleteHighlight(
  current: number,
  count: number,
  direction: "up" | "down",
): number {
  if (count <= 0) return TICKER_AUTOCOMPLETE_NO_HIGHLIGHT;
  if (!Number.isFinite(current) || current < 0) {
    return direction === "down" ? 0 : count - 1;
  }
  return cycleTypeaheadIndex(current, count, direction);
}

export function tickerSearchExchange(item: AssetCatalogItem): string | null {
  if (item.type === "crypto") return null;
  const extra = item as AssetCatalogItem & { exchange?: string | null };
  const direct = extra.exchange?.trim();
  if (direct) return direct;
  const sub = item.subCategory?.trim();
  if (!sub) return null;
  if (GENERIC_VENUE.has(sub.toLowerCase())) return null;
  return sub;
}

export function tickerSearchBadge(
  item: AssetCatalogItem,
): "ETF" | "Crypto" | null {
  if (item.type === "crypto") return "Crypto";
  if (item.category === "ETF") return "ETF";
  return null;
}

export function shapeTickerSearchHit(item: AssetCatalogItem): TickerSearchHit {
  const symbol = item.symbol.trim().toUpperCase();
  return {
    symbol,
    name: item.name.trim() || symbol,
    exchange: tickerSearchExchange(item),
    type: item.type,
    badge: tickerSearchBadge(item),
    item: { ...item, symbol },
  };
}

export function shapeTickerSearchResults(
  items: readonly AssetCatalogItem[],
): TickerSearchHit[] {
  const seen = new Set<string>();
  const hits: TickerSearchHit[] = [];
  for (const item of items) {
    const symbol = item.symbol?.trim().toUpperCase();
    if (!symbol) continue;
    const key = `${symbol}:${item.type}:${item.priceId ?? ""}`;
    if (seen.has(key)) continue;
    seen.add(key);
    hits.push(shapeTickerSearchHit({ ...item, symbol }));
  }
  return hits;
}

export function rankTickerSearchHits(
  hits: readonly TickerSearchHit[],
  query: string,
): TickerSearchHit[] {
  const normalized = normalizeTickerSearchQuery(query);
  const symbolQuery = normalized.toUpperCase();
  const nameQuery = normalized.toLowerCase();
  return [...hits].sort((left, right) => {
    const score = (hit: TickerSearchHit) => {
      if (hit.symbol === symbolQuery) return 0;
      if (hit.symbol.startsWith(symbolQuery)) return 1;
      if (hit.name.toLowerCase().startsWith(nameQuery)) return 2;
      if (hit.name.toLowerCase().includes(nameQuery)) return 3;
      return 4;
    };
    const delta = score(left) - score(right);
    if (delta !== 0) return delta;
    return left.symbol.localeCompare(right.symbol);
  });
}

export function filterTickerSearchHits(
  hits: readonly TickerSearchHit[],
  query: string,
): TickerSearchHit[] {
  const normalized = normalizeTickerSearchQuery(query);
  if (!normalized) return [];
  const symbolQuery = normalized.toUpperCase();
  const nameQuery = normalized.toLowerCase();
  return hits.filter(
    (hit) =>
      hit.symbol.includes(symbolQuery) ||
      hit.name.toLowerCase().includes(nameQuery),
  );
}

export function tickerSearchResultLabel(hit: TickerSearchHit): string {
  return [hit.symbol, hit.name, hit.exchange].filter(Boolean).join(" · ");
}

export function resolveTickerAutocompleteEnter(input: {
  query: string;
  hits: readonly TickerSearchHit[];
  highlight: number;
}): TickerAutocompleteEnterResult {
  const query = normalizeTickerSearchQuery(input.query);
  if (!query) return { kind: "empty" };
  if (
    input.highlight >= 0 &&
    input.highlight < input.hits.length &&
    input.hits[input.highlight]
  ) {
    return { kind: "select", hit: input.hits[input.highlight]! };
  }
  const symbol = query.toUpperCase();
  const exact = input.hits.find((hit) => hit.symbol === symbol);
  if (exact) return { kind: "select", hit: exact };
  return {
    kind: "typed",
    query,
    symbol: /^[A-Z0-9][A-Z0-9.-]{0,15}$/.test(symbol) ? symbol : null,
  };
}

/** Keep existing catalog fields and add a dedicated exchange for the dropdown. */
export function shapeAssetSearchApiResults(
  results: readonly AssetCatalogItem[],
): AssetSearchApiResult[] {
  return shapeTickerSearchResults(results).map((hit) => ({
    ...hit.item,
    exchange: hit.exchange,
  }));
}

export function readAssetSearchApiResults(payload: unknown): AssetCatalogItem[] {
  if (!payload || typeof payload !== "object") return [];
  const results = (payload as { results?: unknown }).results;
  if (!Array.isArray(results)) return [];
  const items: AssetCatalogItem[] = [];
  for (const row of results) {
    if (!row || typeof row !== "object") continue;
    const record = row as Record<string, unknown>;
    const symbol =
      typeof record.symbol === "string" ? record.symbol.trim().toUpperCase() : "";
    if (!symbol) continue;
    const type = record.type;
    if (
      type !== "stock" &&
      type !== "crypto" &&
      type !== "custom" &&
      type !== "cash"
    ) {
      continue;
    }
    const name = typeof record.name === "string" && record.name.trim()
      ? record.name
      : symbol;
    const category =
      typeof record.category === "string" ? record.category : type;
    const exchange =
      typeof record.exchange === "string" ? record.exchange.trim() : "";
    const subCategory =
      typeof record.subCategory === "string" && record.subCategory.trim()
        ? record.subCategory
        : exchange || category;
    items.push({
      symbol,
      name,
      type,
      category,
      subCategory,
      priceId: typeof record.priceId === "string" ? record.priceId : undefined,
      logoUrl: typeof record.logoUrl === "string" ? record.logoUrl : undefined,
    });
  }
  return items;
}
