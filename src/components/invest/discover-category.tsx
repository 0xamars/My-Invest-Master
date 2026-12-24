import { DiscoverCategoryBrowser } from "@/components/invest/discover-category-browser";
import { DiscoverLeadersChart } from "@/components/invest/discover-leaders-chart";
import { DiscoverLeadersTable } from "@/components/invest/discover-leaders-table";
import { DiscoverThemeSelect } from "@/components/invest/discover-theme-select";
import { EmptyState } from "@/components/ui/empty-state";
import { discoverThemePath } from "@/lib/chrome/nav";
import {
  DISCOVER_LEADERS_LABEL,
  DISCOVER_NOT_A_RECOMMENDATION,
  type DiscoverLeader,
} from "@/lib/invest/discover-leaders";
import {
  discoverGroupClusters,
  discoverThemeHeading,
  discoverThemeMenu,
  findDiscoverTheme,
  listDiscoverGroups,
  type DiscoverGroupId,
} from "@/lib/invest/discover-themes";

export function DiscoverCategorySection({
  themeId,
  activeGroupId,
  leaders,
  unavailable,
}: {
  themeId: string | null;
  activeGroupId: DiscoverGroupId | null;
  leaders: DiscoverLeader[];
  unavailable: string | null;
}) {
  const theme = findDiscoverTheme(themeId);
  const groups = listDiscoverGroups();
  const groupId =
    (theme?.groupId && groups.some((group) => group.id === theme.groupId)
      ? theme.groupId
      : null) ??
    (activeGroupId && groups.some((group) => group.id === activeGroupId)
      ? activeGroupId
      : null) ??
    groups[0]?.id ??
    "sectors";
  const browserGroups = groups.map((group) => ({
    id: group.id,
    label: group.label,
    clusters: discoverGroupClusters(group.id),
  }));
  const returnPath = discoverThemePath(theme?.id);

  return (
    <section
      className="budget-panel px-5 py-5"
      aria-labelledby="discover-category-title"
      data-discover-category="true"
    >
      <h2
        id="discover-category-title"
        className="text-sm font-semibold tracking-tight text-foreground"
      >
        Discover Category
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
        Pick a theme. The list is maintained, then ranked by cached market cap.
      </p>
      <DiscoverCategoryBrowser
        groups={browserGroups}
        activeGroupId={groupId}
        themeId={theme?.id ?? null}
      />
      <DiscoverThemeSelect themeId={theme?.id ?? null} menu={discoverThemeMenu()} />

      {theme ? (
        <div className="mt-5" data-discover-theme={theme.id}>
          <h3 className="text-sm font-semibold tracking-tight text-foreground">
            {discoverThemeHeading(theme)}
          </h3>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            {DISCOVER_LEADERS_LABEL}
          </p>
          {unavailable ? (
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              {unavailable}
            </p>
          ) : leaders.length === 0 ? (
            <EmptyState
              className="mt-4"
              title="No cached market cap for this theme yet."
              description="Companies with no cached market cap are left off."
            />
          ) : (
            <div className="mt-3" data-discover-leaders="true">
              <DiscoverLeadersChart leaders={leaders} />
              <DiscoverLeadersTable leaders={leaders} returnPath={returnPath} />
            </div>
          )}
          {leaders.length > 0 ? (
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              Companies with no cached market cap are left off.
            </p>
          ) : null}
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            {DISCOVER_NOT_A_RECOMMENDATION}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Educational, not advice.
          </p>
        </div>
      ) : (
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
          Choose a theme to see the largest companies in it.
        </p>
      )}
    </section>
  );
}
