"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { ChevronDown, MoreHorizontal, Trash2 } from "lucide-react";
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
import { investTickerPath } from "@/lib/chrome/nav";
import {
  criterionById,
  toggledCriteria,
  type Criterion,
  type CriterionId,
  type WatchlistGroupPrefs,
} from "@/lib/watchlist/criteria";
import {
  criterionLabel,
  formatCriterionCell,
  formatPriceCell,
  type WatchlistCompareRow,
} from "@/lib/watchlist/present";
import { cn } from "@/lib/utils";
import type { WatchlistItem } from "@/types/watchlist";

const KEY_IDS: CriterionId[] = ["salesGrowth1y", "pe", "netMargin", "fcfYield"];

function cardKeys(groups: WatchlistGroupPrefs): Criterion[] {
  const visible = toggledCriteria(groups);
  const preferred = KEY_IDS.map((id) => criterionById(id)).filter((criterion) =>
    visible.some((item) => item.id === criterion.id),
  );
  const rest = visible.filter((criterion) => !KEY_IDS.includes(criterion.id));
  return [...preferred, ...rest].slice(0, 2);
}

function FigureText({
  row,
  criterion,
}: {
  row: WatchlistCompareRow | undefined;
  criterion: Criterion;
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
    return <Skeleton className="h-4 w-16" />;
  }
  const text = formatCriterionCell(criterion, cell);
  return <span className="tabular-nums">{text}</span>;
}

export function WatchlistCompareCards({
  items,
  rows,
  scores,
  groups,
  historyLabel,
  tints,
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
  heldKeys: Set<string>;
  selected: Set<string>;
  onToggleSelected: (symbol: string) => void;
  onRemove: (item: WatchlistItem) => void;
}) {
  const keys = cardKeys(groups);
  const rest = toggledCriteria(groups).filter(
    (criterion) => !keys.some((key) => key.id === criterion.id),
  );

  return (
    <div className="flex flex-col gap-3 md:hidden">
      {items.map((item) => (
        <TickerCard
          key={item.id}
          item={item}
          row={rows.get(item.symbol.toUpperCase())}
          score={scores.get(item.symbol.toUpperCase()) ?? null}
          keys={keys}
          rest={rest}
          historyLabel={historyLabel}
          tints={tints.get(item.symbol.toUpperCase())}
          owned={heldKeys.has(`${item.symbol.toUpperCase()}:${item.type}`)}
          selected={selected.has(item.symbol.toUpperCase())}
          selectionFull={selected.size >= 3}
          onToggleSelected={() => onToggleSelected(item.symbol.toUpperCase())}
          onRemove={() => onRemove(item)}
        />
      ))}
    </div>
  );
}

function TickerCard({
  item,
  row,
  score,
  keys,
  rest,
  historyLabel,
  tints,
  owned,
  selected,
  selectionFull,
  onToggleSelected,
  onRemove,
}: {
  item: WatchlistItem;
  row: WatchlistCompareRow | undefined;
  score: number | null;
  keys: Criterion[];
  rest: Criterion[];
  historyLabel: "Below all-time high" | "Below 6-year high";
  tints: Record<string, ScaleStep | null> | undefined;
  owned: boolean;
  selected: boolean;
  selectionFull: boolean;
  onToggleSelected: () => void;
  onRemove: () => void;
}) {
  const [open, setOpen] = useState(false);
  const symbol = item.symbol.toUpperCase();
  return (
    <article className="rounded-xl border border-border/80 bg-card p-3">
      <div className="flex items-start gap-1">
        <CompareCheck
          symbol={symbol}
          checked={selected}
          disabled={!selected && selectionFull}
          onToggle={onToggleSelected}
        />
        <div className="min-w-0 flex-1 pt-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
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
                  <Link href={investTickerPath(item.symbol)} className="font-medium hover:underline">
                    {item.symbol}
                  </Link>
                ) : (
                  <p className="font-medium">{item.symbol}</p>
                )}
                <p className="truncate text-xs text-muted-foreground">{item.name}</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              {row ? <MatchBadge score={score} /> : <Skeleton className="h-5 w-9" />}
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
                  <DropdownMenuItem variant="destructive" onClick={onRemove} className="gap-2">
                    <Trash2 className="size-4" />
                    Remove
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
          <div className="mt-2">
            <OwnershipLabel owned={owned} />
          </div>
        </div>
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-3">
        <Number
          label="Price"
          value={
            row ? (
              formatPriceCell(row.price, item.type)
            ) : (
              <Skeleton className="h-4 w-16" />
            )
          }
        />
        <Number
          label="Company size"
          value={
            row ? (
              formatCriterionCell(criterionById("marketCap"), row.cells.marketCap)
            ) : (
              <Skeleton className="h-4 w-16" />
            )
          }
        />
        {keys.map((criterion) => (
          <Number
            key={criterion.id}
            label={criterionLabel(criterion.id, historyLabel)}
            tint={tints?.[criterion.id]}
            value={<FigureText row={row} criterion={criterion} />}
          />
        ))}
      </dl>

      {rest.length > 0 && (
        <div className="mt-3">
          <Button
            variant="ghost"
            size="sm"
            className="h-9 w-full justify-between px-2"
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? "Hide the rest" : "Show the rest"}
            <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} />
          </Button>
          {open && (
            <dl className="mt-2 grid grid-cols-2 gap-3">
              {rest.map((criterion) => (
                <Number
                  key={criterion.id}
                  label={criterionLabel(criterion.id, historyLabel)}
                  tint={tints?.[criterion.id]}
                  value={<FigureText row={row} criterion={criterion} />}
                />
              ))}
            </dl>
          )}
        </div>
      )}
    </article>
  );
}

function Number({
  label,
  value,
  tint,
}: {
  label: string;
  value: ReactNode;
  tint?: ScaleStep | null;
}) {
  return (
    <div
      className={cn("min-w-0 rounded-md px-1.5 py-1", scaleStepClass(tint))}
      style={scaleStepStyle(tint)}
    >
      <dt
        className={cn(
          "text-[11px] font-medium leading-tight tracking-tight",
          tint && tint !== "neutral" ? "text-inherit" : "text-muted-foreground",
        )}
      >
        {label}
      </dt>
      <dd className="mt-0.5 text-sm font-medium tabular-nums">{value}</dd>
    </div>
  );
}
