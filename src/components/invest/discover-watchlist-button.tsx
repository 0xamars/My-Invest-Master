"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useWatchlistPlans } from "@/contexts/watchlist-plans-context";
import { useAuth } from "@/hooks/use-auth";
import { LOGIN_PATH } from "@/lib/routes";

export function DiscoverWatchlistButton({
  symbol,
  name,
  returnPath,
}: {
  symbol: string;
  name: string;
  returnPath: string;
}) {
  const { user, isLoading: authLoading } = useAuth();
  const { lists, addTicker, isLoaded } = useWatchlistPlans();
  const [message, setMessage] = useState<string | null>(null);
  const upper = symbol.toUpperCase();
  const onWatchlist = lists.some((list) =>
    list.items.some(
      (item) => item.symbol.toUpperCase() === upper && item.type === "stock",
    ),
  );

  if (authLoading || (user && !isLoaded)) {
    return (
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="min-h-11 w-full sm:min-h-9 sm:w-auto"
        disabled
      >
        Add to Watchlist
      </Button>
    );
  }

  if (!user) {
    const href = `${LOGIN_PATH}?next=${encodeURIComponent(returnPath)}`;
    return (
      <Button
        variant="outline"
        size="sm"
        className="min-h-11 w-full sm:min-h-9 sm:w-auto"
        nativeButton={false}
        render={<Link href={href} />}
        aria-label={`Sign in to add ${upper} to your watchlist`}
      >
        Sign in
      </Button>
    );
  }

  if (onWatchlist) {
    return (
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="min-h-11 w-full sm:min-h-9 sm:w-auto"
        disabled
        aria-label={`${upper} is on your watchlist`}
      >
        On watchlist
      </Button>
    );
  }

  return (
    <div className="flex w-full flex-col gap-1 sm:w-auto">
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="min-h-11 w-full sm:min-h-9 sm:w-auto"
        aria-label={`Add ${upper} to Watchlist`}
        onClick={() => {
          const list = lists[0];
          if (!list) {
            setMessage("Create a watchlist first under Invest → Watchlist.");
            return;
          }
          addTicker(list.id, { symbol: upper, name, type: "stock" });
          setMessage(null);
        }}
      >
        Add to Watchlist
      </Button>
      {message ? (
        <p className="text-xs leading-relaxed text-muted-foreground" role="status">
          {message}
        </p>
      ) : null}
    </div>
  );
}
