import { isBrandThemeId, type BrandThemeId } from "@/lib/brand/themes";

/**
 * Local preview of a brand direction.
 * Query `?brand=a|b|c` wins. `?brand=off` clears a stored choice.
 * NEXT_PUBLIC_BRAND_THEME is read only in development.
 * Production never applies a direction, even if the variable is set.
 */
export function devBrandThemeId(
  nodeEnv: string | undefined,
  query: string | null | undefined,
  stored: string | null | undefined,
  envTheme: string | null | undefined,
): BrandThemeId | null {
  if (nodeEnv !== "development") return null;
  if (query === "off" || query === "current") return null;
  if (isBrandThemeId(query)) return query;
  if (query) return null;
  if (isBrandThemeId(stored)) return stored;
  if (isBrandThemeId(envTheme)) return envTheme;
  return null;
}

/**
 * Example figures on Home and Invest. Development only, and only when
 * the page is opened with both `?brand=` and `?example=1`.
 * A stored theme or the env variable does not swap in example numbers.
 */
export function isDevBrandExample(
  nodeEnv: string | undefined,
  params: { brand?: string | null; example?: string | null },
): boolean {
  return (
    nodeEnv === "development" &&
    params.example === "1" &&
    isBrandThemeId(params.brand)
  );
}
