import Link from "next/link";
import { DiscoverLeadersChart } from "@/components/invest/discover-leaders-chart";
import { DiscoverThemeSelect } from "@/components/invest/discover-theme-select";
import { DiscoverWatchlistButton } from "@/components/invest/discover-watchlist-button";
import { DataTable, type DataColumn } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { discoverThemePath, investDiscoverPath } from "@/lib/chrome/nav";
import {
  DISCOVER_LEADERS_LABEL,
  DISCOVER_NOT_A_RECOMMENDATION,
  type DiscoverLeader,
} from "@/lib/invest/discover-leaders";
import {
  discoverThemeHeading,
  discoverThemeMenu,
  findDiscoverTheme,
  listDiscoverThemes,
} from "@/lib/invest/discover-themes";
import { cn } from "@/lib/utils";

export function DiscoverCategorySection({
  themeId,
  leaders,
  unavailable,
}: {
  themeId: string | null;
  leaders: DiscoverLeader[];
  unavailable: string | null;
}) {
  const theme = findDiscoverTheme(themeId);
  const returnPath = discoverThemePath(theme?.id);
  const themes = listDiscoverThemes();
  const maxCap = leaders.reduce((max, leader) => Math.max(max, leader.marketCap), 0);
  const columns: DataColumn<DiscoverLeader>[] = [
    {
      id: "symbol",
      header: "Company",
      sortValue: (row) => row.symbol,
      cell: (leader) => (
        <Link
          href={investDiscoverPath(leader.symbol)}
          className="block min-w-0 rounded-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          <span className="font-semibold tracking-tight text-foreground">{leader.symbol}</span>
          {leader.name !== leader.symbol ? (
            <span className="mt-0.5 block truncate text-sm text-muted-foreground">{leader.name}</span>
          ) : null}
          <span className="budget-goal-bar mt-2 block max-w-40" aria-hidden>
            <span
              className="budget-goal-bar-fill budget-goal-bar-fill--ok"
              style={{ width: `${maxCap > 0 ? Math.round((leader.marketCap / maxCap) * 100) : 0}%` }}
            />
          </span>
        </Link>
      ),
    },
    {
      id: "cap",
      header: "Market cap",
      align: "right",
      sortValue: (row) => row.marketCap,
      cell: (leader) => <span className="num text-sm">{leader.marketCapLabel}</span>,
    },
    {
      id: "rating",
      header: "Rating",
      align: "right",
      sortValue: (row) => row.score10 ?? "",
      cell: (leader) => (
        <span className="num text-sm">{leader.score10 ?? "—"}</span>
      ),
    },
    {
      id: "watch",
      header: "Watchlist",
      cell: (leader) => (
        <DiscoverWatchlistButton
          symbol={leader.symbol}
          name={leader.name}
          returnPath={returnPath}
        />
      ),
    },
  ];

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
      <ul className="mt-4 flex flex-wrap gap-2">
        {themes.map((item) => (
          <li key={item.id}>
            <Link
              href={discoverThemePath(item.id)}
              className={cn(
                "type-caption inline-flex rounded-full border px-3 py-1.5 transition-colors duration-200",
                themeId === item.id
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-foreground hover:border-primary/40",
              )}
              aria-current={themeId === item.id ? "page" : undefined}
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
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
              <DataTable
                columns={columns}
                rows={leaders}
                getKey={(leader) => leader.symbol}
                initialSort={{ id: "cap", direction: "desc" }}
                caption={DISCOVER_LEADERS_LABEL}
              />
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
