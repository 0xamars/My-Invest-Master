"use client";

import Link from "next/link";
import { DataTable, type DataColumn } from "@/components/ui/data-table";
import { DiscoverWatchlistButton } from "@/components/invest/discover-watchlist-button";
import { investTickerPath } from "@/lib/chrome/nav";
import {
  DISCOVER_LEADERS_LABEL,
  type DiscoverLeader,
} from "@/lib/invest/discover-leaders";

/**
 * Column renderers and getKey stay in this client component.
 * A server component cannot pass those functions into DataTable.
 * Each ticker links to the stock page.
 */
export function DiscoverLeadersTable({
  leaders,
  returnPath,
}: {
  leaders: DiscoverLeader[];
  returnPath: string;
}) {
  const maxCap = leaders.reduce((max, leader) => Math.max(max, leader.marketCap), 0);
  const showRating = leaders.some((leader) => leader.score10);
  const columns: DataColumn<DiscoverLeader>[] = [
    {
      id: "symbol",
      header: "Company",
      sortValue: (row) => row.symbol,
      cell: (leader) => (
        <Link
          href={investTickerPath(leader.symbol)}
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
      cell: (leader) => (
        <Link
          href={investTickerPath(leader.symbol)}
          className="num text-sm text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          {leader.marketCapLabel}
        </Link>
      ),
    },
    ...(showRating
      ? [
          {
            id: "rating",
            header: "Rating",
            align: "right" as const,
            sortValue: (row: DiscoverLeader) => row.score10 ?? "",
            cell: (leader: DiscoverLeader) => (
              <Link
                href={investTickerPath(leader.symbol)}
                className="num text-sm text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                {leader.score10}
              </Link>
            ),
          },
        ]
      : []),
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
    <DataTable
      columns={columns}
      rows={leaders}
      getKey={(leader) => leader.symbol}
      initialSort={{ id: "cap", direction: "desc" }}
      caption={DISCOVER_LEADERS_LABEL}
    />
  );
}
