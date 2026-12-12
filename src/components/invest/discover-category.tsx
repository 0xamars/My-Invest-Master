import Link from "next/link";
import { DiscoverLeadersChart } from "@/components/invest/discover-leaders-chart";
import { DiscoverLeadersTable } from "@/components/invest/discover-leaders-table";
import { DiscoverThemeSelect } from "@/components/invest/discover-theme-select";
import { EmptyState } from "@/components/ui/empty-state";
import { discoverGroupPath, discoverThemePath } from "@/lib/chrome/nav";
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
  type DiscoverCategoryCluster,
  type DiscoverGroupId,
} from "@/lib/invest/discover-themes";
import { cn } from "@/lib/utils";

function clusterRows(clusters: DiscoverCategoryCluster[]): (
  | { kind: "flat"; themes: { id: string; label: string }[] }
  | { kind: "nested"; cluster: DiscoverCategoryCluster }
)[] {
  const rows: (
    | { kind: "flat"; themes: { id: string; label: string }[] }
    | { kind: "nested"; cluster: DiscoverCategoryCluster }
  )[] = [];
  let flat: { id: string; label: string }[] = [];
  for (const cluster of clusters) {
    if (cluster.nested) {
      if (flat.length > 0) {
        rows.push({ kind: "flat", themes: flat });
        flat = [];
      }
      rows.push({ kind: "nested", cluster });
      continue;
    }
    flat.push(...cluster.themes);
  }
  if (flat.length > 0) rows.push({ kind: "flat", themes: flat });
  return rows;
}

function ThemePill({
  id,
  label,
  selected,
}: {
  id: string;
  label: string;
  selected: boolean;
}) {
  return (
    <Link
      href={discoverThemePath(id)}
      className={cn(
        "type-caption inline-flex rounded-full border px-3 py-1.5 transition-colors duration-200",
        selected
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border bg-card text-foreground hover:border-primary/40",
      )}
      aria-current={selected ? "page" : undefined}
    >
      {label}
    </Link>
  );
}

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
  const rows = clusterRows(discoverGroupClusters(groupId));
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
      <div
        className="mt-4 flex w-full min-w-0 max-w-full gap-1 overflow-x-auto border-b border-border"
        role="tablist"
        aria-label="Category groups"
        data-discover-groups="true"
      >
        {groups.map((group) => {
          const selected = group.id === groupId;
          return (
            <Link
              key={group.id}
              href={selected && theme ? discoverThemePath(theme.id) : discoverGroupPath(group.id)}
              role="tab"
              aria-selected={selected}
              data-discover-group={group.id}
              className={cn(
                "type-caption shrink-0 border-b-2 px-3 py-2 transition-colors duration-200",
                selected
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {group.label}
            </Link>
          );
        })}
      </div>
      <div className="mt-4 space-y-4" data-discover-active-group={groupId}>
        {rows.map((row) =>
          row.kind === "nested" ? (
            <div key={row.cluster.id}>
              <p className="type-caption text-muted-foreground">{row.cluster.label}</p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {row.cluster.themes.map((item) => (
                  <li key={item.id}>
                    <ThemePill id={item.id} label={item.label} selected={themeId === item.id} />
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <ul key={row.themes.map((item) => item.id).join("-")} className="flex flex-wrap gap-2">
              {row.themes.map((item) => (
                <li key={item.id}>
                  <ThemePill id={item.id} label={item.label} selected={themeId === item.id} />
                </li>
              ))}
            </ul>
          ),
        )}
      </div>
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
