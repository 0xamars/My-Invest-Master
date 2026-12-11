import { RequireAuth } from "@/components/auth/require-auth";
import { InvestHomeContent } from "@/components/invest/invest-home-content";
import { isFeatureEnabled } from "@/lib/flags/server";
import { investLandingKind } from "@/lib/invest/landing";
import { readInvestUserId } from "@/lib/invest/session";

export default async function InvestPage() {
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
