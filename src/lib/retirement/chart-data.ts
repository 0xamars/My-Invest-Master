import {
  BRAND_GREEN_DEEP,
  BRAND_ORANGE,
  getProjectionAssetColor,
} from "@/lib/portfolio/chart-theme";
import type { MonteCarloPercentileBand } from "@/lib/retirement/monte-carlo";
import { findDepletionYear as findDepletionYearFromRows } from "@/lib/retirement/projections";
import type { RetirementPlanAsset, YearProjection } from "@/types/retirement";

export type ProjectionChartView =
  | "total-closing"
  | "opening-vs-closing"
  | "composition"
  | "appreciation-vs-expenses"
  | "income-vs-spend"
  | "net-change"
  | "post-growth-vs-close";

export const PROJECTION_CHART_VIEWS: {
  id: ProjectionChartView;
  label: string;
}[] = [
  { id: "total-closing", label: "Total (Closing)" },
  { id: "opening-vs-closing", label: "Opening vs Closing" },
  { id: "composition", label: "Composition (Stacked by Asset)" },
  { id: "appreciation-vs-expenses", label: "Appreciation vs Expenses" },
  { id: "income-vs-spend", label: "Income vs Spend" },
  { id: "net-change", label: "Net Change (Close - Open)" },
  { id: "post-growth-vs-close", label: "Post-Growth vs Close" },
];

/** Monte Carlo bands plotted as Bad / Typical / Good. Matches monte-carlo.ts. */
export const MONTE_CARLO_BAD_PERCENTILE = 10;
export const MONTE_CARLO_TYPICAL_PERCENTILE = 50;
export const MONTE_CARLO_GOOD_PERCENTILE = 90;

export const PROJECTION_GOOD_LINE = "var(--chart-projection-good)";
export const PROJECTION_TYPICAL_LINE = "var(--chart-projection-typical)";
export const PROJECTION_BAD_LINE = "var(--chart-projection-bad)";
export const PROJECTION_BASELINE_LINE = "var(--chart-projection-baseline)";
export const PROJECTION_BAND_FILL = "var(--chart-projection-band)";
export const PROJECTION_WITHDRAWAL_BAR = BRAND_ORANGE;
export const PROJECTION_RETIREMENT_LINE_COLOR = BRAND_ORANGE;
export const PROJECTION_DEPLETION_LINE_COLOR = "var(--chart-negative)";
export const PROJECTION_PRIMARY_LINE = "var(--chart-positive)";
export const PROJECTION_SECONDARY_LINE = BRAND_ORANGE;
export const PROJECTION_POSITIVE = "var(--chart-positive)";
export const PROJECTION_NEGATIVE = "var(--chart-negative)";
export const PROJECTION_ACCENT_DEEP = BRAND_GREEN_DEEP;

export const PROJECTION_MONTE_CARLO_LABELS = {
  bad: `Bad (${MONTE_CARLO_BAD_PERCENTILE}th pct)`,
  typical: `Typical (${MONTE_CARLO_TYPICAL_PERCENTILE}th pct)`,
  good: `Good (${MONTE_CARLO_GOOD_PERCENTILE}th pct)`,
  closingBalance: "Steady-rate baseline",
} as const;

/** Legend and tooltip order: Bad → Typical → Good → steady-rate baseline. */
export const PROJECTION_MONTE_CARLO_SERIES_ORDER = [
  "bad",
  "typical",
  "good",
  "closingBalance",
] as const;

export function projectionChartViewLabel(
  id: ProjectionChartView,
  showMonteCarloBand: boolean,
): string {
  if (id === "total-closing" && showMonteCarloBand) {
    return "Bad, typical, good";
  }
  return PROJECTION_CHART_VIEWS.find((option) => option.id === id)?.label ?? id;
}

/** Base UI Select.Value needs this map; otherwise the trigger prints the raw id. */
export function projectionChartViewSelectItems(
  showMonteCarloBand: boolean,
): Record<ProjectionChartView, string> {
  return Object.fromEntries(
    PROJECTION_CHART_VIEWS.map((option) => [
      option.id,
      projectionChartViewLabel(option.id, showMonteCarloBand),
    ]),
  ) as Record<ProjectionChartView, string>;
}

export interface ProjectionChartRow {
  year: number;
  yearLabel: string;
  openingBalance: number;
  closingBalance: number;
  balanceAfterAppreciation: number;
  assetAppreciation: number;
  lifestyleSpending: number;
  contribution: number;
  income: number;
  portfolioWithdrawal: number;
  netChange: number;
  p10?: number;
  p50?: number;
  p90?: number;
  mcBand?: number;
  bad?: number;
  typical?: number;
  good?: number;
  spread?: number;
  [assetKey: string]: number | string | undefined;
}

/** Keys that must never appear as tooltip labels on the default surface. */
export const PROJECTION_TOOLTIP_HIDDEN_KEYS = new Set([
  "p10",
  "p50",
  "p90",
  "mcBand",
  "spread",
]);

/** Smallest asset value at bottom of stack, largest on top (uses current portfolio value). */
export function sortAssetsForCompositionStack(
  assets: RetirementPlanAsset[],
): RetirementPlanAsset[] {
  return [...assets].sort((a, b) => {
    const valueA = a.unitPrice * a.quantity;
    const valueB = b.unitPrice * b.quantity;
    if (valueA !== valueB) return valueA - valueB;
    return a.symbol.localeCompare(b.symbol);
  });
}

export function buildProjectionChartData(
  projections: YearProjection[],
  assets: RetirementPlanAsset[],
  percentiles?: MonteCarloPercentileBand[],
): ProjectionChartRow[] {
  const bandByYear = new Map(
    (percentiles ?? []).map((band) => [band.year, band]),
  );

  return projections.map((projection) => {
    const band = bandByYear.get(projection.year);
    const row: ProjectionChartRow = {
      year: projection.year,
      yearLabel: String(projection.year),
      openingBalance: projection.openingBalance,
      closingBalance: projection.closingBalance,
      balanceAfterAppreciation: projection.balanceAfterAppreciation,
      assetAppreciation: projection.assetAppreciation,
      lifestyleSpending:
        projection.lifestyleSpending > 0
          ? -projection.lifestyleSpending
          : 0,
      contribution: projection.contribution,
      income: projection.income,
      portfolioWithdrawal:
        projection.portfolioWithdrawal > 0
          ? -projection.portfolioWithdrawal
          : 0,
      netChange: projection.closingBalance - projection.openingBalance,
    };

    if (band) {
      row.p10 = band.p10;
      row.p50 = band.p50;
      row.p90 = band.p90;
      row.mcBand = Math.max(0, band.p90 - band.p10);
      row.bad = Math.max(0, band.p10);
      row.typical = Math.max(0, band.p50);
      row.good = Math.max(0, band.p90);
      row.spread = Math.max(0, band.p90 - band.p10);
    }

    for (const asset of assets) {
      row[`asset_${asset.id}`] =
        projection.assetBreakdown[asset.id] ?? 0;
    }

    return row;
  });
}

export function buildProjectionChartConfig(
  view: ProjectionChartView,
  assets: RetirementPlanAsset[],
  options: { monteCarlo?: boolean } = {},
): Record<string, { label: string; color: string }> {
  switch (view) {
    case "total-closing":
      if (options.monteCarlo) {
        return {
          bad: {
            label: PROJECTION_MONTE_CARLO_LABELS.bad,
            color: PROJECTION_BAD_LINE,
          },
          typical: {
            label: PROJECTION_MONTE_CARLO_LABELS.typical,
            color: PROJECTION_TYPICAL_LINE,
          },
          good: {
            label: PROJECTION_MONTE_CARLO_LABELS.good,
            color: PROJECTION_GOOD_LINE,
          },
          closingBalance: {
            label: PROJECTION_MONTE_CARLO_LABELS.closingBalance,
            color: PROJECTION_BASELINE_LINE,
          },
        };
      }
      return {
        closingBalance: {
          label: "Closing balance",
          color: PROJECTION_PRIMARY_LINE,
        },
      };
    case "opening-vs-closing":
      return {
        openingBalance: {
          label: "Opening balance",
          color: PROJECTION_SECONDARY_LINE,
        },
        closingBalance: {
          label: "Closing balance",
          color: PROJECTION_PRIMARY_LINE,
        },
      };
    case "composition": {
      const config: Record<string, { label: string; color: string }> = {};
      for (const asset of assets) {
        config[`asset_${asset.id}`] = {
          label: asset.symbol,
          color: getProjectionAssetColor(asset.id, assets),
        };
      }
      return config;
    }
    case "appreciation-vs-expenses":
      return {
        assetAppreciation: {
          label: "Asset appreciation",
          color: PROJECTION_POSITIVE,
        },
        lifestyleSpending: {
          label: "Lifestyle spending",
          color: PROJECTION_NEGATIVE,
        },
      };
    case "income-vs-spend":
      return {
        income: {
          label: "Income",
          color: PROJECTION_POSITIVE,
        },
        lifestyleSpending: {
          label: "Lifestyle spending",
          color: PROJECTION_NEGATIVE,
        },
        portfolioWithdrawal: {
          label: "Portfolio withdrawal",
          color: PROJECTION_WITHDRAWAL_BAR,
        },
      };
    case "net-change":
      return {
        netChange: {
          label: "Net change",
          color: PROJECTION_POSITIVE,
        },
      };
    case "post-growth-vs-close":
      return {
        balanceAfterAppreciation: {
          label: "After appreciation",
          color: PROJECTION_SECONDARY_LINE,
        },
        closingBalance: {
          label: "Closing balance",
          color: PROJECTION_PRIMARY_LINE,
        },
      };
    default:
      return {};
  }
}

/** First year the portfolio closing balance reaches zero (within projections). */
export function findDepletionYear(
  projections: YearProjection[],
): number | null {
  return findDepletionYearFromRows(projections);
}

function viewValueKeys(
  view: ProjectionChartView,
  assetKeys: string[],
): string[] {
  switch (view) {
    case "total-closing":
      return ["closingBalance"];
    case "opening-vs-closing":
      return ["openingBalance", "closingBalance"];
    case "composition":
      return assetKeys;
    case "appreciation-vs-expenses":
      return ["assetAppreciation", "lifestyleSpending"];
    case "income-vs-spend":
      return ["income", "lifestyleSpending", "portfolioWithdrawal"];
    case "net-change":
      return ["netChange"];
    case "post-growth-vs-close":
      return ["balanceAfterAppreciation", "closingBalance"];
    default:
      return ["closingBalance"];
  }
}

function niceStep(rawStep: number): number {
  if (rawStep <= 0) return 1;
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const normalized = rawStep / magnitude;

  if (normalized <= 1) return magnitude;
  if (normalized <= 2) return 2 * magnitude;
  if (normalized <= 5) return 5 * magnitude;
  return 10 * magnitude;
}

function niceCeil(value: number, step: number): number {
  return Math.ceil(value / step) * step;
}

function niceFloor(value: number, step: number): number {
  return Math.floor(value / step) * step;
}

/** Tight Y-axis range from visible series — avoids excess headroom. */
export function computeProjectionYDomain(
  chartData: ProjectionChartRow[],
  view: ProjectionChartView,
  assetKeys: string[],
  extraValues: number[] = [],
): [number, number] {
  if (chartData.length === 0) return [0, 100];

  let min = 0;
  let max = 0;

  for (const row of chartData) {
    if (view === "composition") {
      const total = assetKeys.reduce(
        (sum, key) => sum + Number(row[key] ?? 0),
        0,
      );
      max = Math.max(max, total);
    } else {
      for (const key of viewValueKeys(view, assetKeys)) {
        const value = Number(row[key] ?? 0);
        max = Math.max(max, value);
        min = Math.min(min, value);
      }
      if (view === "total-closing") {
        max = Math.max(
          max,
          Number(row.p90 ?? 0),
          Number(row.p50 ?? 0),
          Number(row.p10 ?? 0),
          Number(row.typical ?? 0),
          Number(row.good ?? 0),
          Number(row.bad ?? 0),
        );
      }
    }
  }

  for (const value of extraValues) {
    if (!Number.isFinite(value)) continue;
    // Keep the axis on the plotted series. A distant target would squash the lines.
    if (value > max * 1.15 && max > 0) continue;
    max = Math.max(max, value);
    min = Math.min(min, value);
  }

  if (max === 0 && min === 0) return [0, 100];

  const span = Math.max(max - min, max * 0.05, 1);
  const step = niceStep(span / 4);
  const paddedMax = niceCeil(max + span * 0.06, step);
  const paddedMin = min < 0 ? niceFloor(min - span * 0.06, step) : 0;

  return [paddedMin, paddedMax];
}

/** Minimum pixel gap between projection x-axis labels. */
export const PROJECTION_TICK_MIN_GAP_PX = 28;

/** Default narrow viewport used when the chart has not measured yet. */
export const NARROW_PROJECTION_VIEWPORT_PX = 390;

export interface ProjectionXAxisTickLayout {
  /** Viewport or plot width in CSS pixels. Narrow charts default to 390. */
  widthPx?: number;
  /** Target / Depletion years that keep their own labels. */
  milestoneYears?: readonly number[];
}

/**
 * Usable x-axis width for a Retire chart at a given viewport.
 * Subtracts page padding, card padding, the y-axis, and chart margins.
 */
export function projectionAxisWidthPx(viewportWidthPx: number): number {
  return Math.max(160, viewportWidthPx - 112);
}

function nearestYear(years: number[], target: number): number {
  return years.reduce((best, year) =>
    Math.abs(year - target) < Math.abs(best - target) ? year : best,
  );
}

function evenYearTicks(years: number[], count: number): number[] {
  const first = years[0]!;
  const last = years[years.length - 1]!;
  if (count <= 1 || first === last) return [first];
  if (count === 2 || years.length <= 2) return [first, last];

  const picked: number[] = [first];
  const span = last - first;
  for (let index = 1; index < count - 1; index += 1) {
    const year = nearestYear(years, first + (span * index) / (count - 1));
    if (year !== first && year !== last && !picked.includes(year)) {
      picked.push(year);
    }
  }
  picked.push(last);
  return picked;
}

function yearPixelX(
  year: number,
  first: number,
  last: number,
  widthPx: number,
): number {
  if (last === first) return 0;
  return ((year - first) / (last - first)) * widthPx;
}

function ticksRespectMinGap(
  ticks: number[],
  milestoneYears: readonly number[],
  first: number,
  last: number,
  widthPx: number,
  minGapPx: number,
): boolean {
  const tickXs = ticks.map((year) => yearPixelX(year, first, last, widthPx));
  for (let i = 0; i < tickXs.length; i += 1) {
    for (let j = i + 1; j < tickXs.length; j += 1) {
      if (Math.abs(tickXs[i]! - tickXs[j]!) < minGapPx) return false;
    }
    for (const milestone of milestoneYears) {
      if (ticks[i] === milestone) return false;
      if (
        Math.abs(tickXs[i]! - yearPixelX(milestone, first, last, widthPx)) <
        minGapPx
      ) {
        return false;
      }
    }
  }
  return true;
}

function dropCrowdedTicks(
  ticks: number[],
  milestoneYears: readonly number[],
  first: number,
  last: number,
  widthPx: number,
  minGapPx: number,
): number[] {
  const kept: number[] = [];
  for (const year of ticks) {
    const x = yearPixelX(year, first, last, widthPx);
    const hitsMilestone = milestoneYears.some(
      (milestone) =>
        year === milestone ||
        Math.abs(x - yearPixelX(milestone, first, last, widthPx)) < minGapPx,
    );
    if (hitsMilestone) continue;
    const hitsKept = kept.some(
      (keptYear) =>
        Math.abs(x - yearPixelX(keptYear, first, last, widthPx)) < minGapPx,
    );
    if (hitsKept) continue;
    kept.push(year);
  }
  return kept;
}

/** Year ticks for the projection chart. Narrow screens keep evenly spaced labels. */
export function buildProjectionXAxisTicks(
  years: number[],
  narrow = false,
  layout: ProjectionXAxisTickLayout = {},
): number[] {
  if (years.length === 0) return [];
  if (narrow) {
    const first = years[0]!;
    const last = years[years.length - 1]!;
    const widthPx = projectionAxisWidthPx(
      layout.widthPx ?? NARROW_PROJECTION_VIEWPORT_PX,
    );
    const milestoneYears = layout.milestoneYears ?? [];
    const maxCount = Math.min(5, years.length);

    for (let count = maxCount; count >= 2; count -= 1) {
      const even = evenYearTicks(years, count);
      const spaced = dropCrowdedTicks(
        even,
        milestoneYears,
        first,
        last,
        widthPx,
        PROJECTION_TICK_MIN_GAP_PX,
      );
      if (
        spaced.length >= 2 &&
        ticksRespectMinGap(
          spaced,
          milestoneYears,
          first,
          last,
          widthPx,
          PROJECTION_TICK_MIN_GAP_PX,
        )
      ) {
        return spaced;
      }
    }

    return dropCrowdedTicks(
      evenYearTicks(years, Math.min(2, years.length)),
      milestoneYears,
      first,
      last,
      widthPx,
      PROJECTION_TICK_MIN_GAP_PX,
    );
  }

  if (years.length <= 8) return years;
  const step = years.length > 24 ? 5 : years.length > 16 ? 4 : 3;
  return years.filter((_, index) => index % step === 0 || index === years.length - 1);
}

export function formatProjectionAxisYear(year: number, narrow: boolean): string {
  if (!narrow) return String(year);
  return `'${String(year).slice(-2)}`;
}

const MILESTONE_CAPTION_CHAR_PX = 5.6;
const MILESTONE_CAPTION_GAP_PX = 4;

/** Narrow charts use short milestone captions; wide charts keep sentence case. */
export function projectionMilestoneCaption(
  caption: string,
  narrow: boolean,
): string {
  if (caption === "Depletion Year" || caption === "Depletion year") {
    return narrow ? "Depletes" : "Depletion year";
  }
  if (narrow && (caption === "Target year" || caption === "Target")) {
    return "Target";
  }
  return caption;
}

export function estimateMilestoneCaptionWidthPx(caption: string): number {
  return Math.max(24, caption.length * MILESTONE_CAPTION_CHAR_PX);
}

/** True when two centered captions sit closer than their combined half-widths. */
export function milestoneCaptionsCollide(
  leftPixelX: number,
  leftCaption: string,
  rightPixelX: number,
  rightCaption: string,
): boolean {
  const combinedHalf =
    (estimateMilestoneCaptionWidthPx(leftCaption) +
      estimateMilestoneCaptionWidthPx(rightCaption)) /
    2;
  return (
    Math.abs(leftPixelX - rightPixelX) <
    combinedHalf + MILESTONE_CAPTION_GAP_PX
  );
}

function staggerRows(
  milestones: Array<{ pixelX: number; caption: string }>,
  collides: (
    earlier: { pixelX: number; caption: string },
    current: { pixelX: number; caption: string },
  ) => boolean,
): number[] {
  const rows = milestones.map(() => 0);
  const order = milestones
    .map((milestone, index) => ({ ...milestone, index }))
    .sort((left, right) => left.pixelX - right.pixelX);

  for (let i = 0; i < order.length; i += 1) {
    const current = order[i]!;
    for (let j = 0; j < i; j += 1) {
      const earlier = order[j]!;
      if (rows[current.index] === rows[earlier.index] && collides(earlier, current)) {
        rows[current.index] = rows[earlier.index]! + 1;
      }
    }
  }
  return rows;
}

/** Row index for each milestone year. Years closer than 28px stagger. */
export function milestoneYearRows(
  milestones: Array<{ pixelX: number; caption: string }>,
): number[] {
  return staggerRows(
    milestones,
    (earlier, current) =>
      Math.abs(current.pixelX - earlier.pixelX) < PROJECTION_TICK_MIN_GAP_PX,
  );
}

/** Row index for each caption. Colliding captions stagger onto the next row. */
export function milestoneCaptionRows(
  milestones: Array<{ pixelX: number; caption: string }>,
): number[] {
  const yearRows = milestoneYearRows(milestones);
  const captionRows = staggerRows(milestones, (earlier, current) =>
    milestoneCaptionsCollide(
      earlier.pixelX,
      earlier.caption,
      current.pixelX,
      current.caption,
    ),
  );
  return captionRows.map((row, index) => Math.max(row, yearRows[index] ?? 0));
}

/** Even Y ticks whose compact labels stay distinct after million rounding. */
export function projectionYTicks(domain: [number, number]): number[] {
  const [min, max] = domain;
  if (!(max > min)) return [min];
  const span = max - min;
  const rawStep = span / 4;
  const step = niceStep(rawStep);
  const ticks: number[] = [];
  const start = Math.ceil(min / step) * step;
  for (let value = start; value <= max + step * 0.01; value += step) {
    ticks.push(Number(value.toFixed(6)));
  }
  if (ticks[0] !== min) ticks.unshift(min);
  if (ticks[ticks.length - 1] !== max) ticks.push(max);
  return ticks;
}
