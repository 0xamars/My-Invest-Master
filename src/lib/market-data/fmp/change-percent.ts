/**
 * FMP stable `changePercentage` / `changesPercentage` is already a percent:
 * 0.25 means +0.25%, not a fraction. A few payloads are a fraction, or a
 * percent that was multiplied by 100. When the dollar change and price are
 * present, use the percent those dollars imply if the raw value is about
 * 100× off. Otherwise keep the raw percent.
 */
export function normalizeQuoteChangePercent(input: {
  price: number | null;
  change: number | null;
  rawPercent: number | null;
}): number | null {
  const raw = finite(input.rawPercent);
  const fromDollars = percentFromDollars(input.price, input.change);
  if (raw == null) return fromDollars;
  if (fromDollars == null) return raw;
  if (offByAboutOneHundred(raw, fromDollars)) return fromDollars;
  return raw;
}

function finite(value: number | null): number | null {
  if (value == null || !Number.isFinite(value)) return null;
  return value;
}

function percentFromDollars(
  price: number | null,
  change: number | null,
): number | null {
  const px = finite(price);
  const delta = finite(change);
  if (px == null || delta == null) return null;
  const previous = px - delta;
  if (previous === 0) return null;
  return (delta / previous) * 100;
}

function offByAboutOneHundred(raw: number, implied: number): boolean {
  if (raw === 0 || implied === 0) return false;
  const ratio = Math.abs(raw / implied);
  return (ratio >= 50 && ratio <= 200) || (ratio >= 0.005 && ratio <= 0.02);
}
