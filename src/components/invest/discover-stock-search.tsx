"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { investDiscoverPath } from "@/lib/chrome/nav";
import { uiErrorMessage } from "@/lib/market-data/display-gate";
import {
  cycleTypeaheadIndex,
  DISCOVER_SEARCH_DEBOUNCE_MS,
} from "@/lib/invest/discover-typeahead";
import { searchAssetsFromApi } from "@/lib/portfolio/asset-search-client";
import type { AssetCatalogItem } from "@/types/portfolio";

export function DiscoverStockSearch() {
  const router = useRouter();
  const reactId = useId();
  const listId = `${reactId}-results`;
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<AssetCatalogItem[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestRef = useRef(0);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setOpen(false);
      setPending(false);
      setError(null);
      setActive(0);
      return;
    }

    const requestId = ++requestRef.current;
    setPending(true);
    const timer = window.setTimeout(() => {
      void searchAssetsFromApi(trimmed, "stock")
        .then((rows) => {
          if (requestId !== requestRef.current) return;
          setResults(rows);
          setActive(0);
          setError(null);
          setOpen(true);
        })
        .catch((err: unknown) => {
          if (requestId !== requestRef.current) return;
          setResults([]);
          setError(uiErrorMessage(err, "Search failed. Please try again."));
          setOpen(true);
        })
        .finally(() => {
          if (requestId === requestRef.current) setPending(false);
        });
    }, DISCOVER_SEARCH_DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (!open || results.length === 0) return;
    const option = document.getElementById(`${listId}-option-${active}`);
    option?.scrollIntoView({ block: "nearest" });
  }, [active, open, results.length, listId]);

  function openRating(symbol: string) {
    router.push(investDiscoverPath(symbol));
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
      return;
    }
    if (!open || results.length === 0) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((index) => cycleTypeaheadIndex(index, results.length, "down"));
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => cycleTypeaheadIndex(index, results.length, "up"));
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      const hit = results[active] ?? results[0];
      if (hit) openRating(hit.symbol);
    }
  }

  const showList = open && query.trim().length > 0;
  const activeId =
    showList && results[active] ? `${listId}-option-${active}` : undefined;

  return (
    <div className="mt-4 max-w-xl">
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onFocus={() => {
            if (query.trim()) setOpen(true);
          }}
          onKeyDown={onKeyDown}
          placeholder="Name or ticker"
          aria-label="Search a public stock by name or ticker"
          aria-autocomplete="list"
          aria-controls={listId}
          aria-expanded={showList}
          aria-activedescendant={activeId}
          role="combobox"
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="search"
          className="h-11 rounded-[var(--radius)] border-border bg-muted/40 pl-10 text-base md:text-sm"
        />
      </div>
      {showList ? (
        <ul
          id={listId}
          role="listbox"
          aria-label="Matching companies"
          className="mt-2 max-h-64 overflow-auto rounded-[var(--radius)] border border-border"
        >
          {results.length === 0 ? (
            <li className="px-3 py-3 text-sm text-muted-foreground" role="status">
              {pending ? "Searching…" : (error ?? "No matches.")}
            </li>
          ) : (
            results.map((asset, index) => {
              const selected = index === active;
              return (
                <li key={asset.symbol} role="presentation">
                  <button
                    id={`${listId}-option-${index}`}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    className={`flex min-h-11 w-full items-center gap-3 px-3 py-2 text-left text-sm focus-visible:outline-none ${
                      selected ? "bg-muted" : "hover:bg-muted/70"
                    }`}
                    onPointerDown={(event) => event.preventDefault()}
                    onMouseEnter={() => setActive(index)}
                    onClick={() => openRating(asset.symbol)}
                  >
                    <span className="font-semibold tracking-tight text-foreground">
                      {asset.symbol}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-muted-foreground">
                      {asset.name}
                    </span>
                  </button>
                </li>
              );
            })
          )}
        </ul>
      ) : null}
    </div>
  );
}
