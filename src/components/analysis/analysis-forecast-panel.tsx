"use client";

import { AnalysisForecastChart } from "@/components/analysis/analysis-forecast-chart";
import { AnalysisForecastGauge } from "@/components/analysis/analysis-forecast-gauge";
import {
  normalizeForecast,
  type AnalysisForecast,
} from "@/lib/analysis/forecast";
import {
  formatForecastDelta,
  formatForecastPct,
  formatForecastPrice,
  normalizeForecastHistory,
  priceTargetSummarySentence,
  targetDelta,
  type ForecastHistoryPoint,
} from "@/lib/analysis/forecast-chart";
import {
  formatEps,
  formatFiscalDate,
  formatGrowthRate,
  formatRevenueUsd,
} from "@/lib/analysis/street-outlook";
import { cn } from "@/lib/utils";

export function AnalysisForecastPanel({
  forecast,
  price,
  history,
  currency,
}: {
  forecast: AnalysisForecast | null | undefined;
  price: number | null | undefined;
  history?: ForecastHistoryPoint[] | null;
  currency?: string | null;
}) {
  const data = normalizeForecast(forecast);
  const current =
    price != null && Number.isFinite(price) && price > 0 ? price : null;
  const ratings = data.ratings;
  const target = data.priceTarget;
  const estimates = data.estimates;
  const points = normalizeForecastHistory(history ?? []);
  const unit = currency?.trim() || "USD";
  const vs = targetDelta(target?.average, current);
  const summary = target
    ? priceTargetSummarySentence({
        analystsCount: target.analystsCount,
        high: target.high,
        low: target.low,
        formatPrice: formatForecastPrice,
      })
    : null;

  if (!data.available) {
    return (
      <p className="text-sm leading-relaxed text-muted-foreground">
        No street consensus available for this symbol
      </p>
    );
  }

  const showSplit = target != null && ratings != null;

  return (
    <div className="min-w-0 space-y-4" data-forecast-panel="1">
      <div
        className={cn(
          "grid min-w-0 gap-5",
          showSplit ? "lg:grid-cols-[minmax(0,1.7fr)_minmax(16rem,1fr)]" : "grid-cols-1",
        )}
      >
        {target ? (
          <div className="min-w-0 space-y-3">
            <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              Price target
            </p>
            <div className="flex min-w-0 flex-wrap items-end gap-x-3 gap-y-1">
              <p className="text-3xl font-semibold tabular-nums tracking-tight">
                {formatForecastPrice(target.average)}
                <span className="ml-1.5 text-sm font-medium text-muted-foreground">
                  {unit}
                </span>
              </p>
              {vs ? (
                <p
                  className={cn(
                    "pb-0.5 text-sm font-medium tabular-nums",
                    vs.dollars > 0
                      ? "text-emerald-400"
                      : vs.dollars < 0
                        ? "text-rose-400"
                        : "text-muted-foreground",
                  )}
                >
                  {formatForecastDelta(vs.dollars)} {formatForecastPct(vs.pct)}
                </p>
              ) : null}
            </div>
            {summary ? (
              <p className="text-sm leading-relaxed text-muted-foreground">
                {summary}
              </p>
            ) : null}
            <AnalysisForecastChart
              history={points}
              current={current}
              low={target.low}
              average={target.average}
              high={target.high}
            />
          </div>
        ) : null}

        {ratings ? (
          <div className="min-w-0 space-y-3">
            <div>
              <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                Analyst rating
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Based on {ratings.total} analyst
                {ratings.total === 1 ? "" : "s"}
              </p>
            </div>
            <AnalysisForecastGauge ratings={ratings} />
          </div>
        ) : null}
      </div>

      {estimates ? (
        <p className="text-xs leading-relaxed text-muted-foreground">
          {estimates.period === "quarter" ? "Next quarter" : "Next FY"} consensus
          {estimates.date ? ` (${formatFiscalDate(estimates.date)})` : ""}
          {estimates.epsAvg != null ? ` · EPS ${formatEps(estimates.epsAvg)}` : ""}
          {estimates.revenueAvg != null
            ? ` · revenue ${formatRevenueUsd(estimates.revenueAvg)}`
            : ""}
          {estimates.impliedRevenueGrowth != null
            ? ` · rev ${formatGrowthRate(estimates.impliedRevenueGrowth)}`
            : ""}
          {estimates.impliedEpsGrowth != null
            ? ` · EPS ${formatGrowthRate(estimates.impliedEpsGrowth)}`
            : ""}
        </p>
      ) : null}
    </div>
  );
}
