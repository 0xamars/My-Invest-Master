"use client";

import type { ReactNode } from "react";
import {
  MatchBadge,
  scaleStepClass,
  scaleStepStyle,
} from "@/components/watchlist/watchlist-compare-ui";
import type { ScaleStep } from "@/lib/watchlist/color-scale";
import {
  criterionById,
  toggledCriteria,
  type Criterion,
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

function CellText({
  row,
  criterion,
}: {
  row: WatchlistCompareRow;
  criterion: Criterion;
}) {
  const cell = row.cells[criterion.id];
  const text = formatCriterionCell(criterion, cell);
  return <span className="tabular-nums">{text}</span>;
}

export function WatchlistComparePanel({
  items,
  rows,
  scores,
  groups,
  historyLabel,
  tints,
  onClose,
}: {
  items: WatchlistItem[];
  rows: Map<string, WatchlistCompareRow>;
  scores: Map<string, number | null>;
  groups: WatchlistGroupPrefs;
  historyLabel: "Below all-time high" | "Below 6-year high";
  tints: Map<string, Record<string, ScaleStep | null>>;
  onClose: () => void;
}) {
  const criteria = toggledCriteria(groups);
  const lines: Array<{
    id: string;
    label: string;
    tintKey?: string;
    render: (item: WatchlistItem) => ReactNode;
  }> = [
    {
      id: "price",
      label: "Price",
      render: (item) => {
        const row = rows.get(item.symbol.toUpperCase());
        return formatPriceCell(row?.price ?? null, item.type);
      },
    },
    {
      id: "marketCap",
      label: "Company size",
      render: (item) => {
        const row = rows.get(item.symbol.toUpperCase());
        return formatCriterionCell(
          criterionById("marketCap"),
          row?.cells.marketCap,
        );
      },
    },
    ...criteria.map((criterion) => ({
      id: criterion.id,
      label: criterionLabel(criterion.id, historyLabel),
      tintKey: criterion.id,
      render: (item: WatchlistItem) => {
        const row = rows.get(item.symbol.toUpperCase());
        if (!row) return "—";
        return <CellText row={row} criterion={criterion} />;
      },
    })),
  ];

  return (
    <section className="rounded-xl border border-border/80 bg-card">
      <div className="flex items-center justify-between gap-3 border-b border-border/80 px-4 py-3">
        <h2 className="text-sm font-medium">Side by side</h2>
        <button
          type="button"
          onClick={onClose}
          className="min-h-9 text-sm text-muted-foreground underline-offset-4 hover:underline"
        >
          Back to the list
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[36rem] border-separate border-spacing-0 text-sm">
          <thead>
            <tr>
              <th className="sticky left-0 z-20 w-36 min-w-36 max-w-36 bg-card px-3 py-3 text-left text-[11px] font-medium leading-tight tracking-tight text-muted-foreground">
                Figure
              </th>
              {items.map((item, index) => (
                <th
                  key={item.id}
                  className={cn(
                    "min-w-32 bg-card px-3 py-3 text-left align-bottom",
                    index === 0 && "sticky left-36 z-20",
                  )}
                >
                  <div className="font-medium">{item.symbol}</div>
                  <div className="mt-1 font-normal">
                    <MatchBadge score={scores.get(item.symbol.toUpperCase()) ?? null} />
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {lines.map((line) => (
              <tr key={line.id} className="border-t border-border/70">
                <th className="sticky left-0 z-10 w-36 min-w-36 max-w-36 bg-card px-3 py-2.5 text-left text-[11px] font-medium leading-tight tracking-tight text-muted-foreground">
                  {line.label}
                </th>
                {items.map((item, index) => {
                  const tint = line.tintKey
                    ? tints.get(item.symbol.toUpperCase())?.[line.tintKey]
                    : null;
                  return (
                    <td
                      key={item.id}
                      className={cn(
                        "bg-card px-3 py-2.5 align-top tabular-nums",
                        index === 0 && "sticky left-36 z-10",
                        scaleStepClass(tint),
                      )}
                      style={scaleStepStyle(tint)}
                    >
                      {line.render(item)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
