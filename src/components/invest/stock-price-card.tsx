"use client";

import { useEffect, useState } from "react";
import { AnalysisPriceChart } from "@/components/analysis/analysis-price-chart";
import { Skeleton } from "@/components/ui/skeleton";
import type { AnalysisChartPoint } from "@/lib/analysis/history";
import { DEFAULT_FX_RATES } from "@/types/currency";

export function StockPriceCard({ symbol }: { symbol: string }) {
  const [points, setPoints] = useState<AnalysisChartPoint[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({
      symbol,
      type: "stock",
      range: "1Y",
      chartOnly: "1",
      skipHourly: "1",
    });
    fetch(`/api/analysis/rating?${params.toString()}`)
      .then(async (response) => {
        if (!response.ok) throw new Error("chart");
        return (await response.json()) as { chart?: { points?: AnalysisChartPoint[] } };
      })
      .then((body) => {
        if (!cancelled) setPoints(body.chart?.points ?? []);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [symbol]);

  return (
    <section className="budget-panel px-5 py-5" aria-label={`${symbol} price`}>
      <h2 className="type-h4">Price</h2>
      <p className="type-caption mt-1 text-muted-foreground">
        Cached figures. Educational, not advice.
      </p>
      {points == null && !failed ? (
        <Skeleton className="mt-4 h-60 w-full" />
      ) : (
        <div className="mt-3">
          <AnalysisPriceChart
            points={failed ? [] : (points ?? [])}
            assetType="stock"
            currency="USD"
            rates={DEFAULT_FX_RATES}
          />
        </div>
      )}
    </section>
  );
}
