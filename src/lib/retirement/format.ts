import type { DisplayCurrency, FxRates } from "@/types/currency";
import { DEFAULT_FX_RATES, getCurrencySymbol } from "@/types/currency";
import { convertFromUsd } from "@/lib/portfolio/prices/fx";

function currencyLocale(currency: DisplayCurrency): string {
  if (currency === "CAD") return "en-CA";
  if (currency === "INR") return "en-IN";
  if (currency === "GBP") return "en-GB";
  if (currency === "EUR") return "en-IE";
  if (currency === "JPY") return "ja-JP";
  if (currency === "CNY") return "zh-CN";
  if (currency === "AUD") return "en-AU";
  if (currency === "CHF") return "de-CH";
  if (currency === "KRW") return "ko-KR";
  if (currency === "BRL") return "pt-BR";
  if (currency === "MXN") return "es-MX";
  return "en-US";
}

/** Whole-dollar projection values for tables and chart tooltips. */
export function formatProjectionMoney(
  usdValue: number,
  currency: DisplayCurrency,
  rates: FxRates = DEFAULT_FX_RATES,
): string {
  const rounded = Math.round(convertFromUsd(usdValue, currency, rates));

  return new Intl.NumberFormat(currencyLocale(currency), {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(rounded);
}

/** Lifestyle spending shown as a negative outflow (e.g. -$100,000). */
export function formatProjectionSpending(
  usdValue: number,
  currency: DisplayCurrency,
  rates: FxRates = DEFAULT_FX_RATES,
): string {
  if (usdValue <= 0) {
    return formatProjectionMoney(0, currency, rates);
  }

  return formatProjectionMoney(-usdValue, currency, rates);
}

/** Compact whole-number axis labels for projection charts. */
export function formatProjectionCompactMoney(
  usdValue: number,
  currency: DisplayCurrency = "USD",
  rates: FxRates = DEFAULT_FX_RATES,
): string {
  const value = Math.round(convertFromUsd(usdValue, currency, rates));
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  const prefix = getCurrencySymbol(currency);

  if (abs >= 1_000_000_000_000) {
    return `${sign}${prefix}${Math.round(abs / 1_000_000_000_000)}T`;
  }
  if (abs >= 1_000_000_000) {
    return `${sign}${prefix}${Math.round(abs / 1_000_000_000)}B`;
  }
  if (abs >= 1_000_000) {
    const millions = abs / 1_000_000;
    const rounded = Math.round(millions);
    const label =
      Math.abs(millions - rounded) < 0.05
        ? String(rounded)
        : millions.toFixed(1).replace(/\.0$/, "");
    return `${sign}${prefix}${label}M`;
  }
  if (abs >= 1_000) {
    const thousands = abs / 1_000;
    const rounded = Math.round(thousands);
    const label =
      Math.abs(thousands - rounded) < 0.05
        ? String(rounded)
        : thousands.toFixed(1).replace(/\.0$/, "");
    return `${sign}${prefix}${label}K`;
  }

  return formatProjectionMoney(usdValue, currency, rates);
}
