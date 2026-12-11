"use client";

import Link from "next/link";
import { HomeOverviewFigures } from "@/components/home/home-overview-card";
import { RetirePageHeader } from "@/components/retirement/retire-ui";
import { TickerLookup } from "@/components/ticker/ticker-lookup";
import { Button } from "@/components/ui/button";
import { usePortfolioPlans } from "@/contexts/portfolio-plans-context";
import { useHomeInvestFigures } from "@/hooks/use-home-invest-figures";
import { INVEST_PATH, investPortfolioPath } from "@/lib/chrome/nav";
import { investHubTiles, type InvestHubTile } from "@/lib/invest/hub";
import {
  INVEST_EMPTY_HUB,
  HOME_OVERVIEW_BUTTON,
  homeInvestOverviewCard,
  type HomeOverviewCardModel,
} from "@/lib/journey/home-overview-cards";

function HoldingsSummary({ card }: { card: HomeOverviewCardModel }) {
  return (
    <section
      className="budget-panel px-5 py-5"
      aria-labelledby="invest-holdings-summary"
      data-invest-summary={card.pending ? "pending" : card.empty ? "empty" : "ready"}
    >
      <h2
        id="invest-holdings-summary"
        className="text-sm font-semibold tracking-tight text-foreground"
      >
        Your holdings
      </h2>
      <div className="mt-4">
        {card.pending ? (
          <p className="text-sm leading-relaxed text-muted-foreground" role="status">
            {card.pending}
          </p>
        ) : card.empty ? (
          <div className="flex flex-col items-start gap-3">
            <p className="max-w-xl text-sm leading-relaxed text-foreground">
              {INVEST_EMPTY_HUB}
            </p>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              render={<Link href={card.empty.action.href} />}
            >
              {card.empty.action.label}
            </Button>
          </div>
        ) : (
          <HomeOverviewFigures card={card} />
        )}
      </div>
    </section>
  );
}

export function InvestHubView({
  summary,
  tiles,
}: {
  summary: HomeOverviewCardModel;
  tiles: InvestHubTile[];
}) {
  return (
    <div className="desk-stack" data-invest-hub="true">
      <RetirePageHeader
        title="Invest"
        description="Open a portfolio, a watchlist, or a public company."
      />

      <HoldingsSummary card={summary} />

      <section className="budget-panel px-5 py-5" aria-labelledby="invest-search-title">
        <h2
          id="invest-search-title"
          className="text-sm font-semibold tracking-tight text-foreground"
        >
          Search
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
          Look up a public company by name or ticker.
        </p>
        <TickerLookup className="mt-4 max-w-xl" />
      </section>

      <nav aria-label="Invest pages">
        <ul className="grid list-none grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tiles.map((tile) => (
            <li key={tile.title} className="flex min-w-0">
              <Link
                href={tile.href}
                className="budget-panel flex h-full w-full flex-col gap-2 px-5 py-5 transition-colors hover:border-[var(--brand-green)]/45 focus-visible:ring-2 focus-visible:ring-[var(--brand-green)] focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none"
              >
                <h2 className="text-sm font-semibold tracking-tight text-foreground">
                  {tile.title}
                </h2>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {tile.description}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}

function pendingHoldingsCard(): HomeOverviewCardModel {
  return {
    id: "invest",
    title: "Invest",
    primary: null,
    secondary: [],
    empty: null,
    pending: "Loading your holdings.",
    note: null,
    disclaimer: null,
    button: { label: HOME_OVERVIEW_BUTTON.invest, href: INVEST_PATH },
  };
}

export function InvestHub() {
  const { primaryPortfolio, isLoaded } = usePortfolioPlans();
  const { invest, formatWorth } = useHomeInvestFigures(
    isLoaded ? primaryPortfolio : null,
  );
  const portfolioId = isLoaded ? (primaryPortfolio?.id ?? null) : null;
  const addHref = portfolioId
    ? investPortfolioPath(portfolioId)
    : investPortfolioPath();
  const summary = isLoaded
    ? homeInvestOverviewCard(invest, formatWorth, addHref)
    : pendingHoldingsCard();
  const tiles = investHubTiles(portfolioId);

  return <InvestHubView summary={summary} tiles={tiles} />;
}
