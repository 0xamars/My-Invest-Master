"use client";

import { useEffect, useRef, useState } from "react";
import { uiErrorMessage } from "@/lib/market-data/display-gate";
import { searchAssetsFromApi } from "@/lib/portfolio/asset-search-client";
import {
  createLatestRequestGate,
  normalizeTickerSearchQuery,
  TICKER_AUTOCOMPLETE_DEBOUNCE_MS,
} from "@/lib/ticker/autocomplete";
import type { AssetCatalogItem, AssetType } from "@/types/portfolio";

export function useAssetSearch(query: string, type: AssetType, enabled: boolean) {
  const [results, setResults] = useState<AssetCatalogItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const gateRef = useRef(createLatestRequestGate());

  useEffect(() => {
    const trimmed = normalizeTickerSearchQuery(query);
    if (!enabled || !trimmed) {
      gateRef.current.next();
      setResults([]);
      setIsSearching(false);
      setError(null);
      return;
    }

    const requestId = gateRef.current.next();
    const controller = new AbortController();
    setIsSearching(true);
    setError(null);

    const timeout = window.setTimeout(() => {
      void searchAssetsFromApi(trimmed, type, controller.signal)
        .then((data) => {
          if (!gateRef.current.isCurrent(requestId)) return;
          setResults(data);
        })
        .catch((err: unknown) => {
          if (controller.signal.aborted) return;
          if (!gateRef.current.isCurrent(requestId)) return;
          setError(uiErrorMessage(err, "Search failed. Please try again."));
          setResults([]);
        })
        .finally(() => {
          if (!gateRef.current.isCurrent(requestId)) return;
          setIsSearching(false);
        });
    }, TICKER_AUTOCOMPLETE_DEBOUNCE_MS);

    return () => {
      controller.abort();
      window.clearTimeout(timeout);
    };
  }, [query, type, enabled]);

  return { results, isSearching, error };
}
