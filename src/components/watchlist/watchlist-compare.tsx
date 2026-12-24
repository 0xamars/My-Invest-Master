"use client";

import { useMemo, useState } from "react";
import { RefreshCw, SlidersHorizontal } from "lucide-react";
import { WatchlistCompareCards } from "@/components/watchlist/watchlist-compare-cards";
import { WatchlistComparePanel } from "@/components/watchlist/watchlist-compare-panel";
import { WatchlistCompareTable } from "@/components/watchlist/watchlist-compare-table";
import { ColorScaleNote, FilterChip } from "@/components/watchlist/watchlist-compare-ui";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useWatchlistCompare } from "@/hooks/use-watchlist-compare";
import { useWatchlistView } from "@/hooks/use-watchlist-view";
import {
  GROUP_LABELS,
  MATCH_SCORE_HELP,
  WATCHLIST_GROUP_IDS,
  criterionById,
  toggledCriteria,
  type WatchlistGroupId,
  type WatchlistGroupPrefs,
} from "@/lib/watchlist/criteria";
import {
  DEFAULT_WATCHLIST_SORT,
  earliestAsOf,
  formatAsOf,
  historyColumnLabel,
  nextWatchlistSort,
  rowIsMissingVisibleData,
  scoresForRows,
  sortWatchlistRows,
  watchlistColumnTints,
  type WatchlistCompareRow,
  type WatchlistSortState,
} from "@/lib/watchlist/present";
import type { WatchlistItem } from "@/types/watchlist";

function ownedKey(symbol: string, type: string) {
  return `${symbol.toUpperCase()}:${type}`;
}

export function WatchlistCompare({
  items,
  heldKeys,
  onRemove,
}: {
  items: WatchlistItem[];
  heldKeys: Set<string>;
  onRemove: (item: WatchlistItem) => void;
}) {
  const requests = useMemo(
    () =>
      items.map((item) => ({
        symbol: item.symbol,
        name: item.name,
        type: item.type,
      })),
    [items],
  );
  const { rows, isLoading, isRefreshing, error, refresh } = useWatchlistCompare(
    requests,
    true,
  );
  const { groups, toggleGroup } = useWatchlistView(true);
  const [sort, setSort] = useState<WatchlistSortState>(DEFAULT_WATCHLIST_SORT);
  const [inPortfolio, setInPortfolio] = useState(false);
  const [stocksOnly, setStocksOnly] = useState(false);
  const [hideMissing, setHideMissing] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [comparing, setComparing] = useState(false);
  const [columnsOpen, setColumnsOpen] = useState(false);

  const rowBySymbol = useMemo(() => {
    const map = new Map<string, WatchlistCompareRow>();
    for (const row of rows) map.set(row.symbol.toUpperCase(), row);
    return map;
  }, [rows]);

  const orderedRows = useMemo(
    () => items.map((item) => rowBySymbol.get(item.symbol.toUpperCase())).filter(
      (row): row is WatchlistCompareRow => row != null,
    ),
    [items, rowBySymbol],
  );
  const scoreList = useMemo(
    () => scoresForRows(orderedRows, groups),
    [orderedRows, groups],
  );
  const scoreBySymbol = useMemo(() => {
    const map = new Map<string, number | null>();
    orderedRows.forEach((row, index) => {
      map.set(row.symbol, scoreList[index] ?? null);
    });
    return map;
  }, [orderedRows, scoreList]);

  const visibleItems = useMemo(() => {
    const filtered = items.filter((item) => {
      const symbol = item.symbol.toUpperCase();
      if (stocksOnly && item.type !== "stock") return false;
      if (inPortfolio && !heldKeys.has(ownedKey(symbol, item.type))) return false;
      const row = rowBySymbol.get(symbol);
      if (hideMissing && row && rowIsMissingVisibleData(row, groups)) return false;
      return true;
    });
    const subsetRows = filtered
      .map((item) => rowBySymbol.get(item.symbol.toUpperCase()))
      .filter((row): row is WatchlistCompareRow => row != null);
    const subsetScores = subsetRows.map(
      (row) => scoreBySymbol.get(row.symbol) ?? null,
    );
    const sorted = sortWatchlistRows(subsetRows, subsetScores, sort);
    const order = new Map(sorted.map((row, index) => [row.symbol, index]));
    return [...filtered].sort((a, b) => {
      const aIndex = order.get(a.symbol.toUpperCase());
      const bIndex = order.get(b.symbol.toUpperCase());
      if (aIndex == null && bIndex == null) return 0;
      if (aIndex == null) return 1;
      if (bIndex == null) return -1;
      return aIndex - bIndex;
    });
  }, [groups, heldKeys, hideMissing, inPortfolio, items, rowBySymbol, scoreBySymbol, sort, stocksOnly]);

  const historyLabel = historyColumnLabel(orderedRows);
  const asOf = formatAsOf(earliestAsOf(orderedRows));
  const selectedItems = items.filter((item) =>
    selected.includes(item.symbol.toUpperCase()),
  );
  const selectedSet = useMemo(() => new Set(selected), [selected]);
  const visibleRows = useMemo(
    () =>
      visibleItems
        .map((item) => rowBySymbol.get(item.symbol.toUpperCase()))
        .filter((row): row is WatchlistCompareRow => row != null),
    [rowBySymbol, visibleItems],
  );
  const scaleCriteria = useMemo(
    () => [criterionById("marketCap"), ...toggledCriteria(groups)],
    [groups],
  );
  const listTints = useMemo(
    () => watchlistColumnTints(visibleRows, scaleCriteria),
    [scaleCriteria, visibleRows],
  );
  const selectedRows = useMemo(
    () =>
      selectedItems
        .map((item) => rowBySymbol.get(item.symbol.toUpperCase()))
        .filter((row): row is WatchlistCompareRow => row != null),
    [rowBySymbol, selectedItems],
  );
  const compareTints = useMemo(
    () => watchlistColumnTints(selectedRows, scaleCriteria),
    [scaleCriteria, selectedRows],
  );

  function toggleSelected(symbol: string) {
    setSelected((current) => {
      if (current.includes(symbol)) return current.filter((item) => item !== symbol);
      if (current.length >= 3) return current;
      return [...current, symbol];
    });
    setComparing(false);
  }

  const showCompare = comparing && selectedItems.length >= 2 && selectedItems.length <= 3;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3">
        <p className="text-sm text-muted-foreground">
          These figures are for learning. They are not a recommendation.
          {asOf ? ` Data as of ${asOf}.` : isLoading ? " Loading figures." : " Data as of —."}
        </p>
        <p className="text-xs text-muted-foreground">{MATCH_SCORE_HELP}</p>
        <ColorScaleNote />
        <div className="flex flex-wrap items-center gap-2">
          <FilterChip pressed={inPortfolio} onClick={() => setInPortfolio((value) => !value)}>
            In my portfolio
          </FilterChip>
          <FilterChip pressed={stocksOnly} onClick={() => setStocksOnly((value) => !value)}>
            Stocks only
          </FilterChip>
          <FilterChip pressed={hideMissing} onClick={() => setHideMissing((value) => !value)}>
            Hide rows missing data
          </FilterChip>
          <Button
            variant="outline"
            size="sm"
            className="min-h-9 md:hidden"
            onClick={() => setColumnsOpen(true)}
          >
            <SlidersHorizontal className="size-3.5" />
            Columns
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="min-h-9 gap-1.5"
            onClick={() => void refresh()}
            disabled={isRefreshing || items.length === 0}
          >
            <RefreshCw className={`size-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          {selected.length >= 2 && (
            <Button
              size="sm"
              className="min-h-9"
              onClick={() => setComparing(true)}
            >
              Compare {selected.length}
            </Button>
          )}
        </div>
        <div className="hidden flex-col gap-2 md:flex">
          <div className="flex flex-wrap gap-2">
            <GroupToggles groups={groups} onToggle={toggleGroup} />
          </div>
          <p className="text-xs text-muted-foreground">
            Price and company size stay visible. Size counts company size in the match.
          </p>
        </div>
        {selected.length === 1 && (
          <p className="text-xs text-muted-foreground">Select one or two more to compare.</p>
        )}
        {selected.length >= 3 && (
          <p className="text-xs text-muted-foreground">Compare up to 3 companies.</p>
        )}
      </div>

      {error && (
        <p className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {error}
        </p>
      )}

      {showCompare ? (
        <WatchlistComparePanel
          items={selectedItems}
          rows={rowBySymbol}
          scores={scoreBySymbol}
          groups={groups}
          historyLabel={historyLabel}
          tints={compareTints}
          onClose={() => setComparing(false)}
        />
      ) : (
        <>
          <WatchlistCompareCards
            items={visibleItems}
            rows={rowBySymbol}
            scores={scoreBySymbol}
            groups={groups}
            historyLabel={historyLabel}
            tints={listTints}
            heldKeys={heldKeys}
            selected={selectedSet}
            onToggleSelected={toggleSelected}
            onRemove={onRemove}
          />
          <WatchlistCompareTable
            items={visibleItems}
            rows={rowBySymbol}
            scores={scoreBySymbol}
            groups={groups}
            historyLabel={historyLabel}
            tints={listTints}
            sort={sort}
            onSort={(column) => setSort((current) => nextWatchlistSort(current, column))}
            heldKeys={heldKeys}
            selected={selectedSet}
            onToggleSelected={toggleSelected}
            onRemove={onRemove}
          />
        </>
      )}

      <Sheet open={columnsOpen} onOpenChange={setColumnsOpen}>
        <SheetContent side="bottom" className="max-h-[80vh] rounded-t-2xl">
          <SheetHeader>
            <SheetTitle>Columns</SheetTitle>
            <SheetDescription>
              Price and company size stay on the list. Size counts company size in the match.
            </SheetDescription>
          </SheetHeader>
          <div className="flex flex-col gap-2 px-4 pb-6">
            <GroupToggles groups={groups} onToggle={toggleGroup} />
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

function GroupToggles({
  groups,
  onToggle,
}: {
  groups: WatchlistGroupPrefs;
  onToggle: (id: WatchlistGroupId) => void;
}) {
  return (
    <>
      {WATCHLIST_GROUP_IDS.map((id) => (
        <FilterChip key={id} pressed={groups[id]} onClick={() => onToggle(id)}>
          {GROUP_LABELS[id]}
        </FilterChip>
      ))}
    </>
  );
}
