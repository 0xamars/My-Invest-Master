import { belowHighColumnLabel } from "@/lib/portfolio/below-high";
import {
  formatCompactMoney,
  formatPrice,
} from "@/lib/portfolio/format";
import {
  GROUP_LABELS,
  criterionById,
  scoredCriteria,
  toggledCriteria,
  type Criterion,
  type CriterionId,
  type WatchlistGroupPrefs,
} from "@/lib/watchlist/criteria";
import type { CriterionCell } from "@/lib/watchlist/assemble";
import {
  columnColorSteps,
  targetVsPriceStep,
  type ScaleStep,
} from "@/lib/watchlist/color-scale";
import {
  averageMatchScores,
  roundMatchScore,
} from "@/lib/watchlist/match-score";
import { historyHighLabel } from "@/lib/watchlist/math";

export type WatchlistCompareRow = {
  symbol: string;
  name: string;
  asset: "stock" | "crypto";
  price: number | null;
  marketCap: number | null;
  asOf: string | null;
  fullHistory: boolean;
  pending: boolean;
  cells: Record<CriterionId, CriterionCell>;
};

export type SortDirection = "asc" | "desc";

export type WatchlistSortKey =
  | "symbol"
  | "match"
  | "price"
  | "marketCap"
  | CriterionId;

export type WatchlistSortState = {
  key: WatchlistSortKey;
  direction: SortDirection;
};

export const DEFAULT_WATCHLIST_SORT: WatchlistSortState = {
  key: "match",
  direction: "desc",
};

export function formatAsOf(iso: string | null): string | null {
  if (!iso) return null;
  const time = Date.parse(iso);
  if (!Number.isFinite(time)) return null;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(time));
}

export function earliestAsOf(rows: readonly { asOf: string | null }[]): string | null {
  let best: string | null = null;
  let bestTime = Number.POSITIVE_INFINITY;
  for (const row of rows) {
    if (!row.asOf) continue;
    const time = Date.parse(row.asOf);
    if (!Number.isFinite(time)) continue;
    if (time < bestTime) {
      bestTime = time;
      best = row.asOf;
    }
  }
  return best;
}

function formatSignedPercent(ratio: number): string {
  const points = ratio * 100;
  const sign = points > 0 ? "+" : "";
  return `${sign}${points.toFixed(1)}%`;
}

function formatPlainPercent(ratio: number): string {
  return `${(ratio * 100).toFixed(1)}%`;
}

function formatMultiple(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 100) {
    return value.toLocaleString("en-US", { maximumFractionDigits: 0 });
  }
  if (abs >= 10) return value.toFixed(1);
  return value.toFixed(2);
}

function formatScore(value: number): string {
  if (Number.isInteger(value)) return String(value);
  return value.toFixed(1);
}

export function formatCriterionCell(
  criterion: Criterion,
  cell: CriterionCell | undefined,
): string {
  if (!cell || cell.kind === "missing") return "—";
  if (cell.kind === "na") return "n/a";
  if (cell.value == null || !Number.isFinite(cell.value)) return "—";
  if (criterion.format === "mix") return cell.text ?? "—";
  if (criterion.format === "money") return formatCompactMoney(cell.value);
  if (criterion.format === "score") return formatScore(cell.value);
  if (criterion.format === "multiple") {
    if (criterion.negativeIsWorst && cell.value === 0) return "—";
    return formatMultiple(cell.value);
  }
  if (criterion.tone === "change") return formatSignedPercent(cell.value);
  return formatPlainPercent(cell.value);
}

export function formatPriceCell(
  price: number | null,
  asset: "stock" | "crypto",
): string {
  if (price == null || !Number.isFinite(price)) return "—";
  return formatPrice(price, asset);
}

export function scoresForRows(
  rows: readonly WatchlistCompareRow[],
  groups: WatchlistGroupPrefs,
): Array<number | null> {
  const criteria = scoredCriteria(groups);
  return averageMatchScores({
    tickerCount: rows.length,
    criteria: criteria.map((criterion) => ({
      direction: criterion.direction,
      values: rows.map((row) => {
        const cell = row.cells[criterion.id];
        if (!cell || cell.kind !== "value") return null;
        if (
          criterion.negativeIsWorst &&
          (cell.value == null || cell.value <= 0)
        ) {
          return null;
        }
        return cell.value;
      }),
    })),
  }).map(roundMatchScore);
}

export function historyColumnLabel(
  rows: readonly WatchlistCompareRow[],
): "Below all-time high" | "Below 6-year high" {
  return belowHighColumnLabel(
    rows
      .filter((row) => row.asset === "stock")
      .map((row) => ({
        percent: row.cells.belowHistoryHigh?.kind === "value" ? 1 : null,
        fullHistory: row.fullHistory,
      })),
  );
}

export function criterionLabel(
  id: CriterionId,
  historyLabel: "Below all-time high" | "Below 6-year high",
): string {
  if (id === "belowHistoryHigh") return historyLabel;
  return criterionById(id).label;
}

export function criterionShortLabel(
  id: CriterionId,
  historyLabel: "Below all-time high" | "Below 6-year high",
): string {
  if (id === "belowHistoryHigh") {
    return historyLabel === "Below 6-year high" ? "vs 6Y high" : "vs ATH";
  }
  return criterionById(id).shortLabel;
}

export function scaleValueFromCell(
  cell: CriterionCell | undefined,
): number | null {
  if (!cell || cell.kind !== "value") return null;
  if (cell.value == null || !Number.isFinite(cell.value)) return null;
  return cell.value;
}

/** Scale steps keyed by ticker, then by criterion or `targetConsensus`. */
export function watchlistColumnTints(
  rows: readonly WatchlistCompareRow[],
  criteria: readonly Criterion[],
): Map<string, Record<string, ScaleStep | null>> {
  const tints = new Map<string, Record<string, ScaleStep | null>>();
  for (const row of rows) tints.set(row.symbol.toUpperCase(), {});

  for (const criterion of criteria) {
    if (criterion.id === "targetConsensus") {
      for (const row of rows) {
        const cell = row.cells.targetConsensus;
        tints.get(row.symbol.toUpperCase())!.targetConsensus = targetVsPriceStep(
          scaleValueFromCell(cell),
          row.price,
        );
      }
      continue;
    }
    if (criterion.colorScale === "none") continue;
    const values = rows.map((row) => scaleValueFromCell(row.cells[criterion.id]));
    const steps = columnColorSteps(values, criterion.colorScale, {
      negativeIsWorst: criterion.negativeIsWorst,
    });
    rows.forEach((row, index) => {
      tints.get(row.symbol.toUpperCase())![criterion.id] = steps[index] ?? null;
    });
  }
  return tints;
}

export function rowHistoryLabel(fullHistory: boolean): "Below all-time high" | "Below 6-year high" {
  return historyHighLabel(fullHistory);
}

function numericSortValue(
  row: WatchlistCompareRow,
  score: number | null,
  key: WatchlistSortKey,
): number | null {
  if (key === "match") return score;
  if (key === "price") return row.price;
  if (key === "marketCap") return row.marketCap;
  if (key === "symbol") return null;
  const cell = row.cells[key];
  if (!cell || cell.kind !== "value") return null;
  return cell.value;
}

function criterionSortsNegativesLast(key: WatchlistSortKey): boolean {
  if (key === "symbol" || key === "match" || key === "price" || key === "marketCap") {
    return false;
  }
  return criterionById(key).negativeIsWorst;
}

function compareMissingLast(
  a: number | null,
  b: number | null,
  direction: SortDirection,
  negativesLast = false,
): number {
  const aMissing = a == null || !Number.isFinite(a);
  const bMissing = b == null || !Number.isFinite(b);
  if (aMissing && bMissing) return 0;
  if (aMissing) return 1;
  if (bMissing) return -1;
  if (negativesLast) {
    const aNeg = a <= 0;
    const bNeg = b <= 0;
    if (aNeg && !bNeg) return 1;
    if (!aNeg && bNeg) return -1;
  }
  const diff = a - b;
  return direction === "asc" ? diff : -diff;
}

export function sortWatchlistRows<T extends WatchlistCompareRow>(
  rows: readonly T[],
  scores: readonly (number | null)[],
  sort: WatchlistSortState,
): T[] {
  const indexed = rows.map((row, index) => ({ row, index }));
  indexed.sort((a, b) => {
    if (sort.key === "symbol") {
      const byName = a.row.symbol.localeCompare(b.row.symbol, undefined, {
        sensitivity: "base",
      });
      const directed = sort.direction === "asc" ? byName : -byName;
      if (directed !== 0) return directed;
    } else {
      const diff = compareMissingLast(
        numericSortValue(a.row, scores[a.index] ?? null, sort.key),
        numericSortValue(b.row, scores[b.index] ?? null, sort.key),
        sort.direction,
        criterionSortsNegativesLast(sort.key),
      );
      if (diff !== 0) return diff;
    }
    const bySize = compareMissingLast(
      a.row.marketCap,
      b.row.marketCap,
      "desc",
    );
    if (bySize !== 0) return bySize;
    return a.row.symbol.localeCompare(b.row.symbol, undefined, {
      sensitivity: "base",
    });
  });
  return indexed.map((item) => item.row);
}

export function nextWatchlistSort(
  current: WatchlistSortState,
  key: WatchlistSortKey,
): WatchlistSortState {
  if (current.key === key) {
    return {
      key,
      direction: current.direction === "asc" ? "desc" : "asc",
    };
  }
  return { key, direction: key === "symbol" ? "asc" : "desc" };
}

export function rowIsMissingVisibleData(
  row: WatchlistCompareRow,
  groups: WatchlistGroupPrefs,
): boolean {
  if (row.pending) return false;
  if (row.price == null || row.marketCap == null) return true;
  for (const criterion of toggledCriteria(groups)) {
    const cell = row.cells[criterion.id];
    if (!cell || cell.kind !== "value") return true;
  }
  return false;
}

export function visibleGroupSpans(
  groups: WatchlistGroupPrefs,
): Array<{ id: string; label: string; count: number }> {
  const spans: Array<{ id: string; label: string; count: number }> = [];
  for (const criterion of toggledCriteria(groups)) {
    const last = spans[spans.length - 1];
    if (last && last.id === criterion.group) {
      last.count += 1;
      continue;
    }
    spans.push({
      id: criterion.group,
      label: GROUP_LABELS[criterion.group],
      count: 1,
    });
  }
  return spans;
}
