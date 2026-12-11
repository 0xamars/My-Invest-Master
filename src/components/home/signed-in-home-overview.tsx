"use client";

import { useMemo } from "react";
import { HomeChecklist } from "@/components/home/home-checklist";
import { HomeOverviewCard } from "@/components/home/home-overview-card";
import { useHomeInvestFigures } from "@/hooks/use-home-invest-figures";
import { budgetPurposeTotals } from "@/lib/budget/group-purpose";
import { investPortfolioPath } from "@/lib/chrome/nav";
import type { HomeChecklistItem } from "@/lib/journey/home-checklist";
import {
  homeBudgetOverviewCard,
  homeInvestOverviewCard,
  homeRetireOverviewCard,
} from "@/lib/journey/home-overview-cards";
import { homeRetireOverview } from "@/lib/journey/signed-in-home";
import type { BudgetPlan } from "@/types/budget";
import type { UserPortfolio } from "@/types/portfolio";
import type { RetirementPlan } from "@/types/retirement";

export function SignedInHomeOverview({
  selectedBudgetPlan,
  primaryPortfolio,
  checklist,
  latestRetire,
}: {
  selectedBudgetPlan: BudgetPlan | null;
  primaryPortfolio: UserPortfolio | null;
  checklist: HomeChecklistItem[] | null;
  latestRetire: RetirementPlan | null;
}) {
  const purpose = useMemo(
    () => budgetPurposeTotals(selectedBudgetPlan),
    [selectedBudgetPlan],
  );
  const { invest, formatWorth } = useHomeInvestFigures(primaryPortfolio);
  const retire = useMemo(
    () => homeRetireOverview(latestRetire),
    [latestRetire],
  );
  const addHref = primaryPortfolio
    ? investPortfolioPath(primaryPortfolio.id)
    : investPortfolioPath();
  const cards = useMemo(
    () => [
      homeBudgetOverviewCard(purpose),
      homeInvestOverviewCard(invest, formatWorth, addHref),
      homeRetireOverviewCard(retire),
    ],
    [purpose, invest, formatWorth, addHref, retire],
  );

  return (
    <div className="desk-stack" data-home-overview="v2">
      {checklist ? <HomeChecklist items={checklist} /> : null}
      <div className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-3">
        {cards.map((card) => (
          <HomeOverviewCard key={card.id} card={card} />
        ))}
      </div>
    </div>
  );
}
