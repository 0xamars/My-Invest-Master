"use client";

import { OptionsContent } from "@/components/options/options-content";
import { PillarBackLink } from "@/components/layout/pillar-back-link";
import { PortfolioTabBar } from "@/components/portfolio/portfolio-tab-bar";
import { INVEST_PATH } from "@/lib/chrome/nav";

/** Options, rehoused under Portfolio. The tab bar owns the section switch. */
export function PortfolioOptionsScreen({
  portfolioId,
}: {
  portfolioId?: string;
}) {
  return (
    <div className="flex flex-1 flex-col gap-3" data-portfolio-tab="options">
      <PillarBackLink href={INVEST_PATH} label="Invest" current="Portfolio" />
      <PortfolioTabBar active="options" portfolioId={portfolioId} />
      <OptionsContent embedded />
    </div>
  );
}
