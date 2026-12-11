import {
  INVEST_DISCOVER_PATH,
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
      title: "Options",
      href: INVEST_OPTIONS_PATH,
      description: "Option contracts kept next to the portfolio.",
    },
    {
      title: "Discover",
      href: INVEST_DISCOVER_PATH,
      description: "Themes, then a rating for one public company.",
    },
  ];
}
