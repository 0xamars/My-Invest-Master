/**
 * Per-column color scale for the watchlist comparison.
 * Ranks the visible numeric values by percentile, then snaps to discrete steps.
 * The median is neutral. Best and worst ranks get the strongest tint.
 * Missing, n/a, and dash cells stay uncolored. Fewer than two numbers: no color.
 */

export type ColorScaleKind = "higher-green" | "higher-red" | "none";

export type ScaleStep =
  | "strong-red"
  | "red"
  | "light-red"
  | "neutral"
  | "light-green"
  | "green"
  | "strong-green";

export type ScaleTheme = "light" | "dark";

export type ScaleSwatch = {
  bg: string;
  fg: string;
  strong: boolean;
};

export const SCALE_STEPS: readonly ScaleStep[] = [
  "strong-red",
  "red",
  "light-red",
  "neutral",
  "light-green",
  "green",
  "strong-green",
];

/** Solid cell colors. Light and dark Heat surfaces each have their own set. */
export const SCALE_PALETTE: Record<ScaleTheme, Record<ScaleStep, ScaleSwatch>> = {
  light: {
    "strong-red": { bg: "#b91c1c", fg: "#ffffff", strong: true },
    red: { bg: "#dc2626", fg: "#ffffff", strong: true },
    "light-red": { bg: "#fecaca", fg: "#1c120c", strong: false },
    neutral: { bg: "transparent", fg: "#1c120c", strong: false },
    "light-green": { bg: "#bbf7d0", fg: "#1c120c", strong: false },
    green: { bg: "#15803d", fg: "#ffffff", strong: true },
    "strong-green": { bg: "#166534", fg: "#ffffff", strong: true },
  },
  dark: {
    "strong-red": { bg: "#7f1d1d", fg: "#fff7f7", strong: true },
    red: { bg: "#991b1b", fg: "#fff1f2", strong: true },
    "light-red": { bg: "#5c2a24", fg: "#f6f1e8", strong: false },
    neutral: { bg: "transparent", fg: "#f6f1e8", strong: false },
    "light-green": { bg: "#1d3b28", fg: "#f6f1e8", strong: false },
    green: { bg: "#166534", fg: "#f0fdf4", strong: true },
    "strong-green": { bg: "#14532d", fg: "#f0fdf4", strong: true },
  },
};

export const THEME_CARD: Record<ScaleTheme, string> = {
  light: "#fff8f3",
  dark: "#241910",
};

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

/** Higher-green: 0 = strong red, 50 = neutral, 100 = strong green. Higher-red flips. */
export function stepForPercentile(
  percentile: number,
  kind: Exclude<ColorScaleKind, "none">,
): ScaleStep {
  const clamped = Math.min(100, Math.max(0, percentile));
  const t = kind === "higher-red" ? 100 - clamped : clamped;
  if (t < 100 / 7) return "strong-red";
  if (t < 200 / 7) return "red";
  if (t < 300 / 7) return "light-red";
  if (t < 400 / 7) return "neutral";
  if (t < 500 / 7) return "light-green";
  if (t < 600 / 7) return "green";
  return "strong-green";
}

export function columnColorSteps(
  values: readonly unknown[],
  kind: ColorScaleKind,
  options?: { negativeIsWorst?: boolean },
): Array<ScaleStep | null> {
  if (kind === "none") return values.map(() => null);
  if (!options?.negativeIsWorst) {
    const ranks = scalePercentileRanks(values);
    return ranks.map((rank) =>
      rank == null ? null : stepForPercentile(rank, kind),
    );
  }

  const parsed = values.map((value) => parseScaleValue(value));
  const positive = parsed.map((value) =>
    value != null && value > 0 ? value : null,
  );
  const ranks = scalePercentileRanks(positive);
  return parsed.map((value, index) => {
    if (value == null) return null;
    if (value < 0) return "strong-red";
    if (value === 0) return null;
    const rank = ranks[index];
    return rank == null ? null : stepForPercentile(rank, kind);
  });
}

/**
 * Average analyst target vs the current price.
 * Above the price is strong green, below is strong red, equal is neutral.
 */
export function targetVsPriceStep(
  target: unknown,
  price: unknown,
): ScaleStep | null {
  const targetValue = parseScaleValue(target);
  const priceValue = parseScaleValue(price);
  if (targetValue == null || priceValue == null) return null;
  if (targetValue > priceValue) return "strong-green";
  if (targetValue < priceValue) return "strong-red";
  return "neutral";
}

function channel(hex: string, shift: number): number {
  return (Number.parseInt(hex.slice(1), 16) >> shift) & 255;
}

function linearize(channel8: number): number {
  const c = channel8 / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(hex: string): number {
  const r = linearize(channel(hex, 16));
  const g = linearize(channel(hex, 8));
  const b = linearize(channel(hex, 0));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio. Transparent backgrounds use the theme card color. */
export function contrastRatio(foreground: string, background: string): number {
  const lighter = Math.max(
    relativeLuminance(foreground),
    relativeLuminance(background),
  );
  const darker = Math.min(
    relativeLuminance(foreground),
    relativeLuminance(background),
  );
  return (lighter + 0.05) / (darker + 0.05);
}

export function stepContrast(theme: ScaleTheme, step: ScaleStep): number {
  const swatch = SCALE_PALETTE[theme][step];
  const background = swatch.bg === "transparent" ? THEME_CARD[theme] : swatch.bg;
  return contrastRatio(swatch.fg, background);
}

export const COLOR_SCALE_LEGEND =
  "Colors rank each column across this list: green is better, red is weaker.";
