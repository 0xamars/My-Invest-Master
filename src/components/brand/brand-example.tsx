import { HomeOverviewCard } from "@/components/home/home-overview-card";
import { InvestHubView } from "@/components/invest/invest-hub";
import { formatCurrency } from "@/lib/portfolio/format";
import { investHubTiles } from "@/lib/invest/hub";
import type {
  HomeInvestFigures,
  HomeRetireOverview,
} from "@/lib/journey/signed-in-home";
import {
  homeBudgetOverviewCard,
  homeInvestOverviewCard,
  homeRetireOverviewCard,
  type HomeOverviewCardModel,
} from "@/lib/journey/home-overview-cards";
import type { BudgetPurposeTotals } from "@/lib/budget/group-purpose";

/**
 * Generic example figures for brand screenshots.
 * Round amounts and the ticker EXAMPLE. Not a household's books.
 */
function exampleMoney(value: number): string {
  return formatCurrency(value, "CAD");
}

const PURPOSE: BudgetPurposeTotals = {
  status: "ready",
  currency: "CAD",
  readyToAssign: 1240,
  bills: 2180,
  savings: 640,
  invest: 400,
  untaggedGroupCount: 0,
  href: "/budget",
};

const INVEST: HomeInvestFigures = {
  status: "market",
  worth: 48200,
  worthCaption: "Worth today",
  change: { change: 320, changePercent: 0.67 },
  biggest: "EXAMPLE",
  biggestCaption: "Biggest holding",
};

const RETIRE: HomeRetireOverview = {
  percent: "42%",
  date: "2048",
  prompt: null,
};

export function exampleHomeCards(): HomeOverviewCardModel[] {
  return [
    homeBudgetOverviewCard(PURPOSE),
    homeInvestOverviewCard(INVEST, exampleMoney, "/invest/portfolio"),
    homeRetireOverviewCard(RETIRE),
  ];
}

export function BrandExampleHome() {
  const cards = exampleHomeCards();
  return (
    <div className="desk-stack" data-home-overview="v2" data-brand-example="home">
      <p className="sr-only">Example figures. Not a real account.</p>
      <div className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-3">
        {cards.map((card) => (
          <HomeOverviewCard key={card.id} card={card} />
        ))}
      </div>
    </div>
  );
}

export function BrandExampleInvest() {
  const summary = homeInvestOverviewCard(
    INVEST,
    exampleMoney,
    "/invest/portfolio",
  );
  return (
    <div data-brand-example="invest">
      <p className="sr-only">Example figures. Not a real account.</p>
      <InvestHubView summary={summary} tiles={investHubTiles(null)} />
    </div>
  );
}
