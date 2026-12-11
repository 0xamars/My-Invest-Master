import {
  INVEST_ASSESS_PATH,
  INVEST_CHECKUP_PATH,
  INVEST_EARLY_OPP_PATH,
  INVEST_OPTIONS_PATH,
  INVEST_PORTFOLIO_PATH,
  INVEST_WATCHLIST_PATH,
  investPortfolioPath,
} from "@/lib/chrome/nav";

export type InvestHubTile = {
  title: string;
  href: string;
  description: string;
};

/**
 * Invest landing tiles. Each description is one plain line.
 * Portfolio opens the primary book when there is one.
 */
export function investHubTiles(portfolioId?: string | null): InvestHubTile[] {
  return [
    {
      title: "Portfolio",
      href: portfolioId ? investPortfolioPath(portfolioId) : INVEST_PORTFOLIO_PATH,
      description: "Holdings, what they are worth, and how the mix sits.",
    },
    {
      title: "Watchlist",
      href: INVEST_WATCHLIST_PATH,
      description: "Names you follow, in one list.",
    },
    {
      title: "Assess",
      href: INVEST_ASSESS_PATH,
      description: "A yearly tape and one note on a public company.",
    },
    {
      title: "Early Opp",
      href: INVEST_EARLY_OPP_PATH,
      description: "Sixteen steps, from the trend through timing.",
    },
    {
      title: "Options",
      href: INVEST_OPTIONS_PATH,
      description: "Option contracts kept next to the portfolio.",
    },
    {
      title: "Checkup",
      href: INVEST_CHECKUP_PATH,
      description: "Search a name and see last prices in one list.",
    },
  ];
}
