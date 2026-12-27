"use client";

import { useEffect, useId, useMemo, useState } from "react";
import {
  Area,
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ReferenceLine,
  XAxis,
  YAxis,
} from "recharts";
import {
  AnalyticsChartCard,
  AnalyticsChartEmpty,
} from "@/components/analytics/analytics-chart-card";
import {
  ChartContainer,
  ChartTooltip,
  type ChartConfig,
} from "@/components/ui/chart";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  buildProjectionChartConfig,
  buildProjectionChartData,
  buildProjectionXAxisTicks,
  computeProjectionYDomain,
  projectionYTicks,
  findDepletionYear,
  projectionChartViewLabel,
  projectionChartViewSelectItems,
  sortAssetsForCompositionStack,
  PROJECTION_BAD_LINE,
  PROJECTION_BAND_FILL,
  PROJECTION_BASELINE_LINE,
  PROJECTION_CHART_VIEWS,
  PROJECTION_DEPLETION_LINE_COLOR,
  PROJECTION_GOOD_LINE,
  PROJECTION_NEGATIVE,
  PROJECTION_POSITIVE,
  PROJECTION_PRIMARY_LINE,
  PROJECTION_RETIREMENT_LINE_COLOR,
  PROJECTION_SECONDARY_LINE,
  PROJECTION_MONTE_CARLO_SERIES_ORDER,
  PROJECTION_TOOLTIP_HIDDEN_KEYS,
  PROJECTION_TYPICAL_LINE,
  PROJECTION_WITHDRAWAL_BAR,
  type ProjectionChartView,
} from "@/lib/retirement/chart-data";
import { ProjectionXAxisLabels } from "@/components/retirement/projection-x-axis-labels";
import {
  CHART_AXIS_COLOR,
  CHART_GRID_COLOR,
  getProjectionAssetColor,
} from "@/lib/portfolio/chart-theme";
import {
  formatProjectionCompactMoney,
  formatProjectionMoney,
  formatProjectionSpending,
} from "@/lib/retirement/format";
import { projectionChartRevision } from "@/lib/retirement/plan-chart";
import { cn } from "@/lib/utils";
import type { DisplayCurrency, FxRates } from "@/types/currency";
import type { MonteCarloPercentileBand } from "@/lib/retirement/monte-carlo";
import type { RetirementPlanAsset, YearProjection } from "@/types/retirement";

interface RetirementPlanProjectionsChartProps {
  projections: YearProjection[];
  assets: RetirementPlanAsset[];
  currency: DisplayCurrency;
  rates: FxRates;
  retirementYear: number | null;
  percentiles?: MonteCarloPercentileBand[];
  /** Target nest egg at the target age, in future dollars. */
  targetNominal?: number;
  /** Shown when there is nothing to plot. */
  emptyMessage?: string;
}

const AXIS_TICK = { fill: CHART_AXIS_COLOR, fontSize: 11, fontWeight: 500 };
const MONTE_CARLO_DASHED_KEYS = new Set(["closingBalance"]);

function monteCarloSeriesRank(item: {
  dataKey?: string | number;
  name?: string | number;
  value?: string | number;
}): number {
  const candidates = [item.dataKey, item.name, item.value].map((value) =>
    String(value ?? ""),
  );
  for (const [index, key] of PROJECTION_MONTE_CARLO_SERIES_ORDER.entries()) {
    if (candidates.includes(key)) return index;
  }
  return 99;
}

function sortMonteCarloItems<
  T extends {
    dataKey?: string | number;
    name?: string | number;
    value?: string | number;
  },
>(items: T[], enabled: boolean): T[] {
  if (!enabled) return items;
  return [...items].sort(
    (left, right) => monteCarloSeriesRank(left) - monteCarloSeriesRank(right),
  );
}

function ProjectionChartTooltip({
  active,
  payload,
  label,
  currency,
  rates,
  chartConfig,
  dashedKeys,
  sortMonteCarlo,
}: {
  active?: boolean;
  payload?: Array<{
    type?: string;
    value?: number | string;
    dataKey?: string | number;
    name?: string | number;
    color?: string;
  }>;
  label?: string | number;
  currency: DisplayCurrency;
  rates: FxRates;
  chartConfig: ChartConfig;
  dashedKeys?: ReadonlySet<string>;
  sortMonteCarlo?: boolean;
}) {
  if (!active || !payload?.length) return null;

  const seen = new Set<string>();
  const items = sortMonteCarloItems(
    payload.filter((item) => {
      const key = String(item.dataKey ?? item.name ?? "value");
      if (
        item.type === "none" ||
        item.value == null ||
        PROJECTION_TOOLTIP_HIDDEN_KEYS.has(key) ||
        seen.has(key)
      ) {
        return false;
      }
      seen.add(key);
      return true;
    }),
    Boolean(sortMonteCarlo),
  );

  return (
    <div className="w-[min(16.5rem,calc(100vw-3.5rem))] max-w-[calc(100vw-3.5rem)] rounded-xl border border-border/40 bg-card px-3 py-3 shadow-2xl sm:min-w-[210px] sm:px-4">
      <p className="mb-2.5 border-b border-border/35 pb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
        Year {label}
      </p>
      <div className="space-y-2">
        {items.map((item) => {
          const key = String(item.dataKey ?? item.name ?? "value");
          const configEntry = chartConfig[key as keyof typeof chartConfig];
          const color =
            (configEntry && "color" in configEntry && configEntry.color) ||
            (typeof item.color === "string" ? item.color : PROJECTION_PRIMARY_LINE);
          const dashed = dashedKeys?.has(key) ?? false;

          return (
            <div key={key} className="flex items-center justify-between gap-4">
              <div className="flex min-w-0 items-center gap-2">
                {dashed ? (
                  <span
                    className="h-0 w-3.5 shrink-0 border-t-2 border-dashed"
                    style={{ borderColor: String(color) }}
                    aria-hidden
                  />
                ) : (
                  <span
                    className="size-2.5 shrink-0 rounded-full ring-1 ring-white/10"
                    style={{ backgroundColor: String(color) }}
                  />
                )}
                <span className="text-xs leading-snug text-muted-foreground">
                  {configEntry?.label ?? key}
                </span>
              </div>
              <span className="shrink-0 text-xs font-semibold tabular-nums text-foreground">
                {key === "lifestyleSpending" || key === "portfolioWithdrawal"
                  ? formatProjectionSpending(
                      Math.abs(Number(item.value)),
                      currency,
                      rates,
                    )
                  : formatProjectionMoney(Number(item.value), currency, rates)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ProjectionChartLegend({
  items,
}: {
  items: Array<{
    key: string;
    label: string;
    color: string;
    dashed?: boolean;
  }>;
}) {
  if (items.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 px-1 pt-1">
      {items.map((item) => (
        <div key={item.key} className="flex min-w-0 items-center gap-1.5">
          {item.dashed ? (
            <span
              className="h-0 w-4 shrink-0 border-t-2 border-dashed"
              style={{ borderColor: item.color }}
              aria-hidden
            />
          ) : (
            <span
              className="h-2 w-2 shrink-0 rounded-[2px]"
              style={{ backgroundColor: item.color }}
              aria-hidden
            />
          )}
          <span className="text-xs leading-snug text-muted-foreground">
            {item.label}
          </span>
        </div>
      ))}
    </div>
  );
}

export function RetirementPlanProjectionsChart({
  projections,
  assets,
  currency,
  rates,
  retirementYear,
  percentiles,
  targetNominal = 0,
  emptyMessage = "Add assets to generate projection charts.",
}: RetirementPlanProjectionsChartProps) {
  const [view, setView] = useState<ProjectionChartView>("total-closing");
  const [narrow, setNarrow] = useState(false);
  const [viewportWidth, setViewportWidth] = useState(390);
  const gradientIdPrefix = useId().replace(/:/g, "");

  useEffect(() => {
    const media = window.matchMedia("(max-width: 639px)");
    const sync = () => {
      setNarrow(media.matches);
      setViewportWidth(window.innerWidth);
    };
    sync();
    media.addEventListener("change", sync);
    window.addEventListener("resize", sync);
    return () => {
      media.removeEventListener("change", sync);
      window.removeEventListener("resize", sync);
    };
  }, []);

  const chartData = useMemo(
    () => buildProjectionChartData(projections, assets, percentiles),
    [projections, assets, percentiles],
  );
  const showMonteCarloBand = Boolean(
    percentiles &&
      percentiles.length > 0 &&
      chartData.some((row) => row.p90 != null),
  );

  const compositionAssets = useMemo(
    () => sortAssetsForCompositionStack(assets),
    [assets],
  );

  const chartAssets = view === "composition" ? compositionAssets : assets;

  const chartConfig = useMemo(() => {
    const configAssets = view === "composition" ? assets : chartAssets;
    const raw = buildProjectionChartConfig(view, configAssets, {
      monteCarlo: view === "total-closing" && showMonteCarloBand,
    });
    return raw satisfies ChartConfig;
  }, [view, chartAssets, assets, showMonteCarloBand]);

  const assetKeys = useMemo(
    () => chartAssets.map((asset) => `asset_${asset.id}`),
    [chartAssets],
  );

  const yearValues = useMemo(
    () => chartData.map((row) => row.year),
    [chartData],
  );

  const balanceView =
    view === "total-closing" ||
    view === "opening-vs-closing" ||
    view === "post-growth-vs-close";
  const showTargetLine = balanceView && targetNominal > 0;

  const yDomain = useMemo(
    () =>
      computeProjectionYDomain(chartData, view, assetKeys),
    [chartData, view, assetKeys],
  );

  const depletionYear = useMemo(
    () => findDepletionYear(projections),
    [projections],
  );

  const showRetirementLine = useMemo(
    () =>
      retirementYear != null &&
      chartData.some((row) => row.year >= retirementYear),
    [chartData, retirementYear],
  );

  const showDepletionLine = useMemo(
    () =>
      depletionYear !== null &&
      chartData.some((row) => row.year === depletionYear),
    [chartData, depletionYear],
  );

  const retirementLineX = retirementYear != null ? retirementYear - 0.5 : 0;
  const depletionLineX =
    depletionYear !== null ? depletionYear - 0.5 : null;

  const milestoneLabels = useMemo(() => {
    const items: Array<{
      x: number;
      year: number;
      caption: string;
      color: string;
    }> = [];

    if (showRetirementLine && retirementYear != null) {
      items.push({
        x: retirementLineX,
        year: retirementYear,
        caption: "Target year",
        color: PROJECTION_RETIREMENT_LINE_COLOR,
      });
    }

    if (showDepletionLine && depletionYear !== null && depletionLineX !== null) {
      items.push({
        x: depletionLineX,
        year: depletionYear,
        caption: "Depletion year",
        color: PROJECTION_DEPLETION_LINE_COLOR,
      });
    }

    return items;
  }, [
    showRetirementLine,
    showDepletionLine,
    retirementLineX,
    retirementYear,
    depletionLineX,
    depletionYear,
  ]);

  const xAxisTicks = useMemo(
    () =>
      buildProjectionXAxisTicks(yearValues, narrow, {
        widthPx: narrow ? viewportWidth : undefined,
        milestoneYears: milestoneLabels.map((milestone) => milestone.year),
      }),
    [yearValues, narrow, viewportWidth, milestoneLabels],
  );

  const isBarView =
    view === "appreciation-vs-expenses" ||
    view === "net-change" ||
    view === "income-vs-spend";

  const chartRevision = projectionChartRevision(projections, assets);
  const lastClose = projections[projections.length - 1]?.closingBalance ?? 0;
  const viewSelectItems = useMemo(
    () => projectionChartViewSelectItems(showMonteCarloBand),
    [showMonteCarloBand],
  );
  const monteCarloDashedKeys =
    view === "total-closing" && showMonteCarloBand
      ? MONTE_CARLO_DASHED_KEYS
      : undefined;
  const legendItems = useMemo(() => {
    if (view === "total-closing" && showMonteCarloBand) {
      return PROJECTION_MONTE_CARLO_SERIES_ORDER.map((key) => ({
        key,
        label: String(chartConfig[key]?.label ?? key),
        color: String(
          (chartConfig[key] && "color" in chartConfig[key]
            ? chartConfig[key].color
            : PROJECTION_PRIMARY_LINE) ?? PROJECTION_PRIMARY_LINE,
        ),
        dashed: key === "closingBalance",
      }));
    }
    return Object.entries(chartConfig).map(([key, entry]) => ({
      key,
      label: String(entry.label ?? key),
      color: String(
        ("color" in entry ? entry.color : PROJECTION_PRIMARY_LINE) ??
          PROJECTION_PRIMARY_LINE,
      ),
      dashed: false,
    }));
  }, [view, showMonteCarloBand, chartConfig]);

  return (
    <AnalyticsChartCard
      title="Portfolio Projections"
      description={
        showMonteCarloBand
          ? "Portfolio if markets are bad, typical, or good — plus the other year-by-year views."
          : "Interactive view of projected portfolio growth and spending"
      }
      contentClassName="space-y-4"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          {projections.length} years projected · {assets.length}{" "}
          {assets.length === 1 ? "asset" : "assets"}
          {depletionYear !== null && (
            <span className="ml-2 text-xs text-[var(--chart-negative)]">
              Depletes {depletionYear}
            </span>
          )}
          {showTargetLine ? (
            <span className="mt-1 block text-xs sm:mt-0 sm:ml-2 sm:inline">
              Dashed line is the target at your target age, in future dollars.
            </span>
          ) : null}
        </p>
        <Select
          value={view}
          items={viewSelectItems}
          onValueChange={(value) => setView(value as ProjectionChartView)}
        >
          <SelectTrigger className="w-full sm:w-[260px]">
            <SelectValue placeholder="Chart view">
              {(value) =>
                projectionChartViewLabel(
                  (value as ProjectionChartView) ?? "total-closing",
                  showMonteCarloBand,
                )
              }
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {PROJECTION_CHART_VIEWS.map((option) => (
              <SelectItem key={option.id} value={option.id}>
                {projectionChartViewLabel(option.id, showMonteCarloBand)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {chartData.length === 0 ? (
        <AnalyticsChartEmpty message={emptyMessage} />
      ) : (
        <ChartContainer
          config={chartConfig}
          aria-label={`Portfolio projection across ${projections.length} years`}
          data-projection-close={lastClose}
          data-projection-revision={chartRevision}
          className={cn(
            "projection-chart aspect-auto h-[260px] min-h-[260px] w-full min-w-0 sm:h-[400px]",
            "[&_.recharts-cartesian-grid_horizontal_line]:opacity-50",
            "[&_.recharts-reference-line-line]:opacity-95",
          )}
        >
          <ComposedChart
            key={`${view}-${chartRevision}-${narrow ? "narrow" : "wide"}-${viewportWidth}`}
            data={chartData}
            margin={{ top: 12, right: 16, left: 4, bottom: narrow ? 44 : 40 }}
            barCategoryGap={isBarView ? "18%" : undefined}
          >
            <defs>
              <linearGradient
                id={`${gradientIdPrefix}-line-fill`}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop
                  offset="0%"
                  stopColor={PROJECTION_PRIMARY_LINE}
                  stopOpacity={0.42}
                />
                <stop
                  offset="55%"
                  stopColor={PROJECTION_PRIMARY_LINE}
                  stopOpacity={0.12}
                />
                <stop
                  offset="100%"
                  stopColor={PROJECTION_PRIMARY_LINE}
                  stopOpacity={0.01}
                />
              </linearGradient>

              {view === "composition" &&
                compositionAssets.map((asset) => {
                  const color = getProjectionAssetColor(asset.id, compositionAssets);
                  return (
                    <linearGradient
                      key={asset.id}
                      id={`${gradientIdPrefix}-area-${asset.id}`}
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop offset="0%" stopColor={color} stopOpacity={0.92} />
                      <stop offset="50%" stopColor={color} stopOpacity={0.5} />
                      <stop offset="100%" stopColor={color} stopOpacity={0.18} />
                    </linearGradient>
                  );
                })}
            </defs>

            <CartesianGrid
              vertical={false}
              stroke={CHART_GRID_COLOR}
              strokeOpacity={0.45}
              strokeDasharray="3 8"
            />

            <XAxis
              dataKey="year"
              type="number"
              domain={["dataMin", "dataMax"]}
              ticks={xAxisTicks}
              tick={false}
              axisLine={false}
              tickLine={false}
              allowDecimals={false}
            />

            <YAxis
              tick={AXIS_TICK}
              axisLine={false}
              tickLine={false}
              width={54}
              domain={yDomain}
              ticks={projectionYTicks(yDomain)}
              allowDataOverflow
              tickFormatter={(value) =>
                formatProjectionCompactMoney(Number(value), currency, rates)
              }
            />

            <ChartTooltip
              cursor={{
                stroke: PROJECTION_RETIREMENT_LINE_COLOR,
                strokeWidth: 1,
                strokeDasharray: "4 4",
                strokeOpacity: 0.35,
              }}
              content={
                <ProjectionChartTooltip
                  currency={currency}
                  rates={rates}
                  chartConfig={chartConfig}
                  dashedKeys={monteCarloDashedKeys}
                  sortMonteCarlo={Boolean(monteCarloDashedKeys)}
                />
              }
            />

            {showRetirementLine && (
              <ReferenceLine
                x={retirementLineX}
                stroke={PROJECTION_RETIREMENT_LINE_COLOR}
                strokeWidth={0.75}
                strokeDasharray="4 4"
                strokeOpacity={0.9}
                ifOverflow="extendDomain"
              />
            )}

            {showDepletionLine && depletionLineX !== null && (
              <ReferenceLine
                x={depletionLineX}
                stroke={PROJECTION_DEPLETION_LINE_COLOR}
                strokeWidth={0.75}
                strokeDasharray="4 4"
                strokeOpacity={0.9}
                ifOverflow="extendDomain"
              />
            )}

            {showTargetLine && (
              <ReferenceLine
                y={targetNominal}
                stroke={PROJECTION_RETIREMENT_LINE_COLOR}
                strokeWidth={1.25}
                strokeDasharray="2 6"
                strokeOpacity={0.95}
                ifOverflow="extendDomain"
              />
            )}

            <ProjectionXAxisLabels
              xAxisTicks={xAxisTicks}
              milestones={milestoneLabels}
              narrow={narrow}
            />

            {view === "total-closing" && (
              <>
                {showMonteCarloBand && (
                  <>
                    <Area
                      type="monotone"
                      dataKey="bad"
                      stackId="mc"
                      stroke="none"
                      fill="transparent"
                      isAnimationActive={false}
                      legendType="none"
                    />
                    <Area
                      type="monotone"
                      dataKey="spread"
                      stackId="mc"
                      stroke="none"
                      fill={PROJECTION_BAND_FILL}
                      fillOpacity={0.2}
                      isAnimationActive={false}
                      legendType="none"
                    />
                    <Line
                      type="monotone"
                      dataKey="bad"
                      stroke={PROJECTION_BAD_LINE}
                      strokeWidth={1.85}
                      dot={false}
                      isAnimationActive={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="typical"
                      stroke={PROJECTION_TYPICAL_LINE}
                      strokeWidth={2.5}
                      dot={false}
                      activeDot={{
                        r: 5,
                        strokeWidth: 2,
                        stroke: PROJECTION_TYPICAL_LINE,
                        fill: "var(--background)",
                      }}
                      isAnimationActive={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="good"
                      stroke={PROJECTION_GOOD_LINE}
                      strokeWidth={1.85}
                      dot={false}
                      isAnimationActive={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="closingBalance"
                      stroke={PROJECTION_BASELINE_LINE}
                      strokeWidth={2.25}
                      strokeDasharray="6 4"
                      dot={false}
                      activeDot={{
                        r: 5,
                        strokeWidth: 2,
                        stroke: PROJECTION_BASELINE_LINE,
                        fill: "var(--background)",
                      }}
                      isAnimationActive={false}
                    />
                  </>
                )}
                {!showMonteCarloBand && (
                  <>
                    <Area
                      type="monotone"
                      dataKey="closingBalance"
                      fill={`url(#${gradientIdPrefix}-line-fill)`}
                      stroke="none"
                      isAnimationActive={false}
                      legendType="none"
                    />
                    <Line
                      type="monotone"
                      dataKey="closingBalance"
                      stroke={PROJECTION_PRIMARY_LINE}
                      strokeWidth={2.75}
                      dot={false}
                      activeDot={{
                        r: 5,
                        strokeWidth: 2,
                        stroke: PROJECTION_PRIMARY_LINE,
                        fill: "var(--background)",
                      }}
                      isAnimationActive={false}
                    />
                  </>
                )}
              </>
            )}

            {view === "opening-vs-closing" && (
              <>
                <Line
                  type="monotone"
                  dataKey="openingBalance"
                  stroke={PROJECTION_SECONDARY_LINE}
                  strokeWidth={2.25}
                  strokeOpacity={0.9}
                  dot={false}
                  activeDot={{
                    r: 4,
                    strokeWidth: 2,
                    stroke: PROJECTION_SECONDARY_LINE,
                    fill: "var(--background)",
                  }}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="closingBalance"
                  stroke={PROJECTION_PRIMARY_LINE}
                  strokeWidth={2.75}
                  dot={false}
                  activeDot={{
                    r: 5,
                    strokeWidth: 2,
                    stroke: PROJECTION_PRIMARY_LINE,
                    fill: "var(--background)",
                  }}
                  isAnimationActive={false}
                />
              </>
            )}

            {view === "composition" &&
              compositionAssets.map((asset) => {
                const key = `asset_${asset.id}`;
                const color = getProjectionAssetColor(asset.id, compositionAssets);
                return (
                  <Area
                    key={key}
                    type="monotone"
                    dataKey={key}
                    stackId="composition"
                    fill={`url(#${gradientIdPrefix}-area-${asset.id})`}
                    stroke={color}
                    strokeWidth={0.75}
                    strokeOpacity={0.55}
                    isAnimationActive={false}
                  />
                );
              })}

            {view === "income-vs-spend" && (
              <>
                <Bar
                  dataKey="income"
                  fill={PROJECTION_POSITIVE}
                  fillOpacity={0.92}
                  radius={[5, 5, 0, 0]}
                  maxBarSize={12}
                  isAnimationActive={false}
                />
                <Bar
                  dataKey="lifestyleSpending"
                  fill={PROJECTION_NEGATIVE}
                  fillOpacity={0.88}
                  radius={[0, 0, 5, 5]}
                  maxBarSize={12}
                  isAnimationActive={false}
                />
                <Bar
                  dataKey="portfolioWithdrawal"
                  fill={PROJECTION_WITHDRAWAL_BAR}
                  fillOpacity={0.88}
                  radius={[0, 0, 5, 5]}
                  maxBarSize={12}
                  isAnimationActive={false}
                />
              </>
            )}

            {view === "appreciation-vs-expenses" && (
              <>
                <Bar
                  dataKey="assetAppreciation"
                  fill={PROJECTION_POSITIVE}
                  fillOpacity={0.92}
                  radius={[5, 5, 0, 0]}
                  maxBarSize={14}
                  isAnimationActive={false}
                />
                <Bar
                  dataKey="lifestyleSpending"
                  fill={PROJECTION_NEGATIVE}
                  fillOpacity={0.88}
                  radius={[0, 0, 5, 5]}
                  maxBarSize={14}
                  isAnimationActive={false}
                />
              </>
            )}

            {view === "net-change" && (
              <Bar
                dataKey="netChange"
                radius={[5, 5, 0, 0]}
                maxBarSize={18}
                isAnimationActive={false}
              >
                {chartData.map((entry) => (
                  <Cell
                    key={entry.year}
                    fill={
                      entry.netChange >= 0
                        ? PROJECTION_POSITIVE
                        : PROJECTION_NEGATIVE
                    }
                    fillOpacity={0.92}
                  />
                ))}
              </Bar>
            )}

            {view === "post-growth-vs-close" && (
              <>
                <Line
                  type="monotone"
                  dataKey="balanceAfterAppreciation"
                  stroke={PROJECTION_SECONDARY_LINE}
                  strokeWidth={2.25}
                  strokeDasharray="7 5"
                  strokeOpacity={0.92}
                  dot={false}
                  activeDot={{
                    r: 4,
                    strokeWidth: 2,
                    stroke: PROJECTION_SECONDARY_LINE,
                    fill: "var(--background)",
                  }}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="closingBalance"
                  stroke={PROJECTION_PRIMARY_LINE}
                  strokeWidth={2.75}
                  dot={false}
                  activeDot={{
                    r: 5,
                    strokeWidth: 2,
                    stroke: PROJECTION_PRIMARY_LINE,
                    fill: "var(--background)",
                  }}
                  isAnimationActive={false}
                />
              </>
            )}

          </ComposedChart>
        </ChartContainer>
      )}
      {chartData.length > 0 ? <ProjectionChartLegend items={legendItems} /> : null}
    </AnalyticsChartCard>
  );
}
