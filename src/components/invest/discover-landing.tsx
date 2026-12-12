import { DiscoverCategorySection } from "@/components/invest/discover-category";
import { DiscoverSearchPanel } from "@/components/invest/discover-search";
import { DiscoverStocksSection } from "@/components/invest/discover-stocks";
import { InvestToolsNav } from "@/components/layout/invest-tools-nav";
import { RetirePageHeader } from "@/components/retirement/retire-ui";
import type { DiscoverLeader } from "@/lib/invest/discover-leaders";
import type { DiscoverGroupId } from "@/lib/invest/discover-themes";

export function DiscoverLanding({
  overview,
  themeId,
  activeGroupId,
  leaders,
  unavailable,
}: {
  overview: boolean;
  themeId: string | null;
  activeGroupId: DiscoverGroupId | null;
  leaders: DiscoverLeader[];
  unavailable: string | null;
}) {
  return (
    <div
      className="desk-stack"
      data-invest-discover="landing"
      data-discover-overview={overview ? "on" : "off"}
    >
      <InvestToolsNav overview={overview} />
      <RetirePageHeader
        title="Discover"
        description={
          overview
            ? "Browse a theme or search a public company. A rating summarizes loaded figures. Educational, not advice."
            : "Search a public company by name or ticker. A rating here summarizes loaded figures. Educational, not advice."
        }
      />
      {overview ? (
        <>
          <DiscoverCategorySection
            themeId={themeId}
            activeGroupId={activeGroupId}
            leaders={leaders}
            unavailable={unavailable}
          />
          <DiscoverStocksSection />
        </>
      ) : (
        <DiscoverSearchPanel />
      )}
    </div>
  );
}
