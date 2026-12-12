"use client";

import { useCallback, useEffect, useState } from "react";
import type { FxRates } from "@/types/currency";
import { DEFAULT_FX_RATES } from "@/types/currency";

const FX_TTL_MS = 60 * 60 * 1000;

let cached: { at: number; rates: FxRates } | null = null;
let inflight: Promise<FxRates> | null = null;

async function loadSharedFx(force = false): Promise<FxRates> {
  if (!force && cached && Date.now() - cached.at < FX_TTL_MS) return cached.rates;
  if (inflight) return inflight;
  inflight = fetch("/api/fx")
    .then(async (response) => {
      if (!response.ok) throw new Error(String(response.status));
      return (await response.json()) as FxRates;
    })
    .then((rates) => {
      cached = { at: Date.now(), rates };
      return rates;
    })
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

export function useFxRate() {
  const [rates, setRates] = useState<FxRates>(cached?.rates ?? DEFAULT_FX_RATES);
  const [isLoading, setIsLoading] = useState(cached == null);
  const [error, setError] = useState<string | null>(null);

  const loadRates = useCallback(async (force = false) => {
    try {
      const data = await loadSharedFx(force);
      setRates(data);
      setError(null);
    } catch {
      setError(
        "Unable to load live exchange rates. Showing values with fallback FX rates.",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRates();
    const interval = setInterval(() => void loadRates(true), FX_TTL_MS);
    return () => clearInterval(interval);
  }, [loadRates]);

  return { rates, isLoading, error, refetch: () => loadRates(true) };
}
