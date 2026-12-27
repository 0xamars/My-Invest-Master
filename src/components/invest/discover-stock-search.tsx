"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { TickerAutocomplete } from "@/components/ticker/ticker-autocomplete";
import { investTickerPath } from "@/lib/chrome/nav";
import { DISCOVER_SEARCH_DEBOUNCE_MS } from "@/lib/invest/discover-typeahead";
import { searchAssetsFromApi } from "@/lib/portfolio/asset-search-client";
import { normalizeTickerSymbol } from "@/lib/ticker/symbol";
import type { AssetCatalogItem } from "@/types/portfolio";

export function DiscoverStockSearch() {
  const router = useRouter();
  const [query, setQuery] = useState("");

  function openStock(symbol: string) {
    setQuery("");
    router.push(investTickerPath(symbol));
  }

  async function onSubmitTyped(raw: string) {
    const ticker = normalizeTickerSymbol(raw);
    try {
      const results = await searchAssetsFromApi(raw.trim(), "stock");
      const exact = ticker
        ? results.find((item) => item.symbol === ticker)
        : undefined;
      const symbol = exact?.symbol ?? results[0]?.symbol ?? ticker;
      if (symbol) openStock(symbol);
    } catch {
      if (ticker) openStock(ticker);
    }
  }

  function onSelect(asset: AssetCatalogItem) {
    openStock(asset.symbol);
  }

  return (
    <div
      className="mt-4 max-w-xl"
      data-discover-search-debounce={DISCOVER_SEARCH_DEBOUNCE_MS}
    >
      <TickerAutocomplete
        value={query}
        onValueChange={setQuery}
        onSelect={onSelect}
        onSubmitTyped={onSubmitTyped}
        placeholder="Name or ticker"
        ariaLabel="Search a public stock by name or ticker"
        clearOnSelect
        inputClassName="h-11 rounded-[var(--radius)] border-border bg-muted/40 text-base md:text-sm"
      />
    </div>
  );
}
