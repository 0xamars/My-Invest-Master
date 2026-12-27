"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { Loader2, Search } from "lucide-react";
import { AssetLogo } from "@/components/portfolio/asset-logo";
import { Input } from "@/components/ui/input";
import { useAssetSearch } from "@/hooks/use-asset-search";
import {
  moveTickerAutocompleteHighlight,
  normalizeTickerSearchQuery,
  rankTickerSearchHits,
  resolveTickerAutocompleteEnter,
  shapeTickerSearchResults,
  tickerSearchResultLabel,
  TICKER_AUTOCOMPLETE_NO_HIGHLIGHT,
  type TickerSearchHit,
} from "@/lib/ticker/autocomplete";
import { cn } from "@/lib/utils";
import type { AssetCatalogItem, AssetType } from "@/types/portfolio";

type DropdownBox = {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
};

export type TickerAutocompleteProps = {
  value: string;
  onValueChange: (value: string) => void;
  onSelect: (asset: AssetCatalogItem) => void;
  onSubmitTyped?: (query: string) => void | Promise<void>;
  assetType?: AssetType;
  enabled?: boolean;
  id?: string;
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
  inputClassName?: string;
  disabled?: boolean;
  readOnly?: boolean;
  autoFocus?: boolean;
  clearOnSelect?: boolean;
  showLogo?: boolean;
  emptyLabel?: string;
  isOptionDisabled?: (asset: AssetCatalogItem) => boolean;
  optionHint?: (asset: AssetCatalogItem) => string | null;
  trailing?: ReactNode;
};

function measureDropdown(anchor: HTMLElement): DropdownBox {
  const rect = anchor.getBoundingClientRect();
  const gutter = 8;
  const width = Math.min(rect.width, window.innerWidth - gutter * 2);
  const left = Math.min(
    Math.max(gutter, rect.left),
    window.innerWidth - width - gutter,
  );
  const below = window.innerHeight - rect.bottom - gutter;
  const above = rect.top - gutter;
  const openUp = below < 160 && above > below;
  const maxHeight = Math.max(120, Math.min(288, openUp ? above : below));
  const top = openUp ? Math.max(gutter, rect.top - maxHeight - 4) : rect.bottom + 4;
  return { top, left, width, maxHeight };
}

export function TickerAutocomplete({
  value,
  onValueChange,
  onSelect,
  onSubmitTyped,
  assetType = "stock",
  enabled = true,
  id,
  placeholder = "Name or ticker",
  ariaLabel = "Search a public stock by name or ticker",
  className,
  inputClassName,
  disabled = false,
  readOnly = false,
  autoFocus = false,
  clearOnSelect = false,
  showLogo = true,
  emptyLabel = "No matches",
  isOptionDisabled,
  optionHint,
  trailing,
}: TickerAutocompleteProps) {
  const reactId = useId();
  const listId = `${reactId}-results`;
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(TICKER_AUTOCOMPLETE_NO_HIGHLIGHT);
  const [box, setBox] = useState<DropdownBox | null>(null);
  const [mounted, setMounted] = useState(false);

  const query = normalizeTickerSearchQuery(value);
  const searchEnabled = enabled && !disabled && !readOnly && query.length > 0;
  const { results, isSearching, error } = useAssetSearch(
    value,
    assetType === "crypto" ? "crypto" : "stock",
    searchEnabled,
  );

  const hits = useMemo(
    () => rankTickerSearchHits(shapeTickerSearchResults(results), query),
    [results, query],
  );

  const showList = open && query.length > 0 && enabled && !readOnly;
  const activeId =
    showList && hits[highlight]
      ? `${listId}-option-${highlight}`
      : undefined;

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setHighlight(TICKER_AUTOCOMPLETE_NO_HIGHLIGHT);
  }, [query, assetType]);

  useLayoutEffect(() => {
    if (!showList || !rootRef.current) {
      setBox(null);
      return;
    }
    function update() {
      if (!rootRef.current) return;
      setBox(measureDropdown(rootRef.current));
    }
    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [showList, hits.length, isSearching, error]);

  useEffect(() => {
    if (!showList) return;
    function onPointerDown(event: MouseEvent) {
      const target = event.target as Node;
      if (rootRef.current?.contains(target)) return;
      if (listRef.current?.contains(target)) return;
      setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [showList]);

  useEffect(() => {
    if (!showList || highlight < 0) return;
    const option = document.getElementById(`${listId}-option-${highlight}`);
    option?.scrollIntoView({ block: "nearest" });
  }, [highlight, listId, showList]);

  function choose(hit: TickerSearchHit) {
    if (isOptionDisabled?.(hit.item)) return;
    // Fill the field first. Parents clear a prior pick when the query changes,
    // so the selection has to land after that query update.
    onValueChange(clearOnSelect ? "" : hit.symbol);
    onSelect(hit.item);
    setOpen(false);
    setHighlight(TICKER_AUTOCOMPLETE_NO_HIGHLIGHT);
  }

  async function submitTyped(raw: string) {
    const resolved = resolveTickerAutocompleteEnter({
      query: raw,
      hits,
      highlight: TICKER_AUTOCOMPLETE_NO_HIGHLIGHT,
    });
    if (resolved.kind === "select") {
      choose(resolved.hit);
      return;
    }
    if (resolved.kind === "empty") return;
    if (onSubmitTyped) {
      await onSubmitTyped(resolved.query);
      setOpen(false);
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      if (!open) return;
      event.preventDefault();
      setOpen(false);
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setHighlight((current) =>
        moveTickerAutocompleteHighlight(current, hits.length, "down"),
      );
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      setHighlight((current) =>
        moveTickerAutocompleteHighlight(current, hits.length, "up"),
      );
      return;
    }
    if (event.key !== "Enter") return;
    event.preventDefault();
    event.stopPropagation();
    const resolved = resolveTickerAutocompleteEnter({
      query: value,
      hits,
      highlight,
    });
    if (resolved.kind === "select") {
      choose(resolved.hit);
      return;
    }
    void submitTyped(value);
  }

  const dropdown =
    mounted && showList && box
      ? createPortal(
          <div
            ref={listRef}
            id={listId}
            role="listbox"
            aria-label="Matching tickers"
            data-ticker-autocomplete-list="1"
            className="fixed z-[80] overflow-auto rounded-[var(--radius)] border border-border bg-popover text-popover-foreground shadow-lg"
            onMouseDown={(event) => {
              event.preventDefault();
            }}
            onPointerDown={(event) => {
              event.stopPropagation();
            }}
            style={{
              top: box.top,
              left: box.left,
              width: box.width,
              maxHeight: box.maxHeight,
            }}
          >
            {isSearching && hits.length === 0 ? (
              <p
                className="flex items-center gap-2 px-3 py-3 text-sm text-muted-foreground"
                role="status"
              >
                <Loader2 className="size-3.5 animate-spin" />
                Searching…
              </p>
            ) : error && hits.length === 0 ? (
              <p className="px-3 py-3 text-sm text-muted-foreground" role="status">
                {error}
              </p>
            ) : hits.length === 0 ? (
              <p className="px-3 py-3 text-sm text-muted-foreground" role="status">
                {emptyLabel}
              </p>
            ) : (
              hits.map((hit, index) => {
                const selected = index === highlight;
                const disabledOption = Boolean(isOptionDisabled?.(hit.item));
                const hint = optionHint?.(hit.item);
                return (
                  <button
                    key={`${hit.symbol}-${hit.type}-${hit.item.priceId ?? ""}`}
                    id={`${listId}-option-${index}`}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    aria-label={tickerSearchResultLabel(hit)}
                    disabled={disabledOption}
                    data-ticker-autocomplete-option={hit.symbol}
                    className={cn(
                      "flex min-h-11 w-full items-center gap-3 px-3 py-2 text-left text-sm transition-colors",
                      selected ? "bg-muted" : "hover:bg-muted/70",
                      disabledOption && "cursor-not-allowed opacity-50",
                    )}
                    onMouseEnter={() => setHighlight(index)}
                    onMouseDown={(event) => {
                      event.preventDefault();
                    }}
                    onClick={() => choose(hit)}
                  >
                    {showLogo ? (
                      <AssetLogo
                        symbol={hit.symbol}
                        name={hit.name}
                        type={hit.type}
                        logoUrl={hit.item.logoUrl}
                        priceId={hit.item.priceId}
                        size="sm"
                      />
                    ) : null}
                    <span className="min-w-0 flex-1">
                      <span className="flex min-w-0 items-baseline gap-2">
                        <span className="shrink-0 font-semibold tabular-nums tracking-wide">
                          {hit.symbol}
                        </span>
                        <span className="min-w-0 truncate text-muted-foreground">
                          {hit.name}
                        </span>
                      </span>
                      {hint ? (
                        <span className="block truncate text-xs text-muted-foreground">
                          {hint}
                        </span>
                      ) : null}
                    </span>
                    <span className="flex shrink-0 items-center gap-1.5">
                      {hit.badge ? (
                        <span className="rounded-full border border-border px-1.5 py-0.5 text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                          {hit.badge}
                        </span>
                      ) : null}
                      {hit.exchange ? (
                        <span className="text-[11px] text-muted-foreground">
                          {hit.exchange}
                        </span>
                      ) : null}
                    </span>
                  </button>
                );
              })
            )}
          </div>,
          document.body,
        )
      : null;

  return (
    <div
      ref={rootRef}
      className={cn("relative w-full min-w-0", className)}
      data-ticker-autocomplete="1"
    >
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        id={id}
        value={value}
        disabled={disabled}
        readOnly={readOnly}
        autoFocus={autoFocus}
        placeholder={placeholder}
        aria-label={ariaLabel}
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
        className={cn("pl-10", inputClassName)}
        onChange={(event) => {
          onValueChange(event.target.value);
          setOpen(true);
        }}
        onFocus={() => {
          if (!readOnly && !disabled) setOpen(true);
        }}
        onKeyDown={onKeyDown}
      />
      {isSearching ? (
        <Loader2 className="absolute top-1/2 right-3 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />
      ) : (
        trailing
      )}
      {dropdown}
    </div>
  );
}
