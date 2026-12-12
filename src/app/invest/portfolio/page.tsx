import { PortfolioOptionsScreen } from "@/components/portfolio/portfolio-options-screen";
import { PortfolioPlansListContent } from "@/components/portfolio/portfolio-plans-list-content";
import { RequireAuth } from "@/components/auth/require-auth";
import { portfolioTabFromSearch } from "@/lib/chrome/nav";

export default async function InvestPortfolioPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  const params = await searchParams;
  const tab = portfolioTabFromSearch(params.tab);

  return (
    <RequireAuth>
      {tab === "options" ? <PortfolioOptionsScreen /> : <PortfolioPlansListContent />}
    </RequireAuth>
  );
}
