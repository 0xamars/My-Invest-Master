import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { RequireAuth } from "@/components/auth/require-auth";
import { DiscoverCompanyView } from "@/components/invest/discover-company";
import { isFeatureEnabled } from "@/lib/flags/server";
import { INVEST_DISCOVER_PATH } from "@/lib/chrome/nav";
import { loadDiscoverCompany } from "@/lib/invest/discover-load";
import { discoverSections } from "@/lib/invest/discover-sections";
import { discoverRatingView } from "@/lib/invest/discover-rating";
import { readInvestUserId } from "@/lib/invest/session";
import { normalizeTickerSymbol } from "@/lib/ticker/symbol";

export const maxDuration = 120;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ symbol: string }>;
}): Promise<Metadata> {
  const { symbol: raw } = await params;
  const symbol = normalizeTickerSymbol(raw);
  return {
    title: symbol ? `${symbol} · Discover` : "Discover",
  };
}

export default async function DiscoverCompanyPage({
  params,
}: {
  params: Promise<{ symbol: string }>;
}) {
  const { symbol: raw } = await params;
  const symbol = normalizeTickerSymbol(raw);
  if (!symbol) redirect(INVEST_DISCOVER_PATH);

  const userId = await readInvestUserId();
  if (!userId) {
    const overview = await isFeatureEnabled("home_overview_v2", null);
    return (
      <RequireAuth
        title="Sign in to open Discover"
        description="Company ratings are tied to your account."
      >
        <DiscoverCompanyView
          overview={overview}
          symbol={symbol}
          name={null}
          rating={discoverRatingView(null)}
          sections={discoverSections({ enabled: false, narrative: null })}
          unavailable={null}
        />
      </RequireAuth>
    );
  }

  const [overview, company] = await Promise.all([
    isFeatureEnabled("home_overview_v2", userId),
    loadDiscoverCompany(symbol),
  ]);
  return (
    <DiscoverCompanyView
      overview={overview}
      symbol={company.symbol}
      name={company.name}
      rating={company.rating}
      sections={company.sections}
      unavailable={company.unavailable}
    />
  );
}
