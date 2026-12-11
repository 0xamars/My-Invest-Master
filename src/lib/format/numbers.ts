import type { DisplayCurrency } from "@/types/currency";
import { getCurrencySymbol } from "@/types/currency";

/**
 * One formatter for currency, percent, and compact values.
 * Callers pass a finite number. Output never includes a raw float.
 */

export type NumberTone = "positive" | "negative" | "zero";

export function currencyLocale(currency: string): string {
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

export function numberTone(value: number): NumberTone {
  if (!Number.isFinite(value) || Object.is(value, -0) || value === 0) return "zero";
  return value > 0 ? "positive" : "negative";
}

/** Tabular figures plus a sign colour. Zero stays the default foreground. */
export function numberToneClass(value: number): string {
  const tone = numberTone(value);
  if (tone === "positive") return "num num-pos";
  if (tone === "negative") return "num num-neg";
  return "num";
}

export function formatMoney(
  value: number,
  currency: DisplayCurrency | string = "USD",
  digits = 2,
): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat(currencyLocale(currency), {
    style: "currency",
    currency,
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(safe);
}

/** Plus on gains, a minus on losses, no sign on zero. */
export function formatSignedMoney(
  value: number,
  currency: DisplayCurrency | string = "USD",
  digits = 2,
): string {
  const tone = numberTone(value);
  const body = formatMoney(Math.abs(Number.isFinite(value) ? value : 0), currency, digits);
  if (tone === "positive") return `+${body}`;
  if (tone === "negative") return `−${body}`;
  return body;
}

export function formatSignedPercent(value: number, digits = 2): string {
  const safe = Number.isFinite(value) ? value : 0;
  const sign = safe > 0 ? "+" : "";
  return `${sign}${safe.toFixed(digits)}%`;
}

export function formatPlainPercent(value: number, digits = 1): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `${safe.toFixed(digits)}%`;
}

/** Compact axis and market-cap labels. `value` is already in `currency`. */
export function formatCompactValue(
  value: number,
  currency: DisplayCurrency | string = "USD",
): string {
  const safe = Number.isFinite(value) ? value : 0;
  const abs = Math.abs(safe);
  const sign = safe < 0 ? "-" : "";
  const prefix = getCurrencySymbol(currency as DisplayCurrency);

  if (abs >= 1_000_000_000_000) {
    return `${sign}${prefix}${(abs / 1_000_000_000_000).toFixed(1)}T`;
  }
  if (abs >= 1_000_000_000) {
    return `${sign}${prefix}${(abs / 1_000_000_000).toFixed(1)}B`;
  }
  if (abs >= 1_000_000) {
    const decimals = abs >= 10_000_000 ? 0 : 1;
    return `${sign}${prefix}${(abs / 1_000_000).toFixed(decimals)}M`;
  }
  if (abs >= 1_000) {
    return `${sign}${prefix}${(abs / 1_000).toFixed(0)}K`;
  }
  if (abs >= 100) {
    return `${sign}${prefix}${abs.toFixed(0)}`;
  }
  return formatMoney(safe, currency);
}
