import { Suspense } from "react";
import { RefreshCw } from "lucide-react";
import { PortfolioContent } from "@/components/portfolio/portfolio-content";
import { RequireAuth } from "@/components/auth/require-auth";
import { portfolioTabFromSearch } from "@/lib/chrome/nav";

function PortfolioLoading() {
  return (
    <div className="flex flex-1 items-center justify-center py-24">
      <RefreshCw className="size-5 animate-spin text-muted-foreground" />
    </div>
  );
}

export default async function InvestPortfolioDetailPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  const params = await searchParams;
  const tab = portfolioTabFromSearch(params.tab);

  return (
    <RequireAuth>
      <Suspense fallback={<PortfolioLoading />}>
        <PortfolioContent tab={tab} />
      </Suspense>
    </RequireAuth>
  );
}
