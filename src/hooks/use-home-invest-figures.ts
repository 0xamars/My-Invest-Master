"use client";

import { useMemo } from "react";
import { useDisplayCurrency } from "@/hooks/use-display-currency";
import { useFxRate } from "@/hooks/use-fx-rate";
import { usePortfolioPrices } from "@/hooks/use-portfolio-prices";
import {
  homeInvestFigures,
  type HomeInvestFigures,
} from "@/lib/journey/signed-in-home";
import { enrichHoldings } from "@/lib/portfolio/calculations";
import { convertFromUsd } from "@/lib/portfolio/prices/fx";
import { isHoldingVisible } from "@/lib/portfolio/transactions";
import type { UserPortfolio } from "@/types/portfolio";

/**
 * The same cached quotes the Home Invest card uses.
 * Worth is converted into the display currency, then formatted in the
 * browser locale so it matches Budget on the same screen. Missing prices stay missing.
 */
export function useHomeInvestFigures(portfolio: UserPortfolio | null): {
  invest: HomeInvestFigures;
  formatWorth: (value: number) => string;
} {
  const { currency } = useDisplayCurrency();
  const { rates } = useFxRate();
  const visibleHoldings = useMemo(
    () => (portfolio?.holdings ?? []).filter(isHoldingVisible),
    [portfolio],
  );
  const { prices, changes, isLoading: quotesLoading, loadingSymbols } =
    usePortfolioPrices(visibleHoldings);
  const enriched = useMemo(
    () => enrichHoldings(visibleHoldings, prices, loadingSymbols, rates),
    [visibleHoldings, prices, loadingSymbols, rates],
  );
  const invest = useMemo(
    () => homeInvestFigures(enriched, changes, quotesLoading),
    [enriched, changes, quotesLoading],
  );
  const formatWorth = useMemo(
    () => (usdValue: number) => {
      const value = convertFromUsd(usdValue, currency, rates);
      return new Intl.NumberFormat(undefined, {
        style: "currency",
        currency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(value);
    },
    [currency, rates],
  );
  return { invest, formatWorth };
}
