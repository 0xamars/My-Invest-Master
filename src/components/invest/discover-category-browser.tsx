"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { discoverGroupPath, discoverThemePath } from "@/lib/chrome/nav";
import type {
  DiscoverCategoryCluster,
  DiscoverGroupId,
} from "@/lib/invest/discover-themes";
import { cn } from "@/lib/utils";

type DiscoverBrowserGroup = {
  id: DiscoverGroupId;
  label: string;
  clusters: DiscoverCategoryCluster[];
};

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

function matchesQuery(
  query: string,
  groupLabel: string,
  clusterLabel: string,
  themeLabel: string,
): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return [groupLabel, clusterLabel, themeLabel].some((value) =>
    value.toLowerCase().includes(needle),
  );
}

export function DiscoverCategoryBrowser({
  groups,
  activeGroupId,
  themeId,
}: {
  groups: DiscoverBrowserGroup[];
  activeGroupId: DiscoverGroupId;
  themeId: string | null;
}) {
  const [query, setQuery] = useState("");
  const filtering = query.trim().length > 0;
  const visibleGroups = useMemo(() => {
    if (!filtering) {
      return groups.filter((group) => group.id === activeGroupId);
    }
    return groups
      .map((group) => ({
        ...group,
        clusters: group.clusters
          .map((cluster) => ({
            ...cluster,
            themes: cluster.themes.filter((theme) =>
              matchesQuery(query, group.label, cluster.label, theme.label),
            ),
          }))
          .filter((cluster) => cluster.themes.length > 0),
      }))
      .filter((group) => group.clusters.length > 0);
  }, [activeGroupId, filtering, groups, query]);

  return (
    <>
      <div className="relative mt-4 max-w-xl">
        <label htmlFor="discover-category-filter" className="sr-only">
          Filter categories
        </label>
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          id="discover-category-filter"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Filter categories"
          className="pl-9"
          data-discover-filter="true"
        />
      </div>
      <div
        className="mt-4 flex w-full min-w-0 max-w-full gap-1 overflow-x-auto border-b border-border"
        role="tablist"
        aria-label="Category groups"
        data-discover-groups="true"
      >
        {groups.map((group) => {
          const selected = group.id === activeGroupId;
          return (
            <Link
              key={group.id}
              href={
                selected && themeId
                  ? discoverThemePath(themeId)
                  : discoverGroupPath(group.id)
              }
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
      <div className="mt-4 space-y-4" data-discover-active-group={activeGroupId}>
        {visibleGroups.length === 0 ? (
          <p className="text-sm leading-relaxed text-muted-foreground">
            No categories match that filter.
          </p>
        ) : (
          visibleGroups.map((group) => (
            <div key={group.id} className="space-y-4">
              {filtering ? (
                <p className="type-caption text-muted-foreground">{group.label}</p>
              ) : null}
              {clusterRows(group.clusters).map((row) =>
                row.kind === "nested" ? (
                  <div key={row.cluster.id}>
                    <p className="type-caption text-muted-foreground">
                      {row.cluster.label}
                    </p>
                    <ul className="mt-2 flex flex-wrap gap-2">
                      {row.cluster.themes.map((item) => (
                        <li key={item.id}>
                          <ThemePill
                            id={item.id}
                            label={item.label}
                            selected={themeId === item.id}
                          />
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <ul
                    key={row.themes.map((item) => item.id).join("-")}
                    className="flex flex-wrap gap-2"
                  >
                    {row.themes.map((item) => (
                      <li key={item.id}>
                        <ThemePill
                          id={item.id}
                          label={item.label}
                          selected={themeId === item.id}
                        />
                      </li>
                    ))}
                  </ul>
                ),
              )}
            </div>
          ))
        )}
      </div>
    </>
  );
}
