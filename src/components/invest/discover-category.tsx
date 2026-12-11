import Link from "next/link";
import { DiscoverThemeSelect } from "@/components/invest/discover-theme-select";
import { DiscoverWatchlistButton } from "@/components/invest/discover-watchlist-button";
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
} from "@/lib/invest/discover-themes";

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
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              No cached market cap for this theme yet.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-border" data-discover-leaders="true">
              {leaders.map((leader) => (
                <li key={leader.symbol} className="py-3">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <Link
                      href={investDiscoverPath(leader.symbol)}
                      className="flex min-w-0 flex-1 flex-col gap-0.5 rounded-[var(--radius)] focus-visible:ring-2 focus-visible:ring-[var(--brand-green)] focus-visible:outline-none sm:flex-row sm:items-baseline sm:gap-3"
                    >
                      <span className="font-semibold tracking-tight text-foreground">
                        {leader.symbol}
                      </span>
                      {leader.name !== leader.symbol ? (
                        <span className="truncate text-sm text-muted-foreground">
                          {leader.name}
                        </span>
                      ) : null}
                      <span className="text-sm tabular-nums text-foreground sm:ml-auto">
                        <span className="text-muted-foreground">Market cap </span>
                        {leader.marketCapLabel}
                      </span>
                      {leader.score10 ? (
                        <span className="text-sm tabular-nums text-foreground">
                          <span className="text-muted-foreground">Rating </span>
                          {leader.score10}
                        </span>
                      ) : null}
                    </Link>
                    <DiscoverWatchlistButton
                      symbol={leader.symbol}
                      name={leader.name}
                      returnPath={returnPath}
                    />
                  </div>
                </li>
              ))}
            </ul>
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
