"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageLoading } from "@/components/layout/page-loading";
import { EmptyArt } from "@/components/journey/empty-art";
import { RetirementDisclaimer } from "@/components/retirement/retirement-disclaimer";
import {
  RetireDisclosure,
  RetireEmptyState,
  RetirePageHeader,
  RetirePanel,
} from "@/components/retirement/retire-ui";
import { RetirementPlanProjectionsChart } from "@/components/retirement/retirement-plan-projections-chart";
import { RetirementVerdictHero } from "@/components/retirement/retirement-verdict-hero";
import { RetirementWhatIf } from "@/components/retirement/retirement-what-if";
import { Button } from "@/components/ui/button";
import { useBudgetPlans } from "@/contexts/budget-plans-context";
import { usePortfolioPlans } from "@/contexts/portfolio-plans-context";
import { useFxRate } from "@/hooks/use-fx-rate";
import { usePortfolioPrices } from "@/hooks/use-portfolio-prices";
import { useRetirementPlansStorage } from "@/hooks/use-retirement-plans-storage";
import { leftoverPresenceFromBudgetPlans } from "@/lib/invest/leftover";
import { FREEDOM_EMPTY } from "@/lib/journey/empty-states";
import { computeRetirementDashboard } from "@/lib/retirement/dashboard";
import {
  bindFreedomPathPlan,
  bookPresenceFromPortfolio,
  pickFreedomLever,
} from "@/lib/retirement/freedom-path";
import { retirementPlanReady } from "@/lib/retirement/inputs";
import { normalizeRetirementPlan } from "@/lib/retirement/normalize";
import { projectionsForSavedPlan } from "@/lib/retirement/plan-chart";
import {
  compareRetirementScenarios,
  type RetirementScenarioId,
} from "@/lib/retirement/scenarios";
import type { PortfolioHolding } from "@/types/portfolio";
import { createEmptyPlan, type RetirementPlan } from "@/types/retirement";

const EMPTY_HOLDINGS: PortfolioHolding[] = [];

export function RetireHomeContent() {
  const budget = useBudgetPlans();
  const { primaryPortfolio, isLoaded: portfoliosLoaded } = usePortfolioPlans();
  const { plans, isLoaded, updatePlan } = useRetirementPlansStorage();
  const { rates } = useFxRate();
  const { prices } = usePortfolioPrices(
    primaryPortfolio?.holdings ?? EMPTY_HOLDINGS,
  );
  const [preview, setPreview] = useState<RetirementPlan | null>(null);
  const [selectedId, setSelectedId] = useState<RetirementScenarioId | null>(
    null,
  );

  const leftover = useMemo(
    () => leftoverPresenceFromBudgetPlans(budget.plans),
    [budget.plans],
  );
  const book = useMemo(
    () => bookPresenceFromPortfolio(primaryPortfolio),
    [primaryPortfolio],
  );

  const latest = useMemo(
    () => [...plans].sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1))[0],
    [plans],
  );
  const savedPlan = useMemo(
    () => (latest ? normalizeRetirementPlan(latest) : null),
    [latest],
  );
  const latestProjections = useMemo(
    () =>
      savedPlan && retirementPlanReady(savedPlan)
        ? projectionsForSavedPlan(savedPlan)
        : [],
    [savedPlan],
  );

  const basePath = useMemo(() => {
    const assumptions = savedPlan ?? createEmptyPlan("Retire");
    return {
      assumptions: savedPlan,
      path: bindFreedomPathPlan(assumptions, leftover, book, prices, rates),
    };
  }, [savedPlan, leftover, book, prices, rates]);

  const displayed = preview ?? basePath.path;
  const dashboard = useMemo(
    () => computeRetirementDashboard(displayed),
    [displayed],
  );
  const lever = pickFreedomLever(leftover, book, dashboard);

  const whatIfs = useMemo(
    () =>
      basePath.path.assets.length > 0
        ? compareRetirementScenarios(basePath.path, {
            includeBase: false,
            paths: 200,
            seed: 17,
          })
        : [],
    [basePath.path],
  );

  const ready = isLoaded && budget.isLoaded && portfoliosLoaded;
  const inputsMissing =
    leftover.status !== "present" && book.status === "missing";

  return (
    <div className="desk-stack min-w-0 pb-8 md:pb-0">
      <RetirePageHeader
        title="Retire"
        action={
          latest ? (
            <Button
              variant="ghost"
              className="btn-quiet gap-2"
              render={<Link href="/retire/plans" />}
            >
              All plans
              <ArrowRight className="size-4" />
            </Button>
          ) : null
        }
      />
      <RetirementDisclaimer />

      {!ready ? (
        <PageLoading label="Loading Retire…" />
      ) : inputsMissing && !latest ? (
        <RetirePanel data-empty-state="retire">
          <RetireEmptyState
            art={<EmptyArt kind="retire" />}
            title={FREEDOM_EMPTY.title}
            description={FREEDOM_EMPTY.description}
            actions={
              <Button render={<Link href={FREEDOM_EMPTY.leftoverHref} />}>
                {FREEDOM_EMPTY.leftoverLabel}
              </Button>
            }
          />
        </RetirePanel>
      ) : (
        <>
          <RetirementVerdictHero
            dashboard={dashboard}
            currency={displayed.currency}
            rates={rates}
            planName={savedPlan?.name}
            retirementAge={displayed.retirementAge}
            retirementYear={displayed.retirementYear}
            lever={lever}
            assetsLabel="Holdings and Ready to Assign"
            href={savedPlan ? `/retire/plans/${savedPlan.id}` : undefined}
            emptyActions={
              <Button render={<Link href="/retire/plans" />}>Open plans</Button>
            }
          />

          {savedPlan && retirementPlanReady(savedPlan) ? (
            <div className="min-w-0 overflow-x-auto">
              <RetirementPlanProjectionsChart
                projections={latestProjections}
                assets={savedPlan.assets}
                currency={savedPlan.currency}
                rates={rates}
                retirementYear={savedPlan.retirementYear}
              />
            </div>
          ) : null}

          {whatIfs.length > 0 ? (
            <RetireDisclosure title="Try a change" testId="try-a-change">
              <RetirementWhatIf
                comparisons={whatIfs}
                selectedId={selectedId}
                currency={displayed.currency}
                rates={rates}
                dirty={preview != null}
                onSelect={(next, id) => {
                  setSelectedId(id as RetirementScenarioId);
                  setPreview(next);
                }}
                onApply={(next) => {
                  const saved = basePath.assumptions;
                  if (!saved) return;
                  updatePlan(saved.id, () => ({
                    ...saved,
                    annualLifestyleSpending: next.annualLifestyleSpending,
                    retirementAge: next.retirementAge,
                    retirementYear: next.retirementYear,
                    annualContribution: 0,
                  }));
                  setPreview(null);
                  setSelectedId(null);
                }}
                onReset={() => {
                  setPreview(null);
                  setSelectedId(null);
                }}
              />
            </RetireDisclosure>
          ) : null}
        </>
      )}
    </div>
  );
}
