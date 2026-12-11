import { RequireAuth } from "@/components/auth/require-auth";
import { DiscoverLanding } from "@/components/invest/discover-landing";
import { isFeatureEnabled } from "@/lib/flags/server";
import { readInvestUserId } from "@/lib/invest/session";

export default async function DiscoverPage() {
  const userId = await readInvestUserId();
  const overview = await isFeatureEnabled("home_overview_v2", userId);
  const body = <DiscoverLanding overview={overview} />;

  if (!userId) {
    return (
      <RequireAuth
        title="Sign in to open Discover"
        description="Company ratings are tied to your account."
      >
        {body}
      </RequireAuth>
    );
  }

  return body;
}
