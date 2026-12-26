"use client";

import { useEffect, useId, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ReferenceLine,
  XAxis,
  YAxis,
} from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  type ChartConfig,
} from "@/components/ui/chart";
import {
  CHART_AXIS_COLOR,
  CHART_GRID_COLOR,
  CHART_NEGATIVE_COLOR,
} from "@/lib/portfolio/chart-theme";
import { TICKER_UNKNOWN } from "@/lib/ticker/format";
import {
  chartDomain,
  chartHeaderStats,
  fillAnnualGaps,
  emptyChartPoint,
  emptyTrendPoint,
  formatAxisValue,
  formatCagr,
  formatCagrSpanLabel,
  formatFiscalYear,
  formatMetricValue,
  formatPoints,
  formatYoy,
  hasNegative,
  sequentialHeaderStats,
  yoyChangeSafe,
  marginPointChange,
  type ChartHeaderStats,
  type PastMetricKind,
} from "@/lib/ticker/past-metrics";
import type { TickerChartPoint, TickerTrendPoint } from "@/lib/ticker/score-types";

const ACCENT = "var(--brand-green)";

type SeriesDef = {
  key: string;
  label: string;
  kind: PastMetricKind;
  plot: "bar" | "line";
};

const STATEMENT_PANELS: SeriesDef[] = [
  { key: "revenue", label: "Revenue", kind: "money", plot: "bar" },
  { key: "netIncome", label: "Net income", kind: "money", plot: "bar" },
  { key: "epsDiluted", label: "Diluted EPS", kind: "eps", plot: "bar" },
];

const TREND_PANELS: SeriesDef[] = [
  { key: "freeCashFlow", label: "Free cash flow", kind: "money", plot: "bar" },
  { key: "grossMargin", label: "Gross margin", kind: "margin", plot: "line" },
  { key: "operatingMargin", label: "Operating margin", kind: "margin", plot: "line" },
  { key: "netMargin", label: "Net margin", kind: "margin", plot: "line" },
  { key: "fcfMargin", label: "FCF margin", kind: "margin", plot: "line" },
];

type PlotRow = {
  period: string;
  label: string;
  value: number | null;
  unknown: boolean;
  placeholder: number | null;
  yoyText: string;
  exactText: string;
};

function useNarrowChart() {
  const [narrow, setNarrow] = useState(false);
  const [coarse, setCoarse] = useState(false);
  useEffect(() => {
    const width = window.matchMedia("(max-width: 640px)");
    const pointer = window.matchMedia("(pointer: coarse)");
    const update = () => {
      setNarrow(width.matches);
      setCoarse(pointer.matches);
    };
    update();
    width.addEventListener("change", update);
    pointer.addEventListener("change", update);
    return () => {
      width.removeEventListener("change", update);
      pointer.removeEventListener("change", update);
    };
  }, []);
  return { narrow, coarse };
}

function readValue(
  point: ChartRecord,
  key: string,
  kind: PastMetricKind,
): number | null {
  const raw = point[key];
  if (typeof raw !== "number" || !Number.isFinite(raw)) return null;
  if (kind === "margin") return Math.abs(raw) > 1.5 ? raw / 100 : raw;
  return raw;
}

function headerCopy(stats: ChartHeaderStats, series: SeriesDef, sequential: boolean) {
  const latest = formatMetricValue(stats.latest, series.kind);
  if (series.kind === "margin") {
    return {
      latest,
      lines: [
        `YoY ${stats.yoyPoints == null ? "n/a" : formatPoints(stats.yoyPoints)}`,
        sequential
          ? null
          : `vs 5y ago ${stats.vsFiveYearsPoints == null ? "n/a" : formatPoints(stats.vsFiveYearsPoints)}`,
      ].filter((line): line is string => Boolean(line)),
    };
  }
  return {
    latest,
    lines: [
      `YoY ${formatYoy(stats.yoy, series.kind)}`,
      sequential
        ? null
        : `${formatCagrSpanLabel("CAGR", stats.cagr5y.years, 5)} ${formatCagr(stats.cagr5y.value)}`,
      sequential
        ? null
        : `${formatCagrSpanLabel("CAGR", stats.cagr10y.years, 10)} ${formatCagr(stats.cagr10y.value)}`,
    ].filter((line): line is string => Boolean(line)),
  };
}

function PastTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload?: PlotRow }>;
}) {
  const row = payload?.[0]?.payload;
  if (!active || !row) return null;
  return (
    <div className="grid min-w-36 gap-1 rounded-lg border border-border/60 bg-popover px-2.5 py-1.5 text-xs text-popover-foreground shadow-xl">
      <p className="font-medium">{row.label}</p>
      <p className="tabular-nums">{row.unknown ? TICKER_UNKNOWN : row.exactText}</p>
      <p className="text-muted-foreground">YoY {row.unknown ? TICKER_UNKNOWN : row.yoyText}</p>
    </div>
  );
}

function ChartHeader({
  series,
  stats,
  sequential,
}: {
  series: SeriesDef;
  stats: ChartHeaderStats;
  sequential: boolean;
}) {
  const copy = headerCopy(stats, series, sequential);
  return (
    <div data-past-chart-header={series.key} className="min-w-0">
      <p className="budget-metric-label">{series.label}</p>
      <p className="mt-1 text-lg font-semibold tabular-nums tracking-tight">{copy.latest}</p>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
        {copy.lines.join(" · ")}
      </p>
    </div>
  );
}

type ChartRecord = {
  period: string;
} & Record<string, string | number | null | undefined>;

function Panel({
  points,
  series,
  sequential,
}: {
  points: ChartRecord[];
  series: SeriesDef;
  sequential: boolean;
}) {
  const { narrow, coarse } = useNarrowChart();
  const hatchId = useId().replace(/:/g, "");
  const stats = sequential
    ? sequentialHeaderStats(points, series.key, series.kind)
    : chartHeaderStats(points, series.key, series.kind);

  const rows = useMemo(() => {
    return points.map((point, index) => {
      const value = readValue(point, series.key, series.kind);
      const prior = index > 0 ? readValue(points[index - 1]!, series.key, series.kind) : null;
      const yoyText =
        series.kind === "margin"
          ? formatPoints(marginPointChange(value, prior))
          : formatYoy(yoyChangeSafe(value, prior), series.kind);
      const label = sequential ? String(point.period) : formatFiscalYear(String(point.period));
      return {
        period: String(point.period),
        label,
        value,
        unknown: value == null,
        placeholder: null as number | null,
        yoyText: index === 0 ? "n/a" : yoyText,
        exactText: formatMetricValue(value, series.kind),
      } satisfies PlotRow;
    });
  }, [points, sequential, series.key, series.kind]);

  const values = rows.map((row) => row.value);
  const domain = chartDomain(values, { includeZero: true });
  const placeholderHeight = Math.max(Math.abs(domain[1] - domain[0]) * 0.16, 0.01);
  const plotRows = rows.map((row) => ({
    ...row,
    placeholder: row.unknown ? placeholderHeight : null,
  }));
  const showZero = hasNegative(values) || series.plot === "bar";
  const config = {
    [series.key]: { label: series.label, color: ACCENT },
  } satisfies ChartConfig;
  if (!rows.some((row) => row.value != null)) {
    return (
      <div
        data-past-chart={series.key}
        className="rounded-xl border border-border/60 bg-card/40 px-3 py-3"
      >
        <ChartHeader series={series} stats={stats} sequential={sequential} />
        <p className="chart-unknown">{TICKER_UNKNOWN}</p>
      </div>
    );
  }

  const axis = (
    <>
      <CartesianGrid vertical={false} stroke={CHART_GRID_COLOR} />
      <XAxis
        dataKey="label"
        tick={{ fontSize: 10, fill: CHART_AXIS_COLOR }}
        axisLine={false}
        tickLine={false}
        interval={narrow ? 2 : 1}
        minTickGap={narrow ? 16 : 10}
        tickMargin={6}
      />
      <YAxis
        width={narrow ? 46 : 56}
        domain={domain}
        tick={{ fontSize: 10, fill: CHART_AXIS_COLOR }}
        axisLine={false}
        tickLine={false}
        tickFormatter={(value: number) => formatAxisValue(value, series.kind)}
      />
      {showZero ? (
        <ReferenceLine y={0} stroke={CHART_AXIS_COLOR} strokeWidth={1.25} />
      ) : null}
      <ChartTooltip
        trigger={coarse ? "click" : "hover"}
        content={<PastTooltip />}
        cursor={{ fill: "color-mix(in srgb, var(--brand-green) 12%, transparent)" }}
      />
    </>
  );

  return (
    <div
      data-past-chart={series.key}
      className="rounded-xl border border-border/60 bg-card/40 px-3 py-3"
    >
      <ChartHeader series={series} stats={stats} sequential={sequential} />
      <ChartContainer config={config} className="mt-2 aspect-auto h-[240px] w-full">
        {series.plot === "line" ? (
          <LineChart data={plotRows} margin={{ top: 8, right: 18, left: 0, bottom: 4 }}>
            <defs>
              <pattern
                id={hatchId}
                width="6"
                height="6"
                patternUnits="userSpaceOnUse"
                patternTransform="rotate(45)"
              >
                <line x1="0" y1="0" x2="0" y2="6" stroke="var(--chart-axis)" strokeWidth="1.5" />
              </pattern>
            </defs>
            {axis}
            <Line
              type="monotone"
              dataKey="value"
              stroke={ACCENT}
              strokeWidth={2}
              dot={{ r: 3.5, fill: ACCENT, stroke: ACCENT }}
              activeDot={{ r: 5 }}
              connectNulls={false}
            />
            <Line
              type="monotone"
              dataKey="placeholder"
              stroke="var(--chart-axis)"
              strokeDasharray="3 4"
              strokeWidth={0}
              dot={{ r: 5, fill: `url(#${hatchId})`, stroke: "var(--chart-axis)", strokeWidth: 1.25 }}
              legendType="none"
              connectNulls={false}
            />
          </LineChart>
        ) : (
          <BarChart
            data={plotRows}
            margin={{ top: 8, right: 18, left: 0, bottom: 4 }}
            barCategoryGap="18%"
          >
            <defs>
              <pattern
                id={hatchId}
                width="6"
                height="6"
                patternUnits="userSpaceOnUse"
                patternTransform="rotate(45)"
              >
                <line x1="0" y1="0" x2="0" y2="6" stroke="var(--chart-axis)" strokeWidth="1.5" />
              </pattern>
            </defs>
            {axis}
            <Bar dataKey="value" stackId="past" maxBarSize={28} radius={[3, 3, 0, 0]}>
              {plotRows.map((row) => (
                <Cell
                  key={`${series.key}-${row.period}`}
                  fill={
                    row.value != null && row.value < 0 ? CHART_NEGATIVE_COLOR : ACCENT
                  }
                />
              ))}
            </Bar>
            <Bar
              dataKey="placeholder"
              stackId="past"
              maxBarSize={28}
              fill={`url(#${hatchId})`}
              stroke="var(--chart-axis)"
              strokeDasharray="3 3"
              radius={[3, 3, 0, 0]}
            />
          </BarChart>
        )}
      </ChartContainer>
    </div>
  );
}

function ChartBlock({
  title,
  points,
  series,
  sequential = false,
}: {
  title: string;
  points: ChartRecord[];
  series: SeriesDef[];
  sequential?: boolean;
}) {
  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {title}
      </p>
      <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {series.map((item) => (
          <Panel
            key={item.key}
            points={points}
            series={item}
            sequential={sequential}
          />
        ))}
      </div>
    </div>
  );
}

export function TickerStatementCharts({
  title,
  points,
  sequential = false,
}: {
  title: string;
  points: TickerChartPoint[];
  sequential?: boolean;
}) {
  const filled = sequential ? points : fillAnnualGaps(points, emptyChartPoint);
  return (
    <ChartBlock
      title={title}
      points={filled}
      series={STATEMENT_PANELS}
      sequential={sequential}
    />
  );
}

export function TickerTrendCharts({
  title,
  points,
}: {
  title: string;
  points: TickerTrendPoint[];
}) {
  const filled = fillAnnualGaps(points, emptyTrendPoint);
  return <ChartBlock title={title} points={filled} series={TREND_PANELS} />;
}
