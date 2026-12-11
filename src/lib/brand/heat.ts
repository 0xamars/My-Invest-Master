/** Data attribute that turns on the Heat palette. Absent means the current brand. */
export const HEAT_BRAND = "heat" as const;

export type HeatBrand = typeof HEAT_BRAND;

/**
 * Light and dark tokens from the Heat direction.
 * Text, muted, and button text meet WCAG AA on background, surface, and primary.
 */
export const HEAT_LIGHT = {
  background: "#FBF6F1",
  surface: "#FFF8F3",
  surface2: "#F3EBE3",
  text: "#1C120C",
  muted: "#6B4632",
  primary: "#C42B18",
  primaryForeground: "#FFFFFF",
  primaryDeep: "#A32212",
  primaryText: "#C42B18",
  accent: "#F6A31A",
  accentText: "#8A4A08",
  success: "#246B38",
  danger: "#B42318",
  warning: "#8A4A08",
} as const;

export const HEAT_DARK = {
  background: "#16110C",
  surface: "#241910",
  surface2: "#2E2318",
  text: "#F6F1E8",
  muted: "#D2B39A",
  primary: "#FF7A62",
  primaryForeground: "#1C120C",
  primaryDeep: "#E25A42",
  primaryText: "#FF7A62",
  accent: "#FFC04A",
  accentText: "#FFC04A",
  success: "#6EE7A0",
  danger: "#FF9A9A",
  warning: "#FFC56A",
} as const;

export function heatDataBrand(enabled: boolean): HeatBrand | undefined {
  return enabled ? HEAT_BRAND : undefined;
}

/**
 * Development preview. `?brand=heat` or `?brand=b` forces Heat.
 * `?brand=off` forces the current brand. Production ignores the query.
 */
export function devHeatPreview(
  nodeEnv: string | undefined,
  query: string | null | undefined,
): HeatBrand | "off" | null {
  if (nodeEnv !== "development") return null;
  if (query === "heat" || query === "b") return HEAT_BRAND;
  if (query === "off" || query === "current") return "off";
  return null;
}

function channel(value: number): number {
  const ratio = value / 255;
  return ratio <= 0.04045 ? ratio / 12.92 : ((ratio + 0.055) / 1.055) ** 2.4;
}

export function contrastRatio(foreground: string, background: string): number {
  const luminance = (hex: string) => {
    const raw = hex.replace("#", "");
    const red = channel(Number.parseInt(raw.slice(0, 2), 16));
    const green = channel(Number.parseInt(raw.slice(2, 4), 16));
    const blue = channel(Number.parseInt(raw.slice(4, 6), 16));
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  };
  const high = Math.max(luminance(foreground), luminance(background));
  const low = Math.min(luminance(foreground), luminance(background));
  return (high + 0.05) / (low + 0.05);
}

const AA = 4.5;

export function heatContrastFailures(): string[] {
  const failures: string[] = [];
  for (const [name, mode] of [
    ["light", HEAT_LIGHT],
    ["dark", HEAT_DARK],
  ] as const) {
    const pairs: [string, string, string][] = [
      [mode.text, mode.background, "text on background"],
      [mode.text, mode.surface, "text on surface"],
      [mode.muted, mode.background, "muted on background"],
      [mode.muted, mode.surface, "muted on surface"],
      [mode.primaryForeground, mode.primary, "button text on primary"],
      [mode.primaryForeground, mode.primaryDeep, "button text on hover"],
      [mode.primaryText, mode.background, "primary text on background"],
      [mode.accentText, mode.background, "accent text on background"],
      [mode.success, mode.background, "success on background"],
      [mode.danger, mode.background, "danger on background"],
      [mode.warning, mode.background, "warning on background"],
    ];
    for (const [foreground, background, role] of pairs) {
      const ratio = contrastRatio(foreground, background);
      if (ratio < AA) {
        failures.push(`${name}: ${role} is ${ratio.toFixed(2)}`);
      }
    }
  }
  return failures;
}
