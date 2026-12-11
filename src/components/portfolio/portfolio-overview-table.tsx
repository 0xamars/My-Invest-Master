"use client";

import { Fragment, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { AssetLogo } from "@/components/portfolio/asset-logo";
import { HoldingExpandPanel } from "@/components/portfolio/holding-expand-panel";
import { RetireEmptyState } from "@/components/retirement/retire-ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { investTickerPath } from "@/lib/chrome/nav";
import {
  belowHighColumnLabel,
  belowHighPercent,
  belowHighRowLabel,
  type BelowHighColumnLabel,
} from "@/lib/portfolio/below-high";
import { concentrationNoteForWeight } from "@/lib/portfolio/checkup";
import {
  formatCashAmount,
  formatDisplayMoney,
  formatPercent,
  formatPrice,
  formatQuantity,
  profitLossClass,
} from "@/lib/portfolio/format";
import {
  formatGapPoints,
  formatTargetPercent,
  gapToTarget,
  sumHoldingTargets,
} from "@/lib/portfolio/holding-targets";
import {
  DEFAULT_SORT,
  getNextSortState,
  sortHoldings,
  type SortColumn,
  type SortState,
} from "@/lib/portfolio/sort-holdings";
import { cn } from "@/lib/utils";
import type { DisplayCurrency, FxRates } from "@/types/currency";
import type { PortfolioHoldingWithPrices } from "@/types/portfolio";
import { getCashCurrency } from "@/types/portfolio";

export type BelowHighSnapshot = {
  highestClose: number;
  fullHistory: boolean;
};

interface PortfolioOverviewTableProps {
  holdings: PortfolioHoldingWithPrices[];
  isLoading?: boolean;
  currency: DisplayCurrency;
  rates: FxRates;
  expandedHoldingId?: string | null;
  dayChanges?: Record<string, { change: number; changePercent: number }>;
  belowHighBySymbol?: Record<string, BelowHighSnapshot>;
  onToggleExpand: (holding: PortfolioHoldingWithPrices) => void;
  onEdit: (holding: PortfolioHoldingWithPrices) => void;
  onDelete: (holding: PortfolioHoldingWithPrices) => void;
  onAdd?: () => void;
}

const FLAG_HELP = "This holding is 25% or more of the portfolio.";
const NOTE_HELP = "This holding is 10% or more of the portfolio.";

function concentrationHelp(
  note: ReturnType<typeof concentrationNoteForWeight>,
): string | null {
  if (note === "flag") return FLAG_HELP;
  if (note === "note") return NOTE_HELP;
  return null;
}

function rowToneClass(note: ReturnType<typeof concentrationNoteForWeight>) {
  if (note === "flag") return "bg-[var(--brand-red)]/7";
  if (note === "note") return "bg-[var(--brand-orange)]/7";
  return "";
}

function ConcentrationMark({
  note,
}: {
  note: ReturnType<typeof concentrationNoteForWeight>;
}) {
  const help = concentrationHelp(note);
  if (!help) return null;
  const label = note === "flag" ? "Flag" : "Note";
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <span
            className={cn(
              "text-[10px] font-medium uppercase tracking-wide",
              note === "flag"
                ? "text-[var(--brand-red)]"
                : "text-[var(--brand-orange)]",
            )}
          >
            {label}
          </span>
        }
      />
      <TooltipContent>{help}</TooltipContent>
    </Tooltip>
  );
}

type RowMetrics = {
  belowPercent: number | null;
  belowLabel: BelowHighColumnLabel;
  gap: number | null;
};

function metricsFor(
  holding: PortfolioHoldingWithPrices,
  highs: Record<string, BelowHighSnapshot>,
): RowMetrics {
  const snap =
    highs[holding.symbol] ?? highs[holding.symbol.trim().toUpperCase()];
  const belowPercent = belowHighPercent({
    assetType: holding.type,
    price: holding.currentPrice,
    highestClose: snap?.highestClose ?? null,
  });
  return {
    belowPercent,
    belowLabel: belowHighRowLabel(Boolean(snap?.fullHistory) && belowPercent != null),
    gap: gapToTarget(holding.portfolioPercent, holding.targetPercent),
  };
}

function moneyOrDash(
  value: number | null,
  loading: boolean,
  currency: DisplayCurrency,
  rates: FxRates,
  signed = false,
): string {
  if (loading) return "";
  if (value == null) return "—";
  const body = formatDisplayMoney(Math.abs(value), currency, rates);
  if (!signed) return formatDisplayMoney(value, currency, rates);
  if (value > 0) return `+${body}`;
  if (value < 0) return `−${body}`;
  return body;
}

export function PortfolioOverviewTable({
  holdings,
  isLoading,
  currency,
  rates,
  expandedHoldingId,
  dayChanges,
  belowHighBySymbol = {},
  onToggleExpand,
  onEdit,
  onDelete,
  onAdd,
}: PortfolioOverviewTableProps) {
  const [sort, setSort] = useState<SortState>(DEFAULT_SORT);
  const sortedHoldings = useMemo(
    () => sortHoldings(holdings, sort, rates),
    [holdings, sort, rates],
  );
  const rows = useMemo(
    () =>
      sortedHoldings.map((holding) => ({
        holding,
        metrics: metricsFor(holding, belowHighBySymbol),
      })),
    [sortedHoldings, belowHighBySymbol],
  );
  const belowLabel = belowHighColumnLabel(
    rows.map((row) => ({
      percent: row.metrics.belowPercent,
      fullHistory: row.metrics.belowLabel === "Below all-time high",
    })),
  );
  const targets = sumHoldingTargets(
    holdings.map((holding) => holding.targetPercent),
  );
  const missingValue = holdings.some(
    (holding) => holding.currentValue == null || holding.profitLoss == null,
  );
  const amountInvested = holdings.reduce(
    (sum, holding) => sum + holding.costValue,
    0,
  );
  const worthToday = missingValue
    ? null
    : holdings.reduce((sum, holding) => sum + (holding.currentValue ?? 0), 0);
  const gain = missingValue
    ? null
    : holdings.reduce((sum, holding) => sum + (holding.profitLoss ?? 0), 0);

  if (holdings.length === 0) {
    return (
      <RetireEmptyState
        icon={<Plus className="size-5" />}
        title="No assets yet"
        description="Add a holding to start tracking what you own."
        actions={
          onAdd ? (
            <Button size="sm" onClick={onAdd}>
              <Plus className="size-4" />
              Add holding
            </Button>
          ) : undefined
        }
      />
    );
  }

  return (
    <div data-portfolio-table="overview">
      {isLoading ? (
        <div className="border-b border-border/60 px-5 py-3 text-xs text-muted-foreground">
          Updating live prices…
        </div>
      ) : null}

      <div className="space-y-3 p-3 md:hidden">
        {rows.map(({ holding, metrics }) => (
          <HoldingCard
            key={holding.id}
            holding={holding}
            metrics={metrics}
            expanded={expandedHoldingId === holding.id}
            currency={currency}
            rates={rates}
            dayChange={dayChanges?.[holding.symbol] ?? null}
            onToggle={() => onToggleExpand(holding)}
            onEdit={() => onEdit(holding)}
            onDelete={() => onDelete(holding)}
          />
        ))}
        <TotalsBlock
          amountInvested={amountInvested}
          worthToday={worthToday}
          gain={gain}
          targetSum={targets.sum}
          warning={targets.warning}
          currency={currency}
          rates={rates}
        />
      </div>

      <div className="hidden w-full overflow-x-auto md:block">
        <ScrollArea className="w-full">
          <Table className="min-w-[1180px]">
            <TableHeader>
              <TableRow>
                <SortHead label="Holding" column="ticker" sort={sort} onSort={setSort} />
                <SortHead label="Theme" column="sector" sort={sort} onSort={setSort} />
                <SortHead label="Price now" column="currentPrice" sort={sort} onSort={setSort} align="right" />
                <SortHead label="Avg. price paid" column="costPrice" sort={sort} onSort={setSort} align="right" />
                <SortHead label="Shares owned" column="quantity" sort={sort} onSort={setSort} align="right" />
                <SortHead label="Amount invested" column="costValue" sort={sort} onSort={setSort} align="right" />
                <SortHead label="Worth today" column="currentValue" sort={sort} onSort={setSort} align="right" />
                <SortHead label="Gain / loss ($)" column="profitLoss" sort={sort} onSort={setSort} align="right" />
                <SortHead label="Gain / loss (%)" column="profitLossPercent" sort={sort} onSort={setSort} align="right" />
                <SortHead label="Share of portfolio" column="portfolioPercent" sort={sort} onSort={setSort} align="right" />
                <TableHead className="text-right text-xs font-medium">Target %</TableHead>
                <TableHead className="text-right text-xs font-medium">Gap to target</TableHead>
                <TableHead className="text-right text-xs font-medium">{belowLabel}</TableHead>
                <TableHead className="w-12">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map(({ holding, metrics }) => {
                const loading = holding.isPriceLoading;
                const note = concentrationNoteForWeight(holding.portfolioPercent ?? 0);
                const expanded = expandedHoldingId === holding.id;
                return (
                  <Fragment key={holding.id}>
                    <TableRow
                      onClick={() => onToggleExpand(holding)}
                      className={cn("cursor-pointer", rowToneClass(note))}
                    >
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          <AssetLogo
                            symbol={holding.symbol}
                            name={holding.name}
                            type={holding.type}
                            logoUrl={holding.logoUrl}
                            priceId={holding.priceId}
                            size="sm"
                          />
                          {holding.type === "stock" ? (
                            <Link
                              href={investTickerPath(holding.symbol)}
                              className="font-semibold hover:underline"
                              onClick={(event) => event.stopPropagation()}
                            >
                              {holding.symbol}
                            </Link>
                          ) : (
                            <span className="font-semibold">{holding.symbol}</span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {holding.sector || "—"}
                      </TableCell>
                      <Num loading={loading}>
                        {holding.currentPrice != null
                          ? formatPrice(holding.currentPrice, holding.type, currency, rates)
                          : "—"}
                      </Num>
                      <Num>
                        {formatPrice(holding.costPrice, holding.type, currency, rates)}
                      </Num>
                      <Num>
                        {holding.type === "cash"
                          ? formatCashAmount(
                              holding.quantity,
                              getCashCurrency(holding),
                              currency,
                              rates,
                            )
                          : formatQuantity(holding.quantity, holding.type)}
                      </Num>
                      <Num>{formatDisplayMoney(holding.costValue, currency, rates)}</Num>
                      <Num loading={loading}>
                        {holding.currentValue != null
                          ? formatDisplayMoney(holding.currentValue, currency, rates)
                          : "—"}
                      </Num>
                      <Num
                        loading={loading}
                        className={
                          holding.profitLoss != null
                            ? profitLossClass(holding.profitLoss)
                            : undefined
                        }
                      >
                        {holding.profitLoss != null
                          ? moneyOrDash(holding.profitLoss, false, currency, rates, true)
                          : "—"}
                      </Num>
                      <Num
                        loading={loading}
                        className={
                          holding.profitLossPercent != null
                            ? profitLossClass(holding.profitLossPercent)
                            : undefined
                        }
                      >
                        {holding.profitLossPercent != null
                          ? formatPercent(holding.profitLossPercent)
                          : "—"}
                      </Num>
                      <TableCell className="text-right text-sm tabular-nums">
                        <span className="inline-flex items-center justify-end gap-2">
                          <ConcentrationMark note={note} />
                          {holding.portfolioPercent != null
                            ? `${holding.portfolioPercent.toFixed(2)}%`
                            : "—"}
                        </span>
                      </TableCell>
                      <TableCell className="text-right text-sm tabular-nums">
                        {holding.targetPercent != null
                          ? formatTargetPercent(holding.targetPercent)
                          : "—"}
                      </TableCell>
                      <TableCell className="text-right text-sm tabular-nums">
                        {metrics.gap != null ? formatGapPoints(metrics.gap) : "—"}
                      </TableCell>
                      <TableCell className="text-right text-sm tabular-nums">
                        {metrics.belowPercent != null
                          ? formatPercent(metrics.belowPercent)
                          : "—"}
                      </TableCell>
                      <TableCell onClick={(event) => event.stopPropagation()}>
                        <RowMenu
                          onEdit={() => onEdit(holding)}
                          onDelete={() => onDelete(holding)}
                        />
                      </TableCell>
                    </TableRow>
                    {expanded ? (
                      <TableRow>
                        <TableCell colSpan={14} className="bg-muted/15 px-5 py-4">
                          <HoldingExpandPanel
                            holding={holding}
                            currency={currency}
                            rates={rates}
                            dayChange={dayChanges?.[holding.symbol] ?? null}
                          />
                        </TableCell>
                      </TableRow>
                    ) : null}
                  </Fragment>
                );
              })}
            </TableBody>
            <TableFooter>
              <TableRow>
                <TableCell colSpan={5} className="font-medium">
                  Total
                </TableCell>
                <TableCell className="text-right text-sm tabular-nums font-medium">
                  {formatDisplayMoney(amountInvested, currency, rates)}
                </TableCell>
                <TableCell className="text-right text-sm tabular-nums font-medium">
                  {worthToday != null
                    ? formatDisplayMoney(worthToday, currency, rates)
                    : "—"}
                </TableCell>
                <TableCell
                  className={cn(
                    "text-right text-sm tabular-nums font-medium",
                    gain != null && profitLossClass(gain),
                  )}
                >
                  {gain != null ? moneyOrDash(gain, false, currency, rates, true) : "—"}
                </TableCell>
                <TableCell />
                <TableCell />
                <TableCell className="text-right text-sm tabular-nums font-medium">
                  {targets.sum != null ? formatTargetPercent(targets.sum) : "—"}
                </TableCell>
                <TableCell colSpan={3} />
              </TableRow>
            </TableFooter>
          </Table>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
        {targets.warning ? (
          <p className="px-4 py-3 text-sm text-foreground">{targets.warning}</p>
        ) : null}
      </div>
    </div>
  );
}

function SortHead({
  label,
  column,
  sort,
  onSort,
  align = "left",
}: {
  label: string;
  column: SortColumn;
  sort: SortState;
  onSort: (next: SortState) => void;
  align?: "left" | "right";
}) {
  const active = sort.column === column;
  const Icon = active ? (sort.direction === "asc" ? ArrowUp : ArrowDown) : ArrowUpDown;
  return (
    <TableHead className={align === "right" ? "text-right" : undefined}>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => onSort(getNextSortState(sort, column))}
        className={cn(
          "h-8 gap-1 px-2 text-xs font-medium",
          align === "right" && "ml-auto flex-row-reverse",
        )}
      >
        {label}
        <Icon className="size-3.5" />
      </Button>
    </TableHead>
  );
}

function Num({
  children,
  loading,
  className,
}: {
  children: React.ReactNode;
  loading?: boolean;
  className?: string;
}) {
  return (
    <TableCell className={cn("text-right text-sm tabular-nums", className)}>
      {loading ? <Skeleton className="ml-auto h-4 w-16" /> : children}
    </TableCell>
  );
}

function RowMenu({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant="ghost" size="icon" className="size-8">
            <MoreHorizontal className="size-4" />
            <span className="sr-only">Open actions</span>
          </Button>
        }
      />
      <DropdownMenuContent align="end" className="w-36">
        <DropdownMenuItem onClick={onEdit} className="gap-2">
          <Pencil className="size-4" />
          Edit
        </DropdownMenuItem>
        <DropdownMenuItem variant="destructive" onClick={onDelete} className="gap-2">
          <Trash2 className="size-4" />
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function HoldingCard({
  holding,
  metrics,
  expanded,
  currency,
  rates,
  dayChange,
  onToggle,
  onEdit,
  onDelete,
}: {
  holding: PortfolioHoldingWithPrices;
  metrics: RowMetrics;
  expanded: boolean;
  currency: DisplayCurrency;
  rates: FxRates;
  dayChange: { change: number; changePercent: number } | null;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const loading = holding.isPriceLoading;
  const note = concentrationNoteForWeight(holding.portfolioPercent ?? 0);
  const help = concentrationHelp(note);
  return (
    <article
      className={cn("rounded-lg border border-border bg-card p-4", rowToneClass(note))}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        className="w-full text-left"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-semibold tracking-tight">{holding.symbol}</p>
            <p className="truncate text-sm text-muted-foreground">
              {holding.sector || holding.name}
            </p>
          </div>
          <Badge variant="outline" className="shrink-0">
            {expanded ? "Hide" : "Details"}
          </Badge>
        </div>
        <dl className="mt-3 grid grid-cols-2 gap-3">
          <CardStat
            label="Price now"
            value={
              loading
                ? "…"
                : holding.currentPrice != null
                  ? formatPrice(holding.currentPrice, holding.type, currency, rates)
                  : "—"
            }
          />
          <CardStat
            label="Worth today"
            value={
              loading
                ? "…"
                : holding.currentValue != null
                  ? formatDisplayMoney(holding.currentValue, currency, rates)
                  : "—"
            }
          />
          <CardStat
            label="Gain / loss (%)"
            value={
              holding.profitLossPercent != null
                ? formatPercent(holding.profitLossPercent)
                : "—"
            }
            className={
              holding.profitLossPercent != null
                ? profitLossClass(holding.profitLossPercent)
                : undefined
            }
          />
          <CardStat
            label={metrics.belowLabel}
            value={
              metrics.belowPercent != null ? formatPercent(metrics.belowPercent) : "—"
            }
          />
        </dl>
      </button>
      {expanded ? (
        <div className="mt-4 space-y-3 border-t border-border pt-4">
          <dl className="grid grid-cols-2 gap-3">
            <CardStat label="Theme" value={holding.sector || "—"} />
            <CardStat
              label="Avg. price paid"
              value={formatPrice(holding.costPrice, holding.type, currency, rates)}
            />
            <CardStat
              label="Shares owned"
              value={
                holding.type === "cash"
                  ? formatCashAmount(
                      holding.quantity,
                      getCashCurrency(holding),
                      currency,
                      rates,
                    )
                  : formatQuantity(holding.quantity, holding.type)
              }
            />
            <CardStat
              label="Amount invested"
              value={formatDisplayMoney(holding.costValue, currency, rates)}
            />
            <CardStat
              label="Gain / loss ($)"
              value={
                holding.profitLoss != null
                  ? moneyOrDash(holding.profitLoss, false, currency, rates, true)
                  : "—"
              }
            />
            <CardStat
              label="Share of portfolio"
              value={
                holding.portfolioPercent != null
                  ? `${holding.portfolioPercent.toFixed(2)}%`
                  : "—"
              }
            />
            <CardStat
              label="Target %"
              value={
                holding.targetPercent != null
                  ? formatTargetPercent(holding.targetPercent)
                  : "—"
              }
            />
            <CardStat
              label="Gap to target"
              value={metrics.gap != null ? formatGapPoints(metrics.gap) : "—"}
            />
          </dl>
          {help ? (
            <p className="text-sm text-muted-foreground">
              <span className="font-medium text-foreground">
                {note === "flag" ? "Flag" : "Note"}.
              </span>{" "}
              {help}
            </p>
          ) : null}
          <HoldingExpandPanel
            holding={holding}
            currency={currency}
            rates={rates}
            dayChange={dayChange}
          />
          <div className="flex gap-2">
            <Button type="button" size="sm" variant="outline" onClick={onEdit}>
              Edit
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={onDelete}>
              Delete
            </Button>
          </div>
        </div>
      ) : null}
    </article>
  );
}

function CardStat({
  label,
  value,
  className,
}: {
  label: string;
  value: string;
  className?: string;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={cn("mt-0.5 text-sm font-medium tabular-nums", className)}>{value}</dd>
    </div>
  );
}

function TotalsBlock({
  amountInvested,
  worthToday,
  gain,
  targetSum,
  warning,
  currency,
  rates,
}: {
  amountInvested: number;
  worthToday: number | null;
  gain: number | null;
  targetSum: number | null;
  warning: string | null;
  currency: DisplayCurrency;
  rates: FxRates;
}) {
  return (
    <div className="rounded-lg border border-border bg-muted/30 p-4">
      <p className="text-sm font-semibold">Total</p>
      <dl className="mt-3 grid grid-cols-2 gap-3">
        <CardStat
          label="Amount invested"
          value={formatDisplayMoney(amountInvested, currency, rates)}
        />
        <CardStat
          label="Worth today"
          value={
            worthToday != null ? formatDisplayMoney(worthToday, currency, rates) : "—"
          }
        />
        <CardStat
          label="Gain / loss ($)"
          value={gain != null ? moneyOrDash(gain, false, currency, rates, true) : "—"}
          className={gain != null ? profitLossClass(gain) : undefined}
        />
        <CardStat
          label="Target %"
          value={targetSum != null ? formatTargetPercent(targetSum) : "—"}
        />
      </dl>
      {warning ? <p className="mt-3 text-sm text-foreground">{warning}</p> : null}
    </div>
  );
}
