"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { TickerAutocomplete } from "@/components/ticker/ticker-autocomplete";
import { investDiscoverPath } from "@/lib/chrome/nav";
import { searchAssetsFromApi } from "@/lib/portfolio/asset-search-client";
import { investTickerPath, normalizeTickerSymbol } from "@/lib/ticker/symbol";
import { cn } from "@/lib/utils";
import type { AssetCatalogItem } from "@/types/portfolio";

async function resolveSymbol(raw: string): Promise<string | null> {
  const ticker = normalizeTickerSymbol(raw);
  try {
    const results = await searchAssetsFromApi(raw.trim(), "stock");
    if (ticker) {
      const exact = results.find((item) => item.symbol === ticker);
      if (exact) return exact.symbol;
    }
    if (results[0]?.symbol) return results[0].symbol;
  } catch {
    // Fall through to the typed ticker.
  }
  return ticker;
}

export function TickerLookup({
  className,
  placeholder = "Name or ticker",
  destination = "ticker",
}: {
  className?: string;
  placeholder?: string;
  /** `discover` opens the company rating. The default opens the ticker read. */
  destination?: "ticker" | "discover";
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function hrefFor(symbol: string) {
    return destination === "discover"
      ? investDiscoverPath(symbol)
      : investTickerPath(symbol);
  }

  function openSymbol(symbol: string) {
    setQuery("");
    setError(null);
    router.push(hrefFor(symbol));
  }

  async function onSubmitTyped(raw: string) {
    const trimmed = raw.trim();
    if (!trimmed) {
      setError("Enter a name or ticker.");
      return;
    }
    setPending(true);
    setError(null);
    const symbol = await resolveSymbol(trimmed);
    setPending(false);
    if (!symbol) {
      setError("Enter a public name or ticker.");
      return;
    }
    openSymbol(symbol);
  }

  function onSelect(asset: AssetCatalogItem) {
    openSymbol(asset.symbol);
  }

  return (
    <div className={cn("space-y-1.5", className)}>
      <TickerAutocomplete
        value={query}
        onValueChange={(next) => {
          setQuery(next);
          if (error) setError(null);
        }}
        onSelect={onSelect}
        onSubmitTyped={onSubmitTyped}
        placeholder={placeholder}
        ariaLabel="Search a public stock by name or ticker"
        disabled={pending}
        clearOnSelect
        inputClassName="h-11 rounded-[var(--radius)] border-border bg-muted/40 text-sm"
      />
      {error ? (
        <p className="text-xs text-amber-600 dark:text-amber-400">{error}</p>
      ) : null}
    </div>
  );
}
