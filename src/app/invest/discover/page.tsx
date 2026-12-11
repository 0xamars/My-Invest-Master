import { RequireAuth } from "@/components/auth/require-auth";
import { DiscoverLanding } from "@/components/invest/discover-landing";
import { isFeatureEnabled } from "@/lib/flags/server";
import { loadDiscoverLeaders } from "@/lib/invest/discover-leaders-load";
import { findDiscoverTheme } from "@/lib/invest/discover-themes";
import { readInvestUserId } from "@/lib/invest/session";

function firstParam(value: string | string[] | undefined): string | null {
  const raw = Array.isArray(value) ? value[0] : value;
  const trimmed = raw?.trim();
  return trimmed ? trimmed : null;
}

export default async function DiscoverPage({
  searchParams,
}: {
  searchParams: Promise<{ theme?: string | string[] }>;
}) {
  const params = await searchParams;
  const themeParam = firstParam(params.theme);
  const userId = await readInvestUserId();
  const overview = await isFeatureEnabled("home_overview_v2", userId);
  const theme = overview ? findDiscoverTheme(themeParam) : null;

  if (!userId) {
    return (
      <RequireAuth
        title="Sign in to open Discover"
        description="Company ratings are tied to your account."
      >
        <DiscoverLanding
          overview={overview}
          themeId={theme?.id ?? null}
          leaders={[]}
          unavailable={null}
        />
      </RequireAuth>
    );
  }

  const loaded = theme ? await loadDiscoverLeaders(theme.id) : null;
  return (
    <DiscoverLanding
      overview={overview}
      themeId={theme?.id ?? null}
      leaders={loaded?.leaders ?? []}
      unavailable={loaded?.unavailable ?? null}
    />
  );
}
