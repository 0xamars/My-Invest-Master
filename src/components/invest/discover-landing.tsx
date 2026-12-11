import { DiscoverSearchPanel } from "@/components/invest/discover-search";
import { InvestToolsNav } from "@/components/layout/invest-tools-nav";
import { RetirePageHeader } from "@/components/retirement/retire-ui";

export function DiscoverLanding({ overview }: { overview: boolean }) {
  return (
    <div className="desk-stack" data-invest-discover="landing">
      <InvestToolsNav overview={overview} />
      <RetirePageHeader
        title="Discover"
        description="Search a public company by name or ticker. A rating here summarizes loaded figures. Educational, not advice."
      />
      <DiscoverSearchPanel />
    </div>
  );
}
