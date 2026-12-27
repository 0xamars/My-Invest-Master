/**
 * Live ticker autocomplete: debounce, request order, keyboard, shaping.
 *   npx tsx --tsconfig tsconfig.json scripts/test-ticker-autocomplete-unit.mts
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  createLatestRequestGate,
  filterTickerSearchHits,
  moveTickerAutocompleteHighlight,
  normalizeTickerSearchQuery,
  rankTickerSearchHits,
  readAssetSearchApiResults,
  resolveTickerAutocompleteEnter,
  shapeAssetSearchApiResults,
  shapeTickerSearchResults,
  tickerSearchResultLabel,
  TICKER_AUTOCOMPLETE_DEBOUNCE_MS,
  TICKER_AUTOCOMPLETE_NO_HIGHLIGHT,
} from "../src/lib/ticker/autocomplete.ts";
import { mapFmpSearchHit } from "../src/lib/market-data/fmp/search.ts";
import { suggestSectorFromCatalog } from "../src/lib/portfolio/sectors.ts";
import type { AssetCatalogItem } from "../src/types/portfolio.ts";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function source(path: string): string {
  return readFileSync(join(process.cwd(), path), "utf8");
}

assert(
  TICKER_AUTOCOMPLETE_DEBOUNCE_MS >= 180 && TICKER_AUTOCOMPLETE_DEBOUNCE_MS <= 250,
  "live lookup debounce stays between 180 and 250 ms",
);

assert(
  normalizeTickerSearchQuery("  Broadcom   Inc ") === "Broadcom Inc",
  "query normalization trims and folds spaces",
);
assert(normalizeTickerSearchQuery("avgo") === "avgo", "symbol prefixes stay intact");

const appleHit = mapFmpSearchHit({
  symbol: "aapl",
  name: "Apple Inc.",
  exchange: "NASDAQ",
  type: "stock",
});
const broadcomHit = mapFmpSearchHit({
  symbol: "AVGO",
  name: "Broadcom Inc.",
  exchangeFullName: "NASDAQ",
  type: "stock",
});
const etfHit = mapFmpSearchHit({
  symbol: "SPY",
  name: "SPDR S&P 500 ETF Trust",
  exchange: "NYSE",
  type: "etf",
});
assert(appleHit && broadcomHit && etfHit, "FMP search hits map");
assert(
  suggestSectorFromCatalog(broadcomHit!) !== "NASDAQ",
  "an exchange name is not used as the holding sector",
);

const shaped = shapeAssetSearchApiResults([appleHit!, broadcomHit!, etfHit!, broadcomHit!]);
assert(shaped.length === 3, "API shaping dedupes symbols");
assert(shaped[1]?.symbol === "AVGO", "API shaping keeps the mapped symbol");
assert(shaped[1]?.exchange === "NASDAQ", "API shaping exposes the exchange");
assert(shaped[1]?.name === "Broadcom Inc.", "API shaping keeps the company name");
assert(shaped[2]?.category === "ETF", "ETF hits keep the ETF category");

const parsed = readAssetSearchApiResults({
  results: [
    {
      symbol: "avgo",
      name: "Broadcom Inc.",
      type: "stock",
      category: "Equity",
      subCategory: "NASDAQ",
      exchange: "NASDAQ",
    },
    { symbol: "", name: "Nope", type: "stock" },
    { nope: true },
  ],
});
assert(parsed.length === 1 && parsed[0]?.symbol === "AVGO", "client parser normalizes symbols");

const hits = rankTickerSearchHits(
  shapeTickerSearchResults([
    appleHit!,
    broadcomHit!,
    {
      symbol: "AVGOP",
      name: "Broadcom Preferred",
      type: "stock",
      category: "Equity",
      subCategory: "NASDAQ",
    } satisfies AssetCatalogItem,
  ]),
  "avgo",
);
assert(hits[0]?.symbol === "AVGO", "exact symbol ranks first");
assert(
  tickerSearchResultLabel(hits[0]!) === "AVGO · Broadcom Inc. · NASDAQ",
  "dropdown label is ticker, name, exchange",
);

const nameHits = filterTickerSearchHits(
  shapeTickerSearchResults([appleHit!, broadcomHit!]),
  "broadcom",
);
assert(
  nameHits.length === 1 && nameHits[0]?.symbol === "AVGO",
  "company-name filter keeps Broadcom",
);
assert(
  filterTickerSearchHits(shapeTickerSearchResults([appleHit!, broadcomHit!]), "apple")[0]
    ?.symbol === "AAPL",
  "company-name filter keeps Apple",
);

assert(
  moveTickerAutocompleteHighlight(TICKER_AUTOCOMPLETE_NO_HIGHLIGHT, 3, "down") === 0,
  "ArrowDown from no highlight selects the first row",
);
assert(
  moveTickerAutocompleteHighlight(TICKER_AUTOCOMPLETE_NO_HIGHLIGHT, 3, "up") === 2,
  "ArrowUp from no highlight selects the last row",
);
assert(moveTickerAutocompleteHighlight(0, 3, "down") === 1, "ArrowDown moves to the next row");
assert(moveTickerAutocompleteHighlight(0, 3, "up") === 2, "ArrowUp wraps");
assert(
  moveTickerAutocompleteHighlight(0, 0, "down") === TICKER_AUTOCOMPLETE_NO_HIGHLIGHT,
  "an empty list stays unhighlighted",
);

const enterHighlight = resolveTickerAutocompleteEnter({
  query: "avgo",
  hits,
  highlight: 0,
});
assert(
  enterHighlight.kind === "select" && enterHighlight.hit.symbol === "AVGO",
  "Enter selects the highlighted match",
);

const enterExact = resolveTickerAutocompleteEnter({
  query: "avgo",
  hits,
  highlight: TICKER_AUTOCOMPLETE_NO_HIGHLIGHT,
});
assert(
  enterExact.kind === "select" && enterExact.hit.symbol === "AVGO",
  "Enter on an exact symbol selects that match",
);

const enterTyped = resolveTickerAutocompleteEnter({
  query: "zzzz",
  hits: [],
  highlight: TICKER_AUTOCOMPLETE_NO_HIGHLIGHT,
});
assert(
  enterTyped.kind === "typed" && enterTyped.symbol === "ZZZZ",
  "Enter with no highlight submits the typed symbol",
);

const enterEmpty = resolveTickerAutocompleteEnter({
  query: "   ",
  hits,
  highlight: TICKER_AUTOCOMPLETE_NO_HIGHLIGHT,
});
assert(enterEmpty.kind === "empty", "Enter on a blank query does nothing");

const gate = createLatestRequestGate();
const applied: string[] = [];
async function delayedSearch(query: string, delayMs: number) {
  const requestId = gate.next();
  await new Promise((resolve) => setTimeout(resolve, delayMs));
  if (gate.isCurrent(requestId)) applied.push(query);
}
await Promise.all([delayedSearch("a", 40), delayedSearch("av", 25), delayedSearch("avgo", 5)]);
assert(applied.join(",") === "avgo", "a slower older response never overwrites a newer one");

const surfaces = [
  "src/components/ticker/ticker-lookup.tsx",
  "src/components/ticker/ticker-read-view.tsx",
  "src/components/invest/discover-stock-search.tsx",
  "src/components/invest/discover-search.tsx",
  "src/components/watchlist/add-watchlist-ticker-dialog.tsx",
  "src/components/portfolio/add-transaction-dialog.tsx",
  "src/components/options/add-options-transaction-dialog.tsx",
  "src/components/retirement/add-retirement-asset-dialog.tsx",
  "src/components/analysis/analysis-ticker-search.tsx",
];
for (const path of surfaces) {
  const text = source(path);
  assert(
    text.includes("TickerAutocomplete") || text.includes("TickerLookup"),
    `${path} uses the shared ticker autocomplete`,
  );
}

const autocomplete = source("src/components/ticker/ticker-autocomplete.tsx");
assert(autocomplete.includes("createPortal"), "dropdown portals out of overflow traps");
assert(autocomplete.includes("ArrowDown") && autocomplete.includes("ArrowUp"), "keyboard arrows");
assert(autocomplete.includes("Escape") && autocomplete.includes("Enter"), "Enter and Escape");
assert(autocomplete.includes("onMouseDown"), "mouse selection is pointer-safe");
assert(
  autocomplete.indexOf("onValueChange(clearOnSelect") <
    autocomplete.indexOf("onSelect(hit.item)"),
  "a pick fills the field before notifying the parent",
);
assert(autocomplete.includes("No matches"), "empty state copy");
assert(autocomplete.includes("/api/") === false, "the component talks to the shared search hook");

const hook = source("src/hooks/use-asset-search.ts");
assert(hook.includes("AbortController"), "stale in-flight lookups abort");
assert(hook.includes("TICKER_AUTOCOMPLETE_DEBOUNCE_MS"), "hook uses the shared debounce");
assert(hook.includes("searchAssetsFromApi"), "hook uses the existing search client");

const route = source("src/app/api/assets/search/route.ts");
assert(route.includes("fmpDisplayDeniedResponse"), "stock search still respects the display gate");
assert(route.includes("searchAssets"), "search still uses the cached asset helper");
assert(route.includes("shapeAssetSearchApiResults"), "search responses are shaped for the dropdown");
assert(!route.includes("yahoo"), "search does not add another vendor");

const lookup = source("src/components/ticker/ticker-lookup.tsx");
assert(lookup.includes("clearOnSelect"), "analysis search clears after a pick");
assert(lookup.includes("investTickerPath"), "analysis search opens /analysis/SYMBOL");

console.log("ticker autocomplete unit tests passed");
