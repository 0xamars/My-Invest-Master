"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { uiErrorMessage } from "@/lib/market-data/display-gate";
import type { WatchlistCompareRow } from "@/lib/watchlist/present";

type CompareItem = {
  symbol: string;
  name: string;
  type: "stock" | "crypto";
};

type CompareResponse = {
  rows?: WatchlistCompareRow[];
  pending?: string[];
  error?: string;
};

async function postCompare(
  items: CompareItem[],
  fill: boolean,
): Promise<CompareResponse> {
  const response = await fetch("/api/watchlist/compare", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ items, fill }),
  });
  const body = (await response.json()) as CompareResponse;
  if (!response.ok) {
    throw new Error(body.error || "Could not load comparison figures.");
  }
  return body;
}

function mergeRows(
  current: WatchlistCompareRow[],
  incoming: WatchlistCompareRow[],
): WatchlistCompareRow[] {
  if (current.length === 0) return incoming;
  const bySymbol = new Map(incoming.map((row) => [row.symbol, row]));
  return current.map((row) => bySymbol.get(row.symbol) ?? row);
}

/**
 * Paint from the warehouse, then fill stale symbols two at a time.
 */
export function useWatchlistCompare(items: CompareItem[], enabled: boolean) {
  const [rows, setRows] = useState<WatchlistCompareRow[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const runRef = useRef(0);
  const itemsKey = items
    .map((item) => `${item.symbol}:${item.type}`)
    .join("|");

  const load = useCallback(async () => {
    const run = ++runRef.current;
    const requested = itemsRef.current;
    const current = () => runRef.current === run;
    if (requested.length === 0) {
      setRows([]);
      setError(null);
      setIsLoading(false);
      return;
    }
    setIsRefreshing(true);
    setError(null);
    try {
      const first = await postCompare(requested, false);
      if (!current()) return;
      setRows(first.rows ?? []);
      setIsLoading(false);
      let pending = first.pending ?? [];
      while (pending.length > 0) {
        const chunk = new Set(pending.slice(0, 2));
        const nextItems = requested.filter((item) =>
          chunk.has(item.symbol.trim().toUpperCase()),
        );
        const next = await postCompare(nextItems, true);
        if (!current()) return;
        setRows((existing) => mergeRows(existing, next.rows ?? []));
        pending = pending.filter((symbol) => !chunk.has(symbol));
      }
    } catch (err) {
      if (!current()) return;
      setError(uiErrorMessage(err, "Could not load comparison figures."));
      setIsLoading(false);
    } finally {
      if (current()) setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    setIsLoading(true);
    setRows([]);
    void load();
  }, [enabled, itemsKey, load]);

  return { rows, isLoading, isRefreshing, error, refresh: load };
}
