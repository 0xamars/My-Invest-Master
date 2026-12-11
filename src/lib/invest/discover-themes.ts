import {
  DISCOVER_CATEGORIES,
  type DiscoverCategory,
} from "@/data/discover-themes";

export type DiscoverTheme = {
  id: string;
  label: string;
  categoryId: string;
  categoryLabel: string;
  tickers: readonly string[];
};

export type DiscoverThemeGroup = {
  id: string;
  label: string;
  /** Set when the category itself is the only theme. */
  themeId: string | null;
  options: { id: string; label: string }[];
};

function leafTheme(
  category: DiscoverCategory,
  leaf: { id: string; label: string; tickers: readonly string[] },
): DiscoverTheme {
  return {
    id: leaf.id,
    label: leaf.label,
    categoryId: category.id,
    categoryLabel: category.label,
    tickers: leaf.tickers,
  };
}

/** Selectable themes. A category with sub-themes is not itself selectable. */
export function listDiscoverThemes(
  categories: readonly DiscoverCategory[] = DISCOVER_CATEGORIES,
): DiscoverTheme[] {
  const themes: DiscoverTheme[] = [];
  for (const category of categories) {
    if (category.themes && category.themes.length > 0) {
      for (const theme of category.themes) {
        themes.push(leafTheme(category, theme));
      }
      continue;
    }
    if (category.tickers && category.tickers.length > 0) {
      themes.push(
        leafTheme(category, {
          id: category.id,
          label: category.label,
          tickers: category.tickers,
        }),
      );
    }
  }
  return themes;
}

export function findDiscoverTheme(
  themeId: string | null | undefined,
  categories: readonly DiscoverCategory[] = DISCOVER_CATEGORIES,
): DiscoverTheme | null {
  const id = themeId?.trim().toLowerCase();
  if (!id) return null;
  return listDiscoverThemes(categories).find((theme) => theme.id === id) ?? null;
}

/** One level of groups for the category dropdown. */
export function discoverThemeMenu(
  categories: readonly DiscoverCategory[] = DISCOVER_CATEGORIES,
): DiscoverThemeGroup[] {
  return categories.map((category) => {
    if (category.themes && category.themes.length > 0) {
      return {
        id: category.id,
        label: category.label,
        themeId: null,
        options: category.themes.map((theme) => ({
          id: theme.id,
          label: theme.label,
        })),
      };
    }
    return {
      id: category.id,
      label: category.label,
      themeId: category.id,
      options: [],
    };
  });
}

export function discoverThemeHeading(theme: DiscoverTheme): string {
  if (theme.id === theme.categoryId) return theme.label;
  return `${theme.categoryLabel} · ${theme.label}`;
}
