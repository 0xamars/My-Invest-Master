/**
 * Per-column color scale for the watchlist comparison.
 * Ranks the visible numeric values by percentile. The median is yellow.
 * Higher-green paints the top of the list green; higher-red paints it red.
 * Missing, n/a, and dash cells stay uncolored. Fewer than two numbers: no color.
 */

export type ColorScaleKind = "higher-green" | "higher-red" | "none";

export const SCOUT_RED = { r: 0xe6, g: 0x7c, b: 0x73 } as const;
export const SCOUT_YELLOW = { r: 0xff, g: 0xd6, b: 0x66 } as const;
export const SCOUT_GREEN = { r: 0x57, g: 0xbb, b: 0x8a } as const;

/** Soft cell tint. Readable on the Heat light and dark surfaces. */
export const SCALE_TINT_ALPHA = 0.24;

export type ScaleRgb = { r: number; g: number; b: number };

const SKIP_TEXT = new Set(["", "n/a", "na", "—", "-", "–"]);

/** Finite numbers only. Null, NaN, n/a, and dashes are skipped. */
export function parseScaleValue(raw: unknown): number | null {
  if (raw == null) return null;
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : null;
  if (typeof raw === "string") {
    const text = raw.trim();
    if (SKIP_TEXT.has(text.toLowerCase()) || SKIP_TEXT.has(text)) return null;
    const parsed = Number(text);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function lerpChannel(from: number, to: number, t: number): number {
  return Math.round(from + (to - from) * t);
}

function lerpRgb(from: ScaleRgb, to: ScaleRgb, t: number): ScaleRgb {
  return {
    r: lerpChannel(from.r, to.r, t),
    g: lerpChannel(from.g, to.g, t),
    b: lerpChannel(from.b, to.b, t),
  };
}

/**
 * Percentile rank of each present value, 0–100.
 * Ties share the midpoint. Missing slots stay null.
 * A single present value cannot be ranked.
 */
export function scalePercentileRanks(
  values: readonly unknown[],
): Array<number | null> {
  const ranks: Array<number | null> = values.map(() => null);
  const present: Array<{ index: number; value: number }> = [];
  for (let index = 0; index < values.length; index += 1) {
    const value = parseScaleValue(values[index]);
    if (value == null) continue;
    present.push({ index, value });
  }
  const count = present.length;
  if (count < 2) return ranks;

  for (const row of present) {
    let below = 0;
    let tied = 0;
    for (const other of present) {
      if (other.index === row.index) continue;
      if (other.value === row.value) {
        tied += 1;
        continue;
      }
      if (other.value < row.value) below += 1;
    }
    ranks[row.index] = ((below + 0.5 * tied) / (count - 1)) * 100;
  }
  return ranks;
}

/** Rank 0 = red, 50 = yellow, 100 = green. Higher-red flips the ends. */
export function rgbForPercentile(
  percentile: number,
  kind: Exclude<ColorScaleKind, "none">,
): ScaleRgb {
  const clamped = Math.min(100, Math.max(0, percentile));
  const t = kind === "higher-red" ? 100 - clamped : clamped;
  if (t <= 50) return lerpRgb(SCOUT_RED, SCOUT_YELLOW, t / 50);
  return lerpRgb(SCOUT_YELLOW, SCOUT_GREEN, (t - 50) / 50);
}

export function scaleTintCss(rgb: ScaleRgb, alpha = SCALE_TINT_ALPHA): string {
  return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
}

export function columnColorTints(
  values: readonly unknown[],
  kind: ColorScaleKind,
  options?: { negativeIsWorst?: boolean },
): Array<string | null> {
  if (kind === "none") return values.map(() => null);
  if (!options?.negativeIsWorst) {
    const ranks = scalePercentileRanks(values);
    return ranks.map((rank) =>
      rank == null ? null : scaleTintCss(rgbForPercentile(rank, kind)),
    );
  }

  const parsed = values.map((value) => parseScaleValue(value));
  const positive = parsed.map((value) =>
    value != null && value > 0 ? value : null,
  );
  const ranks = scalePercentileRanks(positive);
  return parsed.map((value, index) => {
    if (value == null) return null;
    if (value < 0) return scaleTintCss(SCOUT_RED);
    if (value === 0) return null;
    const rank = ranks[index];
    return rank == null ? null : scaleTintCss(rgbForPercentile(rank, kind));
  });
}

/**
 * Average analyst target vs the current price.
 * Above the price is green, below is red, equal is yellow. No percentile rank.
 */
export function targetVsPriceTint(
  target: unknown,
  price: unknown,
): string | null {
  const targetValue = parseScaleValue(target);
  const priceValue = parseScaleValue(price);
  if (targetValue == null || priceValue == null) return null;
  if (targetValue > priceValue) return scaleTintCss(SCOUT_GREEN);
  if (targetValue < priceValue) return scaleTintCss(SCOUT_RED);
  return scaleTintCss(SCOUT_YELLOW);
}

export const COLOR_SCALE_LEGEND =
  "Colors rank each column across this list: green is better, red is weaker.";
