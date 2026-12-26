"use client";

import { useCallback, useDeferredValue, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  Copy,
  Loader2,
  RefreshCw,
} from "lucide-react";
import {
  AddRetirementAssetButton,
  AddRetirementAssetDialog,
} from "@/components/retirement/add-retirement-asset-dialog";
import { CreateRetirementFromPortfolioDialog } from "@/components/retirement/create-retirement-from-portfolio-dialog";
import { RetirementDisclaimer } from "@/components/retirement/retirement-disclaimer";
import { RetireDisclosure } from "@/components/retirement/retire-ui";
import { RetirementIncomeStreams } from "@/components/retirement/retirement-income-streams";
import { RetirementSurvivorPanel } from "@/components/retirement/retirement-survivor-panel";
import {
  RetirementMonteCarloMethod,
  RetirementMonteCarloPanel,
} from "@/components/retirement/retirement-monte-carlo-panel";
import { RetirementPlanAssetsTable } from "@/components/retirement/retirement-plan-assets-table";
import { RetirementPlanLevers } from "@/components/retirement/retirement-plan-levers";
import { RetirementPlanProjectionsChart } from "@/components/retirement/retirement-plan-projections-chart";
import { RetirementPlanProjectionsTable } from "@/components/retirement/retirement-plan-projections-table";
import { RetirementWithdrawalOrder } from "@/components/retirement/retirement-withdrawal-order";
import { RetirementVerdictHero } from "@/components/retirement/retirement-verdict-hero";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { InlineTitle } from "@/components/ui/inline-title";
import { FreeResourceOpenGuard } from "@/components/plans/free-resource-open-guard";
import { usePortfolioPlans } from "@/contexts/portfolio-plans-context";
import { useFxRate } from "@/hooks/use-fx-rate";
import { useRetirementPlanPrices } from "@/hooks/use-retirement-plan-prices";
import { useRetirementPlansStorage } from "@/hooks/use-retirement-plans-storage";
import { useUserPlan } from "@/hooks/use-user-preferences";
import { canOpenRetirementPlanOnPlan } from "@/lib/plans/free-access";
import { computeRetirementDashboard } from "@/lib/retirement/dashboard";
import {
  missingRetirementInputs,
  retirementInputPrompt,
  retirementPlanReady,
} from "@/lib/retirement/inputs";
import { runRetirementMonteCarlo } from "@/lib/retirement/monte-carlo";
import {
  CA_TAX_LIMITATIONS,
  CA_TAX_SOURCES,
} from "@/lib/retirement/tax-ca";
import { normalizeRetirementPlan } from "@/lib/retirement/normalize";
import { isHoldingVisible } from "@/lib/portfolio/transactions";
import { projectionsForSavedPlan } from "@/lib/retirement/plan-chart";
import { nominalTargetNestEgg } from "@/lib/retirement/target";
import { cn } from "@/lib/utils";
import {
  personLabel,
  type RetirementPlan,
  type RetirementPlanAsset,
} from "@/types/retirement";
import { isLivePricedAsset } from "@/types/portfolio";

interface RetirementPlanEditorContentProps {
  planId: string;
}

export function RetirementPlanEditorContent({
  planId,
}: RetirementPlanEditorContentProps) {
  const { getPlan, updatePlan, plans, isLoaded, syncError } =
    useRetirementPlansStorage();
  const { plan: userPlan, isLoaded: isPlanLoaded } = useUserPlan();
  const plan = getPlan(planId);
  const canOpen = canOpenRetirementPlanOnPlan(userPlan, plans, planId);
  const { rates, error: fxError } = useFxRate();
  const {
    portfolios,
    activePortfolioId,
    primaryPortfolio,
    isLoaded: portfoliosLoaded,
  } = usePortfolioPlans();

  const [addAssetOpen, setAddAssetOpen] = useState(false);
  const [refreshOpen, setRefreshOpen] = useState(false);
  const [isRefreshingPortfolio, setIsRefreshingPortfolio] = useState(false);
  const [localPlan, setLocalPlan] = useState<RetirementPlan | null>(null);

  useEffect(() => {
    if (plan) {
      setLocalPlan(normalizeRetirementPlan(plan));
    }
  }, [plan]);

  const workingPlan = localPlan ?? (plan ? normalizeRetirementPlan(plan) : null);
  const assets = workingPlan?.assets ?? [];
  const currency = workingPlan?.currency ?? "CAD";

  const {
    prices,
    isRefreshing,
    loadingSymbols,
    lastUpdated,
    error: pricesError,
    refetch,
  } = useRetirementPlanPrices(assets);

  const inputGaps = workingPlan ? missingRetirementInputs(workingPlan) : [];
  const readyPlan =
    workingPlan && retirementPlanReady(workingPlan) ? workingPlan : null;
  const inputPrompt = retirementInputPrompt(inputGaps);

  const projections = useMemo(
    () => (readyPlan ? projectionsForSavedPlan(readyPlan) : []),
    [readyPlan],
  );

  const deferredPlan = useDeferredValue(workingPlan);
  const monteCarlo = useMemo(() => {
    if (!deferredPlan || !retirementPlanReady(deferredPlan)) return null;
    if (deferredPlan.assets.length === 0) return null;
    return runRetirementMonteCarlo(deferredPlan, { paths: 750, seed: 17 });
  }, [deferredPlan]);

  const dashboard = useMemo(
    () =>
      workingPlan
        ? computeRetirementDashboard(workingPlan, {
            projections,
            monteCarlo,
          })
        : null,
    [workingPlan, projections, monteCarlo],
  );

  const targetNominal = readyPlan
    ? nominalTargetNestEgg(
        readyPlan.annualLifestyleSpending,
        readyPlan.withdrawalRate,
        readyPlan.inflationRate,
        Math.max(0, readyPlan.retirementAge - readyPlan.currentAge),
      )
    : 0;

  const persistPlan = useCallback(
    (next: RetirementPlan) => {
      const normalized = normalizeRetirementPlan(next);
      setLocalPlan(normalized);
      updatePlan(planId, () => normalized);
    },
    [planId, updatePlan],
  );

  const handleUpdateAsset = useCallback(
    (
      id: string,
      patch: Partial<
        Pick<
          RetirementPlanAsset,
          | "unitPrice"
          | "quantity"
          | "expectedCagr"
          | "accountKind"
          | "owner"
          | "annualContribution"
        >
      >,
    ) => {
      if (!workingPlan) return;
      persistPlan({
        ...workingPlan,
        assets: workingPlan.assets.map((asset) =>
          asset.id === id ? { ...asset, ...patch } : asset,
        ),
      });
    },
    [workingPlan, persistPlan],
  );

  const handleDeleteAsset = useCallback(
    (id: string) => {
      if (!workingPlan) return;
      persistPlan({
        ...workingPlan,
        assets: workingPlan.assets.filter((asset) => asset.id !== id),
      });
    },
    [workingPlan, persistPlan],
  );

  const handleAddAsset = useCallback(
    (asset: RetirementPlanAsset) => {
      if (!workingPlan) return;
      persistPlan({
        ...workingPlan,
        assets: [...workingPlan.assets, asset],
      });
    },
    [workingPlan, persistPlan],
  );

  const handleFetchPrices = useCallback(() => {
    void refetch();
  }, [refetch]);

  useEffect(() => {
    if (!workingPlan || Object.keys(prices).length === 0) return;

    let changed = false;
    const nextAssets = workingPlan.assets.map((asset) => {
      if (!isLivePricedAsset(asset.type)) return asset;
      const live = prices[asset.symbol];
      if (live === undefined || live === asset.unitPrice) return asset;
      changed = true;
      return { ...asset, unitPrice: live };
    });

    if (changed) {
      persistPlan({ ...workingPlan, assets: nextAssets });
    }
  }, [prices, workingPlan, persistPlan]);

  const portfoliosWithHoldings = portfolios.filter((portfolio) =>
    portfolio.holdings.some(isHoldingVisible),
  );

  if (!isLoaded || !isPlanLoaded) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 py-24 text-sm text-muted-foreground">
        <div className="flex items-center">
          <Loader2 className="mr-2 size-4 animate-spin" />
          Loading plan…
        </div>
        <RetirementDisclaimer />
      </div>
    );
  }

  if (!workingPlan || !dashboard) {
    return (
      <Card className="mx-auto max-w-lg">
        <CardHeader>
          <CardTitle>Plan not found</CardTitle>
          <CardDescription>
            This Retire plan may have been deleted or you don&apos;t have
            access to it.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Button variant="outline" render={<Link href="/retire" />}>
            Back to Retire
          </Button>
          <RetirementDisclaimer />
        </CardContent>
      </Card>
    );
  }

  return (
    <FreeResourceOpenGuard
      resource="retirement"
      isResourceLoaded={isLoaded && isPlanLoaded}
      canOpen={canOpen}
      listHref="/retire"
      listLabel="Back to Retire"
    >
      <div className="flex flex-1 flex-col gap-5 pb-8 md:pb-0">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-3">
            <Button
              variant="ghost"
              size="sm"
              className="-ml-2 gap-1.5 text-muted-foreground"
              render={<Link href="/retire" />}
            >
              <ArrowLeft className="size-4" />
              Back to Retire
            </Button>
            <InlineTitle
              value={workingPlan.name}
              onCommit={(next) => persistPlan({ ...workingPlan, name: next })}
              ariaLabel="Retire plan name"
            />
            <RetirementDisclaimer />
          </div>
        </div>

        {(syncError || pricesError || fxError) && (
          <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            <AlertCircle className="size-4 shrink-0" />
            {syncError ?? pricesError ?? fxError}
          </div>
        )}

        <RetirementVerdictHero
          dashboard={dashboard}
          currency={currency}
          rates={rates}
          planName={workingPlan.name}
          retirementAge={workingPlan.retirementAge}
          retirementYear={workingPlan.retirementYear}
          leverSentence={
            dashboard.verdict === "behind" || dashboard.freedomYear == null
              ? "Spend less to pull the date closer, or save more."
              : "Stay with this plan, or spend less to pull the date closer."
          }
          assetsLabel="Plan assets"
          emptyTitle="This plan has no assets yet"
          emptyDescription="Add a holding in Edit plan. The chart and date follow what you save."
          emptyActions={
            <Button render={<Link href="/invest" />}>Open Invest</Button>
          }
        />

        <RetirementPlanProjectionsChart
          projections={projections}
          assets={workingPlan.assets}
          currency={currency}
          rates={rates}
          retirementYear={workingPlan.retirementYear}
          percentiles={monteCarlo?.percentiles}
          targetNominal={targetNominal}
          emptyMessage={inputPrompt?.title}
        />

        <RetireDisclosure
          title="Edit plan"
          testId="edit-plan"
          defaultOpen={inputGaps.length > 0 || assets.length === 0}
        >
        <RetirementPlanLevers
          plan={workingPlan}
          rates={rates}
          onChange={persistPlan}
        />
        <RetirementIncomeStreams
          streams={workingPlan.incomeStreams}
          currency={currency}
          rates={rates}
          hasSpouse={Boolean(workingPlan.spouse)}
          ownerLabels={{
            person1: personLabel(workingPlan, "person1"),
            person2: personLabel(workingPlan, "person2"),
          }}
          onChange={(incomeStreams) =>
            persistPlan({ ...workingPlan, incomeStreams })
          }
        />

        <Card className="surface-card gap-0 py-0 shadow-none">
          <CardHeader className="flex flex-col gap-4 border-b border-border/60 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-base font-semibold">
                Assets
              </CardTitle>
              <CardDescription>
                {lastUpdated
                  ? `Prices updated ${lastUpdated.toLocaleTimeString()}`
                  : "RRSP, TFSA, non-registered, or cash."}
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              <AddRetirementAssetButton onClick={() => setAddAssetOpen(true)} />
              <Button
                variant="outline"
                className="gap-2"
                onClick={() => setRefreshOpen(true)}
                disabled={!portfoliosLoaded || portfoliosWithHoldings.length === 0}
              >
                <Copy className="size-4" />
                Refresh from portfolio
              </Button>
              <Button
                variant="outline"
                className="gap-2"
                onClick={handleFetchPrices}
                disabled={isRefreshing}
              >
                <RefreshCw
                  className={cn("size-4", isRefreshing && "animate-spin")}
                />
                Fetch latest prices
              </Button>
            </div>
          </CardHeader>
          <CardContent className="px-4 py-4 sm:px-6">
            <RetirementPlanAssetsTable
              assets={assets}
              currency={currency}
              rates={rates}
              loadingSymbols={loadingSymbols}
              hasSpouse={Boolean(workingPlan.spouse)}
              ownerLabels={{
                person1: personLabel(workingPlan, "person1"),
                person2: personLabel(workingPlan, "person2"),
              }}
              ownerAges={{
                person1: workingPlan.currentAge,
                person2: workingPlan.spouse?.currentAge ?? null,
              }}
              onUpdateAsset={handleUpdateAsset}
              onDeleteAsset={handleDeleteAsset}
            />
          </CardContent>
        </Card>
        </RetireDisclosure>

        <RetirementWithdrawalOrder
          plan={workingPlan}
          currency={currency}
          rates={rates}
          currentYear={new Date().getFullYear()}
          onChange={persistPlan}
        />

        <RetireDisclosure title="Details" testId="retire-details">
          <RetirementMonteCarloPanel
            plan={workingPlan}
            result={monteCarlo}
            currency={currency}
            rates={rates}
            onApply={(next) =>
              persistPlan({
                ...workingPlan,
                annualLifestyleSpending: next.annualLifestyleSpending,
                retirementAge: next.retirementAge,
                retirementYear: next.retirementYear,
                planEndAge: next.planEndAge,
                annualContribution: next.annualContribution,
              })
            }
          />
          {workingPlan.spouse ? (
            <RetirementSurvivorPanel
              plan={workingPlan}
              currency={currency}
              rates={rates}
              currentYear={new Date().getFullYear()}
            />
          ) : null}
          <div className="overflow-x-auto">
            <RetirementPlanProjectionsTable
              projections={projections}
              assets={workingPlan.assets}
              currency={currency}
              rates={rates}
              retirementYear={workingPlan.retirementYear}
              emptyMessage={inputPrompt?.title}
              personLabels={{
                person1: personLabel(workingPlan, "person1"),
                person2: personLabel(workingPlan, "person2"),
              }}
            />
          </div>
          <RetirementMonteCarloMethod plan={workingPlan} result={monteCarlo} />
          <ul className="type-small space-y-1.5 leading-relaxed text-muted-foreground">
            {CA_TAX_LIMITATIONS.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <ul className="space-y-1 text-xs text-muted-foreground">
            {CA_TAX_SOURCES.map((source) => (
              <li key={source.url}>
                <a
                  href={source.url}
                  target="_blank"
                  rel="noreferrer"
                  className="underline-offset-4 hover:underline"
                >
                  {source.label}
                </a>
              </li>
            ))}
          </ul>
        </RetireDisclosure>

        <AddRetirementAssetDialog
          open={addAssetOpen}
          onOpenChange={setAddAssetOpen}
          onAdd={handleAddAsset}
          existingSymbols={assets.map((asset) => asset.symbol)}
          currency={currency}
          rates={rates}
          hasSpouse={Boolean(workingPlan.spouse)}
          ownerLabels={{
            person1: personLabel(workingPlan, "person1"),
            person2: personLabel(workingPlan, "person2"),
          }}
        />
        <CreateRetirementFromPortfolioDialog
          open={refreshOpen}
          onOpenChange={setRefreshOpen}
          mode={assets.length === 0 ? "create" : "refresh"}
          existingAssets={assets}
          portfolios={portfoliosWithHoldings}
          defaultPortfolioId={primaryPortfolio?.id ?? activePortfolioId}
          isSubmitting={isRefreshingPortfolio}
          onConfirm={async ({ assets: nextAssets }) => {
            setIsRefreshingPortfolio(true);
            try {
              persistPlan({ ...workingPlan, assets: nextAssets });
              setRefreshOpen(false);
            } finally {
              setIsRefreshingPortfolio(false);
            }
          }}
        />
      </div>
    </FreeResourceOpenGuard>
  );
}
