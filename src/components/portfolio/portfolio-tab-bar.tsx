"use client";

import Link from "next/link";
import {
  portfolioTabHref,
  type PortfolioTab,
} from "@/lib/chrome/nav";
import { cn } from "@/lib/utils";

const TABS: { id: PortfolioTab; title: string }[] = [
  { id: "holdings", title: "Holdings" },
  { id: "options", title: "Options" },
];

/** Holdings | Options. The active tab is the URL, so refresh and links keep it. */
export function PortfolioTabBar({
  active,
  portfolioId,
}: {
  active: PortfolioTab;
  portfolioId?: string;
}) {
  return (
    <nav aria-label="Portfolio" className="segmented w-fit" data-portfolio-tabs="true">
      {TABS.map((item) => {
        const isActive = item.id === active;
        return (
          <Link
            key={item.id}
            href={portfolioTabHref(item.id, portfolioId)}
            className={cn("segmented-item", isActive && "text-foreground")}
            data-active={isActive ? "true" : "false"}
            data-portfolio-tab={item.id}
            aria-current={isActive ? "page" : undefined}
          >
            {item.title}
          </Link>
        );
      })}
    </nav>
  );
}
