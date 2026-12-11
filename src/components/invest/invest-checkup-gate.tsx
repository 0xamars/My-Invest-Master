"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { InvestCheckupContent } from "@/components/invest/invest-home-content";
import { PageLoading } from "@/components/layout/page-loading";
import { useFeatureFlag } from "@/hooks/use-feature-flag";
import { INVEST_PATH } from "@/lib/chrome/nav";

/**
 * The book and ticker search. Accounts without Home overview stay on /invest,
 * so this address sends them back there.
 */
export function InvestCheckupGate() {
  const overview = useFeatureFlag("home_overview_v2");
  const router = useRouter();

  useEffect(() => {
    if (overview === false) router.replace(INVEST_PATH);
  }, [overview, router]);

  if (overview !== true) {
    return <PageLoading label="Loading Invest" layout="cards" />;
  }

  return <InvestCheckupContent />;
}
