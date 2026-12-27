"use client";

import { useId } from "react";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import type { AnalysisChartPoint } from "@/lib/analysis/history";
import {
  formatPriceChartAxisTick,
  formatPriceChartTooltipTime,
  periodDelta,
  pickPriceChartTicks,
  type PriceChartRange,
} from "@/lib/analysis/price-chart";
import { formatPrice } from "@/lib/portfolio/format";
import type { AnalysisAssetType } from "@/lib/analysis/types";
import type { DisplayCurrency, FxRates } from "@/types/currency";

export function AnalysisPriceChart({
  points,
  assetType,
  currency,
  rates,
  range = "1Y",
  emptyMessage = "Price history unavailable for this range.",
}: {
  points: AnalysisChartPoint[];
  assetType: AnalysisAssetType;
  currency: DisplayCurrency;
  rates: FxRates;
  range?: PriceChartRange | "1Y";
  emptyMessage?: string;
}) {
  const fillId = useId().replace(/:/g, "");
  const delta = periodDelta(points);
  const positive = (delta?.change ?? 0) >= 0;
  const stroke = positive ? "var(--chart-positive)" : "var(--chart-negative)";

  const chartConfig = {
    close: {
      label: "Price",
      color: stroke,
    },
  } satisfies ChartConfig;

  if (points.length < 2) {
    return (
      <div className="flex h-[240px] items-center justify-center rounded-xl border border-dashed border-border/70 bg-muted/15 px-4 text-center text-sm text-muted-foreground">
        {emptyMessage}
      </div>
    );
  }

  const chartRange = range as PriceChartRange;
  const data = points.map((p) => ({
    time: p.time,
    close: p.close,
    tooltipTime: formatPriceChartTooltipTime(p.time, chartRange),
  }));
  const ticks = pickPriceChartTicks(points, chartRange === "1D" ? 4 : 5);

  return (
    <ChartContainer
      config={chartConfig}
      className="aspect-[16/7] h-[240px] w-full min-w-0 overflow-visible sm:h-[260px]"
      initialDimension={{ width: 640, height: 260 }}
    >
      <AreaChart data={data} margin={{ left: 8, right: 36, top: 8, bottom: 4 }}>
        <defs>
          <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={stroke} stopOpacity={0.32} />
            <stop offset="100%" stopColor={stroke} stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
        <XAxis
          dataKey="time"
          type="number"
          domain={["dataMin", "dataMax"]}
          ticks={ticks}
          tickLine={false}
          axisLine={false}
          minTickGap={24}
          interval={0}
          tick={{ fill: "var(--chart-axis)", fontSize: 10 }}
          tickFormatter={(value: number) =>
            formatPriceChartAxisTick(value, chartRange)
          }
        />
        <YAxis
          domain={["auto", "auto"]}
          width={52}
          tickLine={false}
          axisLine={false}
          tick={{ fill: "var(--chart-axis)", fontSize: 10 }}
          tickFormatter={(value: number) =>
            formatPrice(value, assetType, currency, rates)
          }
        />
        <ChartTooltip
          cursor={{ stroke: "var(--chart-axis)", strokeWidth: 1 }}
          content={
            <ChartTooltipContent
              labelFormatter={(_, payload) => {
                const row = payload?.[0]?.payload as
                  | { tooltipTime?: string }
                  | undefined;
                return row?.tooltipTime ?? "";
              }}
              formatter={(value) =>
                typeof value === "number"
                  ? formatPrice(value, assetType, currency, rates)
                  : String(value)
              }
            />
          }
        />
        <Area
          type="monotone"
          dataKey="close"
          stroke={stroke}
          fill={`url(#${fillId})`}
          strokeWidth={2}
          dot={false}
          activeDot={{ r: 4, strokeWidth: 0, fill: stroke }}
          isAnimationActive={false}
        />
      </AreaChart>
    </ChartContainer>
  );
}
