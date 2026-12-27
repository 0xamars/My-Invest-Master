"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bitcoin, TrendingUp } from "lucide-react";
import { TickerAutocomplete } from "@/components/ticker/ticker-autocomplete";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  buildAnalysisHref,
  type AnalysisAssetType,
} from "@/lib/analysis/types";
import { searchAssetsFromApi } from "@/lib/portfolio/asset-search-client";
import { cn } from "@/lib/utils";
import { isWatchlistAssetType } from "@/types/watchlist";
import type { AssetCatalogItem } from "@/types/portfolio";

type AnalysisTickerSearchProps = {
  /** Prefill search mode from the current page asset type. */
  defaultType?: AnalysisAssetType;
  /** Current symbol — selecting the same ticker just closes the menu. */
  currentSymbol?: string;
  currentType?: AnalysisAssetType;
  className?: string;
};

export function AnalysisTickerSearch({
  defaultType = "stock",
  currentSymbol,
  currentType,
  className,
}: AnalysisTickerSearchProps) {
  const router = useRouter();
  const [mode, setMode] = useState<AnalysisAssetType>(defaultType);
  const [query, setQuery] = useState("");

  useEffect(() => {
    setMode(defaultType);
  }, [defaultType]);

  useEffect(() => {
    setQuery("");
  }, [currentSymbol, currentType]);

  function openTicker(asset: AssetCatalogItem) {
    if (!isWatchlistAssetType(asset.type)) return;
    const same =
      asset.symbol.toUpperCase() === currentSymbol?.toUpperCase() &&
      asset.type === (currentType ?? defaultType);
    setQuery("");
    if (same) return;
    router.push(buildAnalysisHref(asset.symbol, asset.type, asset.priceId));
  }

  async function onSubmitTyped(raw: string) {
    try {
      const results = await searchAssetsFromApi(raw.trim(), mode);
      const typed = raw.trim().toUpperCase();
      const exact = results.find((item) => item.symbol === typed);
      const hit = exact ?? results[0];
      if (hit) openTicker(hit);
    } catch {
      // Keep the typed query so the user can try again.
    }
  }

  return (
    <div className={cn("relative z-30 w-full max-w-md", className)}>
      <div className="flex items-center gap-2">
        <Tabs
          value={mode}
          onValueChange={(value) => {
            if (value === "stock" || value === "crypto") {
              setMode(value);
              setQuery("");
            }
          }}
        >
          <TabsList className="h-9 shrink-0">
            <TabsTrigger value="stock" className="gap-1 px-2.5 text-xs">
              <TrendingUp className="size-3.5" />
              <span className="hidden sm:inline">Stock</span>
            </TabsTrigger>
            <TabsTrigger value="crypto" className="gap-1 px-2.5 text-xs">
              <Bitcoin className="size-3.5" />
              <span className="hidden sm:inline">Crypto</span>
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <TickerAutocomplete
          value={query}
          onValueChange={setQuery}
          onSelect={openTicker}
          onSubmitTyped={onSubmitTyped}
          assetType={mode}
          placeholder={mode === "stock" ? "Switch ticker…" : "Switch crypto…"}
          ariaLabel="Search another ticker to analyze"
          clearOnSelect
          inputClassName="h-9 text-sm"
        />
      </div>
    </div>
  );
}
