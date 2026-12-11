/**
 * Design exploration palettes. Production does not apply these.
 * Preview only when the document has data-brand, in development.
 *
 * Each role is an exact hex. Text, muted, success, danger, and warning
 * are colours used as type, so they meet 4.5:1 on the background and on
 * the surface. Button text meets 4.5:1 on primary and on the hover fill.
 * Accent is the highlight fill. accentText is the same accent when it
 * can be type, or a deeper sample when the vivid fill is too light.
 */

export const BRAND_THEME_IDS = ["a", "b", "c"] as const;

export type BrandThemeId = (typeof BRAND_THEME_IDS)[number];

export type BrandModeName = "light" | "dark";

export type BrandMode = {
  background: string;
  surface: string;
  surface2: string;
  text: string;
  muted: string;
  primary: string;
  primaryForeground: string;
  primaryDeep: string;
  primaryText: string;
  accent: string;
  accentText: string;
  success: string;
  danger: string;
  warning: string;
  gradientFrom: string;
  gradientTo: string;
  markTile: string;
};

export type BrandTheme = {
  id: BrandThemeId;
  name: string;
  line: string;
  radius: string;
  /** CSS variable that holds the UI face from next/font. */
  font: string;
  light: BrandMode;
  dark: BrandMode;
};

export const BRAND_THEMES: readonly BrandTheme[] = [
  {
    id: "a",
    name: "Volt",
    line: "Bold fintech: deep navy, electric violet, and a lime spark.",
    radius: "0.42rem",
    font: "var(--font-brand-a)",
    light: {
      background: "#F3F5FB",
      surface: "#FFFFFF",
      surface2: "#E7ECF6",
      text: "#10182B",
      muted: "#3E4C66",
      primary: "#4B22D6",
      primaryForeground: "#FFFFFF",
      primaryDeep: "#3718B0",
      primaryText: "#4B22D6",
      accent: "#C8F04A",
      accentText: "#4A7000",
      success: "#1F7A3A",
      danger: "#C4232A",
      warning: "#8A5200",
      gradientFrom: "#4B22D6",
      gradientTo: "#4B22D6",
      markTile: "#15243F",
    },
    dark: {
      background: "#070B16",
      surface: "#12182A",
      surface2: "#1C283C",
      text: "#F4F6FF",
      muted: "#B7C0D6",
      primary: "#6D4AFF",
      primaryForeground: "#FFFFFF",
      primaryDeep: "#5A38E8",
      primaryText: "#A78BFF",
      accent: "#C8F04A",
      accentText: "#D6FF5C",
      success: "#7DFF9A",
      danger: "#FF8B8B",
      warning: "#FFC56A",
      gradientFrom: "#6D4AFF",
      gradientTo: "#6D4AFF",
      markTile: "#15243F",
    },
  },
  {
    id: "b",
    name: "Heat",
    line: "Warm salsa: tomato, mango, and an off-white or charcoal base.",
    radius: "0.92rem",
    font: "var(--font-brand-b-sans)",
    light: {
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
      gradientFrom: "#C42B18",
      gradientTo: "#C42B18",
      markTile: "#FBF6F1",
    },
    dark: {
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
      gradientFrom: "#FF7A62",
      gradientTo: "#FF7A62",
      markTile: "#16110C",
    },
  },
  {
    id: "c",
    name: "Tide",
    line: "Fresh geometry: an emerald gradient and a sky-blue accent.",
    radius: "0.56rem",
    font: "var(--font-brand-c)",
    light: {
      background: "#F4F7F5",
      surface: "#FFFFFF",
      surface2: "#E6F0EB",
      text: "#0E1A16",
      muted: "#3E5560",
      primary: "#1D7A58",
      primaryForeground: "#FFFFFF",
      primaryDeep: "#146B4E",
      primaryText: "#146B4E",
      accent: "#2A6BB5",
      accentText: "#2A6BB5",
      success: "#146B4E",
      danger: "#C4232A",
      warning: "#8A5200",
      gradientFrom: "#0E5E48",
      gradientTo: "#207888",
      markTile: "#F4F7F5",
    },
    dark: {
      background: "#0A1412",
      surface: "#142018",
      surface2: "#1C2A24",
      text: "#F3F6F4",
      muted: "#B4D0C4",
      primary: "#3DDCB0",
      primaryForeground: "#062018",
      primaryDeep: "#2F9A72",
      primaryText: "#3DDCB0",
      accent: "#8EC8FF",
      accentText: "#8EC8FF",
      success: "#7DFFC2",
      danger: "#FF9A9A",
      warning: "#FFC56A",
      gradientFrom: "#2F9A72",
      gradientTo: "#5EE0C8",
      markTile: "#0A1412",
    },
  },
] as const;

export function brandTheme(id: BrandThemeId): BrandTheme {
  const found = BRAND_THEMES.find((theme) => theme.id === id);
  if (!found) throw new Error(`Unknown brand theme ${id}`);
  return found;
}

export function isBrandThemeId(value: string | null | undefined): value is BrandThemeId {
  return value === "a" || value === "b" || value === "c";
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

/**
 * Text on the background and on the surface, and button text on the
 * primary fill and its hover. Returns failure lines.
 */
export function brandContrastFailures(): string[] {
  const failures: string[] = [];
  for (const theme of BRAND_THEMES) {
    for (const modeName of ["light", "dark"] as const) {
      const mode = theme[modeName];
      const label = `${theme.id} ${modeName}`;
      const pairs: [string, string, string][] = [
        [mode.text, mode.background, "text on background"],
        [mode.text, mode.surface, "text on surface"],
        [mode.muted, mode.background, "muted on background"],
        [mode.muted, mode.surface, "muted on surface"],
        [mode.primaryForeground, mode.primary, "button text on primary"],
        [mode.primaryForeground, mode.primaryDeep, "button text on hover"],
        [mode.primaryForeground, mode.gradientFrom, "button text on gradient start"],
        [mode.primaryForeground, mode.gradientTo, "button text on gradient end"],
        [mode.primaryText, mode.background, "primary text on background"],
        [mode.accentText, mode.background, "accent text on background"],
        [mode.success, mode.background, "success on background"],
        [mode.danger, mode.background, "danger on background"],
        [mode.warning, mode.background, "warning on background"],
      ];
      for (const [foreground, background, role] of pairs) {
        const ratio = contrastRatio(foreground, background);
        if (ratio < AA) {
          failures.push(`${label}: ${role} is ${ratio.toFixed(2)} (${foreground} on ${background})`);
        }
      }
    }
  }
  return failures;
}

function modeSheet(mode: BrandMode, theme: BrandTheme): string {
  const border =
    modeNameIsLight(mode, theme) 
      ? `color-mix(in srgb, ${mode.text} 14%, transparent)`
      : "rgb(255 255 255 / 10%)";
  return [
    `--background: ${mode.background}`,
    `--foreground: ${mode.text}`,
    `--card: ${mode.surface}`,
    `--card-foreground: ${mode.text}`,
    `--popover: ${mode.surface}`,
    `--popover-foreground: ${mode.text}`,
    `--primary: ${mode.primary}`,
    `--primary-foreground: ${mode.primaryForeground}`,
    `--secondary: ${mode.surface2}`,
    `--secondary-foreground: ${mode.text}`,
    `--muted: ${mode.surface2}`,
    `--muted-foreground: ${mode.muted}`,
    `--accent: ${mode.surface2}`,
    `--accent-foreground: ${mode.text}`,
    `--destructive: ${mode.danger}`,
    `--border: ${border}`,
    `--input: ${border}`,
    `--ring: color-mix(in srgb, ${mode.primary} 55%, transparent)`,
    `--brand-charcoal: ${mode.background}`,
    `--brand-surface: ${mode.surface}`,
    `--brand-surface-2: ${mode.surface2}`,
    `--brand-black: ${mode.background}`,
    `--brand-white: ${mode.text}`,
    `--brand-green: ${mode.primary}`,
    `--brand-green-deep: ${mode.primaryDeep}`,
    `--brand-green-text: ${mode.primaryText}`,
    `--brand-orange: ${mode.accent}`,
    `--brand-orange-text: ${mode.accentText}`,
    `--brand-red: ${mode.danger}`,
    `--brand-accent: ${mode.accent}`,
    `--brand-accent-text: ${mode.accentText}`,
    `--brand-primary-text: ${mode.primaryText}`,
    `--brand-success: ${mode.success}`,
    `--brand-danger: ${mode.danger}`,
    `--brand-warning: ${mode.warning}`,
    `--brand-mark-tile: ${mode.markTile}`,
    `--brand-gradient-from: ${mode.gradientFrom}`,
    `--brand-gradient-to: ${mode.gradientTo}`,
    `--fg-muted: ${mode.muted}`,
    `--fg-footer: ${mode.muted}`,
    `--fg-eyebrow: ${mode.muted}`,
    `--fg-danger: ${mode.danger}`,
    `--fg-danger-text: ${mode.danger}`,
    `--available-ok: ${mode.success}`,
    `--available-warn: ${mode.accentText}`,
    `--available-bad: ${mode.danger}`,
    `--available-zero: ${mode.muted}`,
    `--surface-0: ${mode.background}`,
    `--surface-1: ${mode.surface}`,
    `--surface-2: ${mode.surface2}`,
    `--surface-3: ${mode.surface2}`,
    `--nav-active: color-mix(in srgb, ${mode.primary} 18%, ${mode.background})`,
    `--chart-1: ${mode.primaryText}`,
    `--chart-2: ${mode.accentText}`,
    `--chart-3: ${mode.success}`,
    `--chart-4: ${mode.muted}`,
    `--chart-5: ${mode.warning}`,
    `--chart-positive: ${mode.success}`,
    `--chart-negative: ${mode.danger}`,
    `--chart-current: ${mode.primaryText}`,
    `--chart-label: ${mode.text}`,
    `--chart-label-muted: ${mode.muted}`,
    `--chart-axis: ${mode.muted}`,
    `--sidebar: ${mode.surface}`,
    `--sidebar-foreground: ${mode.muted}`,
    `--sidebar-primary: ${mode.primary}`,
    `--sidebar-primary-foreground: ${mode.primaryForeground}`,
    `--sidebar-accent: ${mode.surface2}`,
    `--sidebar-accent-foreground: ${mode.text}`,
    `--sidebar-border: ${border}`,
    `--radius: ${theme.radius}`,
    `--font-sans: ${theme.font}`,
    `--font-heading: ${theme.font}`,
  ].join("; ");
}

function modeNameIsLight(mode: BrandMode, theme: BrandTheme): boolean {
  return mode.background === theme.light.background;
}

function toneRules(theme: BrandTheme): string {
  const dark = `html[data-brand="${theme.id}"]`;
  const light = `html[data-brand="${theme.id}"].light`;
  const marks = [
    `${dark} .brand-mark-${theme.id}`,
    `${dark} .brand-wordmark-${theme.id}`,
    `${dark} .brand-icon-${theme.id}`,
  ].join(", ");
  return [
    `${dark} { ${modeSheet(theme.dark, theme)} }`,
    `${light} { ${modeSheet(theme.light, theme)} }`,
    `${dark} .brand-tone-dark { ${modeSheet(theme.dark, theme)} }`,
    `${dark} .brand-tone-light { ${modeSheet(theme.light, theme)} }`,
    `${marks} { display: flex }`,
    theme.id === "c"
      ? `${dark} [data-slot="button"].bg-primary, ${dark} .premium-cta { background-image: linear-gradient(128deg, var(--brand-gradient-from), var(--brand-gradient-to)); } ${dark} [data-slot="button"].bg-primary:hover, ${dark} .premium-cta:hover { background-image: linear-gradient(128deg, var(--brand-gradient-to), var(--brand-gradient-from)); }`
      : "",
  ].join("\n");
}

/** Stylesheet applied only in development. Rules require data-brand. */
export function brandThemeCss(): string {
  return [
    "html[data-brand] .brand-wordmark-current, html[data-brand] .brand-logo-icon { display: none; }",
    "html[data-brand] .brand-theme-marks, html[data-brand] .brand-theme-wordmarks { display: flex; align-items: center; }",
    "html[data-brand] .brand-mark, html[data-brand] .brand-wordmark-theme, html[data-brand] .brand-icon-theme { display: none; }",
    "html[data-brand] .brand-lockup { gap: 0.7rem; }",
    "html[data-brand].light .budget-panel { box-shadow: 0 1px 2px color-mix(in srgb, var(--foreground) 6%, transparent), 0 10px 28px color-mix(in srgb, var(--foreground) 5%, transparent); }",
    ...BRAND_THEMES.map(toneRules),
  ].join("\n");
}

export const BRAND_PALETTE_ROLES = [
  "primary",
  "accent",
  "success",
  "danger",
  "warning",
  "background",
  "surface",
  "text",
  "muted",
] as const;

export type BrandPaletteRole = (typeof BRAND_PALETTE_ROLES)[number];

export function paletteHex(mode: BrandMode, role: BrandPaletteRole): string {
  if (role === "text") return mode.text;
  return mode[role];
}
