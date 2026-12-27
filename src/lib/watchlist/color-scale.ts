/**
 * Per-column color scale for the watchlist comparison.
 * Ranks the visible numeric values by percentile, then snaps to seven hue steps.
 * The median is yellow. Worst is red; best is green.
 * Colors apply to the metric text. Cell backgrounds stay the table surface.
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
  color: string;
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

/**
 * Text colors on the dark Heat table. Red and green match Portfolio PnL
 * (`red-400` / `emerald-400`). Adjacent steps change hue so ranks stay
 * distinct while every step clears WCAG AA on the row and hover surfaces.
 */
const DARK_RAMP: Record<ScaleStep, ScaleSwatch> = {
  red: { color: "#f87171" },
  "red-orange": { color: "#fb923c" },
  orange: { color: "#fbbf24" },
  yellow: { color: "#f5e36a" },
  "yellow-green": { color: "#a3e635" },
  "light-green": { color: "#4ade80" },
  green: { color: "#34d399" },
};

/**
 * Darker text colors for the warm paper theme. Same seven hues, tuned so
 * each step stays readable on the light card and hover surfaces.
 */
const LIGHT_RAMP: Record<ScaleStep, ScaleSwatch> = {
  red: { color: "#b42318" },
  "red-orange": { color: "#9a3412" },
  orange: { color: "#8a4a08" },
  yellow: { color: "#7a5b00" },
  "yellow-green": { color: "#3f6212" },
  "light-green": { color: "#0f6b3c" },
  green: { color: "#0b4f32" },
};

export const SCALE_PALETTE: Record<ScaleTheme, Record<ScaleStep, ScaleSwatch>> = {
  light: LIGHT_RAMP,
  dark: DARK_RAMP,
};

/** Table / card surface behind metric text. */
export const THEME_CARD: Record<ScaleTheme, string> = {
  light: "#fff8f3",
  dark: "#241910",
};

/**
 * Row hover is `muted/50` over the card.
 * Dark muted `#2e2318`, light muted `#f3ebe3`.
 */
export const THEME_ROW_HOVER: Record<ScaleTheme, string> = {
  light: "#f9f2eb",
  dark: "#291e14",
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

function xyz(hex: string): [number, number, number] {
  const r = linearize(channel(hex, 16));
  const g = linearize(channel(hex, 8));
  const b = linearize(channel(hex, 0));
  return [
    r * 0.4124564 + g * 0.3575761 + b * 0.1804375,
    r * 0.2126729 + g * 0.7151522 + b * 0.072175,
    r * 0.0193339 + g * 0.119192 + b * 0.9503041,
  ];
}

function lab(hex: string): [number, number, number] {
  const [x, y, z] = xyz(hex);
  const pivot = (value: number) =>
    value > 0.008856 ? Math.cbrt(value) : 7.787 * value + 16 / 116;
  const fx = pivot(x / 0.95047);
  const fy = pivot(y / 1);
  const fz = pivot(z / 1.08883);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

/** CIE76 color difference. Neighboring ramp steps should stay easy to tell apart. */
export function colorDistance(a: string, b: string): number {
  const left = lab(a);
  const right = lab(b);
  return Math.hypot(left[0] - right[0], left[1] - right[1], left[2] - right[2]);
}

export function stepContrast(
  theme: ScaleTheme,
  step: ScaleStep,
  surface: "row" | "hover" = "row",
): number {
  const background =
    surface === "hover" ? THEME_ROW_HOVER[theme] : THEME_CARD[theme];
  return contrastRatio(SCALE_PALETTE[theme][step].color, background);
}

export function neighborStepDistance(
  theme: ScaleTheme,
  left: ScaleStep,
  right: ScaleStep,
): number {
  return colorDistance(
    SCALE_PALETTE[theme][left].color,
    SCALE_PALETTE[theme][right].color,
  );
}

export const COLOR_SCALE_LEGEND =
  "Colors rank each column across this list: green is better, red is weaker.";
