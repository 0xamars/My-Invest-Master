import {
  DISCOVER_CATEGORIES,
  DISCOVER_GROUPS,
  type DiscoverCategory,
  type DiscoverGroupId,
} from "@/data/discover-themes";

export type { DiscoverGroupId };

export type DiscoverTheme = {
  id: string;
  label: string;
  categoryId: string;
  categoryLabel: string;
  groupId: DiscoverGroupId;
  groupLabel: string;
  tickers: readonly string[];
};

export type DiscoverMenuGroup = {
  id: string;
  label: string;
  options: { id: string; label: string }[];
};

export type DiscoverCategoryCluster = {
  id: string;
  label: string;
  /** True when the category is a labeled group of sub-themes. */
  nested: boolean;
  themes: { id: string; label: string }[];
};

function groupLabel(id: DiscoverGroupId): string {
  return DISCOVER_GROUPS.find((group) => group.id === id)?.label ?? id;
}

function leafTheme(
  category: DiscoverCategory,
  leaf: { id: string; label: string; tickers: readonly string[] },
): DiscoverTheme | null {
  if (leaf.tickers.length === 0) return null;
  return {
    id: leaf.id,
    label: leaf.label,
    categoryId: category.id,
    categoryLabel: category.label,
    groupId: category.group,
    groupLabel: groupLabel(category.group),
    tickers: leaf.tickers,
  };
}

/** Selectable themes. A category with sub-themes is not itself selectable. Empty lists are omitted. */
export function listDiscoverThemes(
  categories: readonly DiscoverCategory[] = DISCOVER_CATEGORIES,
): DiscoverTheme[] {
  const themes: DiscoverTheme[] = [];
  for (const category of categories) {
    if (category.themes && category.themes.length > 0) {
      for (const theme of category.themes) {
        const leaf = leafTheme(category, theme);
        if (leaf) themes.push(leaf);
      }
      continue;
    }
    if (category.tickers && category.tickers.length > 0) {
      const leaf = leafTheme(category, {
        id: category.id,
        label: category.label,
        tickers: category.tickers,
      });
      if (leaf) themes.push(leaf);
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

export function findDiscoverGroup(
  groupId: string | null | undefined,
): DiscoverGroupId | null {
  const id = groupId?.trim().toLowerCase();
  if (!id) return null;
  return DISCOVER_GROUPS.some((group) => group.id === id)
    ? (id as DiscoverGroupId)
    : null;
}

export function listDiscoverGroups(
  categories: readonly DiscoverCategory[] = DISCOVER_CATEGORIES,
): { id: DiscoverGroupId; label: string; themes: DiscoverTheme[] }[] {
  const themes = listDiscoverThemes(categories);
  return DISCOVER_GROUPS.map((group) => ({
    id: group.id,
    label: group.label,
    themes: themes.filter((theme) => theme.groupId === group.id),
  })).filter((group) => group.themes.length > 0);
}

/** Pills for one group. A category with no tickers is left out. */
export function discoverGroupClusters(
  groupId: DiscoverGroupId,
  categories: readonly DiscoverCategory[] = DISCOVER_CATEGORIES,
): DiscoverCategoryCluster[] {
  const clusters: DiscoverCategoryCluster[] = [];
  for (const category of categories) {
    if (category.group !== groupId) continue;
    const themes = listDiscoverThemes([category]);
    if (themes.length === 0) continue;
    const nested = (category.themes?.length ?? 0) > 0;
    clusters.push({
      id: category.id,
      label: category.label,
      nested,
      themes: themes.map((theme) => ({ id: theme.id, label: theme.label })),
    });
  }
  return clusters;
}

/** One optgroup per Discover group. Options are the selectable leaves. */
export function discoverThemeMenu(
  categories: readonly DiscoverCategory[] = DISCOVER_CATEGORIES,
): DiscoverMenuGroup[] {
  return listDiscoverGroups(categories).map((group) => ({
    id: group.id,
    label: group.label,
    options: group.themes.map((theme) => ({
      id: theme.id,
      label: discoverThemeHeading(theme),
    })),
  }));
}

export function discoverThemeHeading(theme: DiscoverTheme): string {
  if (theme.id === theme.categoryId) return theme.label;
  return `${theme.categoryLabel} · ${theme.label}`;
}
