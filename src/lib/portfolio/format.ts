import type { DisplayCurrency, FxRates } from "@/types/currency";
import { DEFAULT_FX_RATES } from "@/types/currency";
import type { AssetType } from "@/types/portfolio";
import {
  currencyLocale,
  formatCompactValue,
  formatMoney,
  formatSignedPercent,
} from "@/lib/format/numbers";
import {
  convertFromUsd,
  convertToUsd,
} from "@/lib/portfolio/prices/fx";

export function formatCurrency(
  value: number,
  currency: DisplayCurrency = "USD",
): string {
  return formatMoney(value, currency);
}

export function formatDisplayMoney(
  usdValue: number,
  currency: DisplayCurrency,
  rates: FxRates = DEFAULT_FX_RATES,
): string {
  return formatCurrency(convertFromUsd(usdValue, currency, rates), currency);
}

/** Compact axis labels: $1.2M, €10M, ¥100M, etc. */
export function formatCompactMoney(
  usdValue: number,
  currency: DisplayCurrency = "USD",
  rates: FxRates = DEFAULT_FX_RATES,
): string {
  const value = convertFromUsd(usdValue, currency, rates);
  if (Math.abs(value) < 100) return formatDisplayMoney(usdValue, currency, rates);
  return formatCompactValue(value, currency);
}

export function formatPercent(value: number): string {
  return formatSignedPercent(value);
}

export function formatQuantity(value: number, type: AssetType): string {
  if (type === "cash") {
    return value.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }
  if ((type === "crypto" || type === "custom") && value < 1) {
    return value.toFixed(6);
  }
  return value.toLocaleString("en-US", { maximumFractionDigits: 4 });
}

export function formatPrice(
  usdValue: number,
  type: AssetType,
  currency: DisplayCurrency = "USD",
  rates: FxRates = DEFAULT_FX_RATES,
): string {
  const value = convertFromUsd(usdValue, currency, rates);

  if (type === "cash") {
    return formatCurrency(value, currency);
  }

  if ((type === "crypto" || type === "custom") && usdValue >= 1000) {
    return formatCurrency(value, currency);
  }

  if (type === "crypto" || type === "custom") {
    return new Intl.NumberFormat(currencyLocale(currency), {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: usdValue < 1 ? 6 : 2,
    }).format(value);
  }

  return formatCurrency(value, currency);
}

export function formatCashAmount(
  nativeAmount: number,
  cashCurrency: DisplayCurrency,
  displayCurrency: DisplayCurrency,
  rates: FxRates = DEFAULT_FX_RATES,
): string {
  const usdValue = convertToUsd(nativeAmount, cashCurrency, rates);
  return formatDisplayMoney(usdValue, displayCurrency, rates);
}

export function profitLossClass(value: number): string {
  if (value > 0) return "text-emerald-600 dark:text-emerald-400";
  if (value < 0) return "text-red-600 dark:text-red-400";
  return "text-muted-foreground";
}
