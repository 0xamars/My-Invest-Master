import { RequireAuth } from "@/components/auth/require-auth";
import { BrandExampleInvest } from "@/components/brand/brand-example";
import { InvestHomeContent } from "@/components/invest/invest-home-content";
import { isDevBrandExample } from "@/lib/brand/preview";
import { isFeatureEnabled } from "@/lib/flags/server";
import { investLandingKind } from "@/lib/invest/landing";
import { readInvestUserId } from "@/lib/invest/session";

type InvestSearch = { brand?: string | string[]; example?: string | string[] };

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function InvestPage({
  searchParams,
}: {
  searchParams: Promise<InvestSearch>;
}) {
  const params = await searchParams;
  if (
    isDevBrandExample(process.env.NODE_ENV, {
      brand: firstParam(params.brand),
      example: firstParam(params.example),
    })
  ) {
    return <BrandExampleInvest />;
  }

  const userId = await readInvestUserId();
  const overview = await isFeatureEnabled("home_overview_v2", userId);
  const body = (
    <InvestHomeContent overview={investLandingKind(overview) === "hub"} />
  );

  if (!userId) {
    return (
      <RequireAuth
        title="Sign in to open Invest"
        description="Your investments are tied to your account. Sign in to continue."
      >
        {body}
      </RequireAuth>
    );
  }

  return body;
}
