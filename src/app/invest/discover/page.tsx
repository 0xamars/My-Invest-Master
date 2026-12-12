import { RequireAuth } from "@/components/auth/require-auth";
import { DiscoverLanding } from "@/components/invest/discover-landing";
import { isFeatureEnabled } from "@/lib/flags/server";
import {
  loadDiscoverLeaders,
  type DiscoverLeadersLoad,
} from "@/lib/invest/discover-leaders-load";
import {
  findDiscoverGroup,
  findDiscoverTheme,
} from "@/lib/invest/discover-themes";
import { readInvestUserId } from "@/lib/invest/session";

function firstParam(value: string | string[] | undefined): string | null {
  const raw = Array.isArray(value) ? value[0] : value;
  const trimmed = raw?.trim();
  return trimmed ? trimmed : null;
}

const LEADERS_UNAVAILABLE = "The cached figures could not be loaded.";

export default async function DiscoverPage({
  searchParams,
}: {
  searchParams: Promise<{ theme?: string | string[]; group?: string | string[] }>;
}) {
  const params = await searchParams;
  const themeParam = firstParam(params.theme);
  const groupParam = firstParam(params.group);
  const userId = await readInvestUserId();
  const overview = await isFeatureEnabled("home_overview_v2", userId);
  const theme = overview ? findDiscoverTheme(themeParam) : null;
  const activeGroupId = overview
    ? (theme?.groupId ?? findDiscoverGroup(groupParam) ?? "sectors")
    : null;

  if (!userId) {
    return (
      <RequireAuth
        title="Sign in to open Discover"
        description="Company ratings are tied to your account."
      >
        <DiscoverLanding
          overview={overview}
          themeId={theme?.id ?? null}
          activeGroupId={activeGroupId}
          leaders={[]}
          unavailable={null}
        />
      </RequireAuth>
    );
  }

  let loaded: DiscoverLeadersLoad | null = null;
  if (theme) {
    try {
      loaded = await loadDiscoverLeaders(theme.id);
    } catch {
      loaded = { leaders: [], unavailable: LEADERS_UNAVAILABLE };
    }
  }
  return (
    <DiscoverLanding
      overview={overview}
      themeId={theme?.id ?? null}
      activeGroupId={activeGroupId}
      leaders={loaded?.leaders ?? []}
      unavailable={loaded?.unavailable ?? null}
    />
  );
}
