"use client";

import { useEffect, useMemo, useState } from "react";
import type { BelowHighSnapshot } from "@/components/portfolio/portfolio-overview-table";

/**
 * Highest closes for the portfolio table. Empty when the overview flag is off
 * or the request fails. Missing symbols stay absent so the cell can show a dash.
 */
export function useBelowHigh(
  symbols: readonly string[],
  enabled: boolean,
): Record<string, BelowHighSnapshot> {
  const [highs, setHighs] = useState<Record<string, BelowHighSnapshot>>({});
  const symbolsKey = useMemo(
    () => [...new Set(symbols.map((symbol) => symbol.trim().toUpperCase()))].sort().join("|"),
    [symbols],
  );

  useEffect(() => {
    if (!enabled || symbolsKey.length === 0) {
      setHighs({});
      return;
    }
    let cancelled = false;
    const requested = symbolsKey.split("|");
    fetch("/api/portfolio/below-high", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ symbols: requested }),
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("below-high");
        return (await response.json()) as {
          highs?: Record<string, BelowHighSnapshot>;
        };
      })
      .then((body) => {
        if (!cancelled) setHighs(body.highs ?? {});
      })
      .catch(() => {
        if (!cancelled) setHighs({});
      });
    return () => {
      cancelled = true;
    };
  }, [enabled, symbolsKey]);

  return highs;
}
