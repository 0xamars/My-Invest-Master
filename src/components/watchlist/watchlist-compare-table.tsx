"use client";

import Link from "next/link";
import { ArrowDown, ArrowUp, ArrowUpDown, MoreHorizontal, Trash2 } from "lucide-react";
import { AssetLogo } from "@/components/portfolio/asset-logo";
import {
  CompareCheck,
  MatchBadge,
  OwnershipLabel,
  scaleStepClass,
  scaleStepStyle,
} from "@/components/watchlist/watchlist-compare-ui";
import type { ScaleStep } from "@/lib/watchlist/color-scale";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { investTickerPath } from "@/lib/chrome/nav";
import {
  GROUP_LABELS,
  criterionById,
  toggledCriteria,
  type Criterion,
  type WatchlistGroupPrefs,
} from "@/lib/watchlist/criteria";
import {
  criterionLabel,
  criterionShortLabel,
  formatCriterionCell,
  formatPriceCell,
  visibleGroupSpans,
  type WatchlistCompareRow,
  type WatchlistSortKey,
  type WatchlistSortState,
} from "@/lib/watchlist/present";
import { cn } from "@/lib/utils";
import type { WatchlistItem } from "@/types/watchlist";

const STICKY = "sticky z-10 bg-card";
const HEADER_BTN =
  "h-8 min-h-8 gap-1 px-2 text-[11px] font-medium leading-tight tracking-tight text-muted-foreground hover:bg-muted/50 hover:text-foreground";

function SortableHeader({
  label,
  fullLabel,
  column,
  sort,
  onSort,
  align = "right",
}: {
  label: string;
  fullLabel?: string;
  column: WatchlistSortKey;
  sort: WatchlistSortState;
  onSort: (column: WatchlistSortKey) => void;
  align?: "left" | "right";
}) {
  const active = sort.key === column;
  const Icon = active
    ? sort.direction === "asc"
      ? ArrowUp
      : ArrowDown
    : ArrowUpDown;
  const accessible = fullLabel ?? label;
  const button = (
    <Button
      variant="ghost"
      size="xs"
      onClick={() => onSort(column)}
      className={cn(
        HEADER_BTN,
        align === "right" ? "ml-auto" : "-ml-2",
      )}
      aria-label={accessible}
      title={accessible}
      aria-sort={
        active ? (sort.direction === "asc" ? "ascending" : "descending") : "none"
      }
    >
      <span className="whitespace-nowrap leading-tight tracking-tight">{label}</span>
      <Icon className="size-3 shrink-0" />
    </Button>
  );
  return (
    <TableHead
      className={cn(
        "h-8 px-2",
        align === "right" ? "text-right" : "text-left",
      )}
    >
      {fullLabel && fullLabel !== label ? (
        <Tooltip>
          <TooltipTrigger render={button} />
          <TooltipContent className="max-w-64">{fullLabel}</TooltipContent>
        </Tooltip>
      ) : (
        button
      )}
    </TableHead>
  );
}

function Figure({
  row,
  criterion,
  historyLabel,
}: {
  row: WatchlistCompareRow | undefined;
  criterion: Criterion;
  historyLabel: "Below all-time high" | "Below 6-year high";
}) {
  const cell = row?.cells[criterion.id];
  const fundamental =
    criterion.group === "growth" ||
    criterion.group === "valuation" ||
    criterion.group === "profitability" ||
    criterion.group === "balance" ||
    criterion.group === "analyst";
  if (row?.asset === "crypto" && fundamental) {
    return <span className="text-muted-foreground">—</span>;
  }
  if (!row || (row.pending && (!cell || cell.kind === "missing"))) {
    return <Skeleton className="ml-auto h-4 w-14" />;
  }
  const text = formatCriterionCell(criterion, cell);
  const showAllTime =
    criterion.id === "belowHistoryHigh" &&
    historyLabel === "Below 6-year high" &&
    row.fullHistory &&
    cell?.kind === "value";
  return (
    <span className="tabular-nums">
      {text}
      {showAllTime ? (
        <span className="mt-0.5 block text-[10px] font-normal text-muted-foreground">
          All-time
        </span>
      ) : null}
    </span>
  );
}

function RowMenu({
  item,
  onRemove,
}: {
  item: WatchlistItem;
  onRemove: (item: WatchlistItem) => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant="ghost" size="icon" className="size-8 text-muted-foreground">
            <MoreHorizontal className="size-4" />
            <span className="sr-only">Open actions for {item.symbol}</span>
          </Button>
        }
      />
      <DropdownMenuContent align="end">
        <DropdownMenuItem
          variant="destructive"
          onClick={() => onRemove(item)}
          className="gap-2"
        >
          <Trash2 className="size-4" />
          Remove
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function WatchlistCompareTable({
  items,
  rows,
  scores,
  groups,
  historyLabel,
  tints,
  sort,
  onSort,
  heldKeys,
  selected,
  onToggleSelected,
  onRemove,
}: {
  items: WatchlistItem[];
  rows: Map<string, WatchlistCompareRow>;
  scores: Map<string, number | null>;
  groups: WatchlistGroupPrefs;
  historyLabel: "Below all-time high" | "Below 6-year high";
  tints: Map<string, Record<string, ScaleStep | null>>;
  sort: WatchlistSortState;
  onSort: (column: WatchlistSortKey) => void;
  heldKeys: Set<string>;
  selected: Set<string>;
  onToggleSelected: (symbol: string) => void;
  onRemove: (item: WatchlistItem) => void;
}) {
  const criteria = toggledCriteria(groups);
  const spans = visibleGroupSpans(groups);

  return (
    <div className="hidden overflow-x-auto rounded-xl border border-border/80 bg-card md:block">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className={cn(STICKY, "left-0 z-20 h-8 px-2")} colSpan={2} />
            <TableHead colSpan={4} className="h-8 px-2" />
            {spans.map((span) => (
              <TableHead
                key={span.id}
                colSpan={span.count}
                className="h-8 px-2 text-center text-[10px] font-medium uppercase tracking-wide text-muted-foreground"
              >
                {GROUP_LABELS[span.id as keyof typeof GROUP_LABELS] ?? span.label}
              </TableHead>
            ))}
            <TableHead className="h-8 px-2" />
          </TableRow>
          <TableRow className="hover:bg-transparent">
            <TableHead className={cn(STICKY, "left-0 z-20 h-8 w-12 px-0")} />
            <TableHead className={cn(STICKY, "left-12 z-20 h-8 min-w-44 px-2")}>
              <Button
                variant="ghost"
                size="xs"
                onClick={() => onSort("symbol")}
                className={cn(HEADER_BTN, "-ml-2")}
                aria-label="Ticker"
                title="Ticker"
              >
                Ticker
                {sort.key === "symbol" ? (
                  sort.direction === "asc" ? (
                    <ArrowUp className="size-3" />
                  ) : (
                    <ArrowDown className="size-3" />
                  )
                ) : (
                  <ArrowUpDown className="size-3" />
                )}
              </Button>
            </TableHead>
            <TableHead className="h-8 px-2 text-left text-[11px] font-medium leading-tight tracking-tight text-muted-foreground">
              Owned
            </TableHead>
            <SortableHeader label="Match" column="match" sort={sort} onSort={onSort} />
            <SortableHeader label="Price" column="price" sort={sort} onSort={onSort} />
            <SortableHeader
              label="Mkt cap"
              fullLabel="Company size"
              column="marketCap"
              sort={sort}
              onSort={onSort}
            />
            {criteria.map((criterion) => (
              <SortableHeader
                key={criterion.id}
                label={criterionShortLabel(criterion.id, historyLabel)}
                fullLabel={criterionLabel(criterion.id, historyLabel)}
                column={criterion.id}
                sort={sort}
                onSort={onSort}
              />
            ))}
            <TableHead className="h-8 w-12 px-2">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item) => {
            const symbol = item.symbol.toUpperCase();
            const row = rows.get(symbol);
            const owned = heldKeys.has(`${symbol}:${item.type}`);
            const waiting = !row || row.price == null;
            const rowTints = tints.get(symbol);
            return (
              <TableRow key={item.id}>
                <TableCell className={cn(STICKY, "left-0 w-12 px-0")}>
                  <CompareCheck
                    symbol={symbol}
                    checked={selected.has(symbol)}
                    disabled={!selected.has(symbol) && selected.size >= 3}
                    onToggle={() => onToggleSelected(symbol)}
                  />
                </TableCell>
                <TableCell className={cn(STICKY, "left-12 min-w-44 px-2")}>
                  <div className="flex items-center gap-2">
                    <AssetLogo
                      symbol={item.symbol}
                      name={item.name}
                      type={item.type}
                      logoUrl={item.logoUrl}
                      priceId={item.priceId}
                      size="sm"
                    />
                    <div className="min-w-0">
                      {item.type === "stock" ? (
                        <Link
                          href={investTickerPath(item.symbol)}
                          className="font-medium hover:underline"
                        >
                          {item.symbol}
                        </Link>
                      ) : (
                        <p className="font-medium">{item.symbol}</p>
                      )}
                      <p className="truncate text-xs text-muted-foreground">{item.name}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="px-2">
                  <OwnershipLabel owned={owned} />
                </TableCell>
                <TableCell className="px-2 text-right">
                  {row ? (
                    <MatchBadge score={scores.get(symbol) ?? null} />
                  ) : (
                    <Skeleton className="ml-auto h-5 w-9" />
                  )}
                </TableCell>
                <TableCell className="px-2 text-right text-sm tabular-nums">
                  {waiting && !row ? (
                    <Skeleton className="ml-auto h-4 w-16" />
                  ) : (
                    formatPriceCell(row?.price ?? null, item.type)
                  )}
                </TableCell>
                <TableCell className="px-2 text-right text-sm tabular-nums">
                  {!row ? (
                    <Skeleton className="ml-auto h-4 w-16" />
                  ) : (
                    formatCriterionCell(criterionById("marketCap"), row.cells.marketCap)
                  )}
                </TableCell>
                {criteria.map((criterion) => (
                  <TableCell
                    key={criterion.id}
                    className={cn(
                      "bg-transparent px-2 text-right text-sm tabular-nums",
                      scaleStepClass(rowTints?.[criterion.id]),
                    )}
                    style={scaleStepStyle(rowTints?.[criterion.id])}
                  >
                    <Figure row={row} criterion={criterion} historyLabel={historyLabel} />
                  </TableCell>
                ))}
                <TableCell className="px-2 text-right">
                  <RowMenu item={item} onRemove={onRemove} />
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
