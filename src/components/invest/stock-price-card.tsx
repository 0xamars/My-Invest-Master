"use client";

import { useEffect, useRef, useState } from "react";
import { AnalysisPriceChart } from "@/components/analysis/analysis-price-chart";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DEFAULT_PRICE_CHART_RANGE,
  PRICE_CHART_RANGES,
  formatPriceChartChangePercent,
  periodDelta,
  priceChartPeriodLabel,
  type PriceChartDelta,
  type PriceChartPoint,
  type PriceChartRange,
} from "@/lib/analysis/price-chart";
import { formatSignedMoney } from "@/lib/format/numbers";
import { profitLossClass } from "@/lib/portfolio/format";
import { DEFAULT_FX_RATES } from "@/types/currency";
import { cn } from "@/lib/utils";

type ChartResponse = {
  range?: PriceChartRange;
  points?: PriceChartPoint[];
  delta?: PriceChartDelta | null;
  periodLabel?: string;
  intradayAvailable?: boolean | null;
  unavailableReason?: string | null;
};

export function StockPriceCard({ symbol }: { symbol: string }) {
  const [range, setRange] = useState<PriceChartRange>(DEFAULT_PRICE_CHART_RANGE);
  const [points, setPoints] = useState<PriceChartPoint[] | null>(null);
  const [delta, setDelta] = useState<PriceChartDelta | null>(null);
  const [periodLabel, setPeriodLabel] = useState(
    priceChartPeriodLabel(DEFAULT_PRICE_CHART_RANGE),
  );
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [intradayAvailable, setIntradayAvailable] = useState<boolean | null>(
    null,
  );
  const [emptyMessage, setEmptyMessage] = useState(
    "Price history unavailable for this range.",
  );
  const cacheRef = useRef(new Map<PriceChartRange, ChartResponse>());

  useEffect(() => {
    setRange(DEFAULT_PRICE_CHART_RANGE);
    setPoints(null);
    setDelta(null);
    setFailed(false);
    setLoading(true);
    setIntradayAvailable(null);
    cacheRef.current = new Map();
  }, [symbol]);

  useEffect(() => {
    let cancelled = false;
    const warm = cacheRef.current.get(range);
    if (warm) {
      setPoints(warm.points ?? []);
      setDelta(warm.delta ?? periodDelta(warm.points ?? []));
      setPeriodLabel(warm.periodLabel ?? priceChartPeriodLabel(range));
      setEmptyMessage(
        warm.unavailableReason ?? "Price history unavailable for this range.",
      );
      if (warm.intradayAvailable != null) {
        setIntradayAvailable(warm.intradayAvailable);
      }
      setFailed(false);
      setLoading(false);
      return;
    }

    setLoading(true);
    const params = new URLSearchParams({ symbol, range });
    fetch(`/api/analysis/ticker/chart?${params.toString()}`)
      .then(async (response) => {
        if (!response.ok) throw new Error("chart");
        return (await response.json()) as ChartResponse;
      })
      .then((body) => {
        if (cancelled) return;
        cacheRef.current.set(range, body);
        const nextPoints = body.points ?? [];
        setPoints(nextPoints);
        setDelta(body.delta ?? periodDelta(nextPoints));
        setPeriodLabel(body.periodLabel ?? priceChartPeriodLabel(range));
        setEmptyMessage(
          body.unavailableReason ?? "Price history unavailable for this range.",
        );
        if (body.intradayAvailable != null) {
          setIntradayAvailable(body.intradayAvailable);
        }
        setFailed(false);
      })
      .catch(() => {
        if (!cancelled) {
          setFailed(true);
          setPoints([]);
          setDelta(null);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [symbol, range]);

  const showSkeleton = loading && points == null && !failed;

  return (
    <section
      className="budget-panel min-w-0 overflow-x-hidden px-4 py-5 sm:px-5"
      aria-label={`${symbol} price`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h2 className="type-h4">Price</h2>
          <p className="type-caption mt-1 text-muted-foreground">
            Cached figures. Educational, not advice.
          </p>
        </div>
        {delta ? (
          <p
            className={cn(
              "text-sm font-medium tabular-nums",
              profitLossClass(delta.change),
            )}
            data-price-period-delta="true"
          >
            {formatSignedMoney(delta.change)} ({formatPriceChartChangePercent(delta.changePercent)})
            <span className="ml-1.5 text-muted-foreground">{periodLabel}</span>
          </p>
        ) : null}
      </div>

      <div
        className="mt-3 flex max-w-full flex-wrap gap-1.5"
        role="tablist"
        aria-label="Price chart timeframe"
      >
        {PRICE_CHART_RANGES.map((item) => {
          const disabled = item === "1D" && intradayAvailable === false;
          return (
            <Button
              key={item}
              type="button"
              size="sm"
              variant={range === item ? "default" : "outline"}
              className="h-8 min-w-9 px-2 text-xs"
              role="tab"
              aria-selected={range === item}
              disabled={disabled}
              onClick={() => {
                if (!disabled) setRange(item);
              }}
            >
              {item}
            </Button>
          );
        })}
      </div>

      {showSkeleton ? (
        <Skeleton className="mt-4 h-60 w-full" />
      ) : (
        <div className="mt-3 min-w-0 overflow-visible">
          {loading ? (
            <p className="mb-2 text-xs text-muted-foreground">Updating chart…</p>
          ) : null}
          <AnalysisPriceChart
            points={failed ? [] : (points ?? [])}
            assetType="stock"
            currency="USD"
            rates={DEFAULT_FX_RATES}
            range={range}
            emptyMessage={
              failed
                ? "Price history unavailable for this range."
                : emptyMessage
            }
          />
        </div>
      )}
    </section>
  );
}
