/**
 * Per-column color scale for the watchlist comparison.
 * Ranks the visible numeric values by percentile, then snaps to seven hue steps.
 * The median is yellow. Worst is red; best is green.
 * Missing, n/a, and dash cells stay uncolored. Fewer than two numbers: no color.
 */

export type ColorScaleKind = "higher-green" | "higher-red" | "none";

export type ScaleStep =
  | "red"
  | "red-orange"
  | "orange"
  | "yellow"
  | "yellow-green"
  | "light-green"
  | "green";

export type ScaleTheme = "light" | "dark";

export type ScaleSwatch = {
  bg: string;
  fg: string;
  strong: boolean;
};

/** Worst to best. */
export const SCALE_STEPS: readonly ScaleStep[] = [
  "red",
  "red-orange",
  "orange",
  "yellow",
  "yellow-green",
  "light-green",
  "green",
];

const DARK_TEXT = "#1c120c";
const LIGHT_TEXT = "#ffffff";

/**
 * Solid fills. Adjacent steps change hue, not only lightness.
 * Red-orange is #c2410c so white text clears WCAG AA; the other anchors
 * match the suggested ramp.
 */
const RAMP: Record<ScaleStep, ScaleSwatch> = {
  red: { bg: "#dc2626", fg: LIGHT_TEXT, strong: true },
  "red-orange": { bg: "#c2410c", fg: LIGHT_TEXT, strong: true },
  orange: { bg: "#f59e0b", fg: DARK_TEXT, strong: false },
  yellow: { bg: "#facc15", fg: DARK_TEXT, strong: false },
  "yellow-green": { bg: "#a3e635", fg: DARK_TEXT, strong: false },
  "light-green": { bg: "#4ade80", fg: DARK_TEXT, strong: false },
  green: { bg: "#16a34a", fg: DARK_TEXT, strong: true },
};

/** Same solid ramp on both Heat themes. Contrast is against the fill. */
export const SCALE_PALETTE: Record<ScaleTheme, Record<ScaleStep, ScaleSwatch>> = {
  light: RAMP,
  dark: RAMP,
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

/** Higher-green: 0 = red, 50 = yellow, 100 = green. Higher-red flips. */
export function stepForPercentile(
  percentile: number,
  kind: Exclude<ColorScaleKind, "none">,
): ScaleStep {
  const clamped = Math.min(100, Math.max(0, percentile));
  const t = kind === "higher-red" ? 100 - clamped : clamped;
  const index = Math.min(
    SCALE_STEPS.length - 1,
    Math.floor((t / 100) * SCALE_STEPS.length),
  );
  return SCALE_STEPS[index] ?? "yellow";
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
    if (value < 0) return "red";
    if (value === 0) return null;
    const rank = ranks[index];
    return rank == null ? null : stepForPercentile(rank, kind);
  });
}

/**
 * Average analyst target vs the current price.
 * Above the price is green, below is red, equal is yellow.
 */
export function targetVsPriceStep(
  target: unknown,
  price: unknown,
): ScaleStep | null {
  const targetValue = parseScaleValue(target);
  const priceValue = parseScaleValue(price);
  if (targetValue == null || priceValue == null) return null;
  if (targetValue > priceValue) return "green";
  if (targetValue < priceValue) return "red";
  return "yellow";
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

/** WCAG contrast ratio. */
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
  return contrastRatio(swatch.fg, swatch.bg);
}

export const COLOR_SCALE_LEGEND =
  "Colors rank each column across this list: green is better, red is weaker.";
