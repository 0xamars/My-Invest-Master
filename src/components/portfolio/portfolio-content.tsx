"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { AlertCircle, Plus, RefreshCw, Star } from "lucide-react";
import {
  AddTransactionButton,
  AddTransactionDialog,
} from "@/components/portfolio/add-transaction-dialog";
import { DeleteHoldingDialog } from "@/components/portfolio/delete-holding-dialog";
import { EditHoldingDialog } from "@/components/portfolio/edit-holding-dialog";
import { CurrencyToggle } from "@/components/portfolio/currency-toggle";
import { LeveragePanel } from "@/components/portfolio/leverage-panel";
import { PortfolioOverviewTable } from "@/components/portfolio/portfolio-overview-table";
import { PortfolioTable } from "@/components/portfolio/portfolio-table";
import { InvestRiskChip, LeverageUtilChip } from "@/components/invest/risk-chip";
import { TargetMixPanel } from "@/components/invest/target-mix-panel";
import { FreeResourceOpenGuard } from "@/components/plans/free-resource-open-guard";
import { PortfolioAllocationChart } from "@/components/analytics/portfolio-allocation-chart";
import { PageLoading } from "@/components/layout/page-loading";
import { PillarBackLink } from "@/components/layout/pillar-back-link";
import { PortfolioOptionsScreen } from "@/components/portfolio/portfolio-options-screen";
import { PortfolioTabBar } from "@/components/portfolio/portfolio-tab-bar";
import { InlineTitle } from "@/components/ui/inline-title";
import {
  RetireEmptyState,
  RetireMoney,
  RetirePageHeader,
  RetirePanel,
} from "@/components/retirement/retire-ui";
import { Button } from "@/components/ui/button";
import { usePortfolioPlans } from "@/contexts/portfolio-plans-context";
import { useBelowHigh } from "@/hooks/use-below-high";
import { useDisplayCurrency } from "@/hooks/use-display-currency";
import { useFeatureFlag } from "@/hooks/use-feature-flag";
import { useFxRate } from "@/hooks/use-fx-rate";
import { usePortfolioPrices } from "@/hooks/use-portfolio-prices";
import { useMoneyProfile } from "@/hooks/use-money-profile";
import { useUserPlan } from "@/hooks/use-user-preferences";
import { explainAddHoldingFields } from "@/lib/journey/density";
import {
  enrichHoldings,
  getPortfolioTotals,
} from "@/lib/portfolio/calculations";
import { buildInvestmentCheckup } from "@/lib/portfolio/checkup";
import { getPortfolioDayChange } from "@/lib/portfolio/day-change";
import {
  cashValueFromHoldings,
  leverageUtilizationFromPortfolio,
} from "@/lib/portfolio/leverage";
import { canOpenPortfolioOnPlan } from "@/lib/plans/free-access";
import { isArchivedHolding, isHoldingVisible } from "@/lib/portfolio/transactions";
import { formatDisplayMoney, formatPercent } from "@/lib/portfolio/format";
import {
  INVEST_OPTIONS_PATH,
  INVEST_PATH,
  INVEST_PORTFOLIO_PATH,
  type PortfolioTab,
} from "@/lib/chrome/nav";
import { cn } from "@/lib/utils";
import type { PortfolioHolding } from "@/types/portfolio";

export function PortfolioContent({
  tab = "holdings",
}: {
  tab?: PortfolioTab;
}) {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const portfolioId = params.id;

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingHolding, setEditingHolding] = useState<PortfolioHolding | null>(
    null,
  );
  const [deletingHolding, setDeletingHolding] =
    useState<PortfolioHolding | null>(null);
  const [expandedHoldingId, setExpandedHoldingId] = useState<string | null>(
    null,
  );

  const {
    portfolios,
    holdings,
    addTransaction,
    updateHolding,
    removeHolding,
    updateTargetAllocation,
    updateLeverage,
    isLoaded,
    syncError,
    hasLegacyPortfolioBackup,
    reloadFromCloud,
    activePortfolio,
    setActivePortfolioId,
    renamePortfolio,
  } = usePortfolioPlans();
  const overview = useFeatureFlag("home_overview_v2") === true;
  const { plan, isLoaded: isPlanLoaded } = useUserPlan();
  const { profile } = useMoneyProfile();
  const explainFields = explainAddHoldingFields(profile);

  const { currency, setCurrency, isLoaded: isCurrencyLoaded } =
    useDisplayCurrency();
  const { rates, isLoading: isFxLoading, error: fxError } = useFxRate();
  const {
    prices,
    changes,
    isLoading,
    isRefreshing,
    loadingSymbols,
    lastUpdated,
    error,
    refetch,
  } = usePortfolioPrices(holdings);
  const stockSymbols = useMemo(
    () =>
      holdings
        .filter((holding) => holding.type === "stock")
        .map((holding) => holding.symbol),
    [holdings],
  );
  const belowHighBySymbol = useBelowHigh(stockSymbols, overview);

  const targetPortfolio = portfolios.find(
    (portfolio) => portfolio.id === portfolioId,
  );
  const canOpen =
    Boolean(targetPortfolio) &&
    canOpenPortfolioOnPlan(plan, targetPortfolio);

  useEffect(() => {
    if (!isLoaded || !portfolioId) return;

    const portfolio = portfolios.find((item) => item.id === portfolioId);
    if (!portfolio) {
      router.replace(tab === "options" ? INVEST_OPTIONS_PATH : INVEST_PORTFOLIO_PATH);
      return;
    }

    if (!isPlanLoaded) return;
    if (!canOpenPortfolioOnPlan(plan, portfolio)) return;

    setActivePortfolioId(portfolioId);
  }, [
    isLoaded,
    isPlanLoaded,
    plan,
    portfolioId,
    portfolios,
    router,
    setActivePortfolioId,
    tab,
  ]);

  const visibleHoldings = useMemo(
    () => holdings.filter(isHoldingVisible),
    [holdings],
  );

  const archivedHoldings = useMemo(
    () => holdings.filter(isArchivedHolding),
    [holdings],
  );

  const enrichedHoldings = useMemo(
    () => enrichHoldings(visibleHoldings, prices, loadingSymbols, rates),
    [visibleHoldings, prices, loadingSymbols, rates],
  );

  const totals = useMemo(
    () => getPortfolioTotals(enrichedHoldings),
    [enrichedHoldings],
  );

  const enrichedArchived = useMemo(
    () => enrichHoldings(archivedHoldings, prices, loadingSymbols, rates),
    [archivedHoldings, prices, loadingSymbols, rates],
  );

  const checkup = useMemo(
    () =>
      buildInvestmentCheckup(enrichedHoldings, totals, {
        storedTargets: activePortfolio?.targetAllocation,
        portfolioHref: `${INVEST_PORTFOLIO_PATH}/${portfolioId}`,
      }),
    [enrichedHoldings, totals, activePortfolio?.targetAllocation, portfolioId],
  );

  const dayChange = getPortfolioDayChange(
    enrichedHoldings,
    changes,
    totals.currentValue,
  );

  const cashValue = cashValueFromHoldings(enrichedHoldings);
  const leverageUtil = leverageUtilizationFromPortfolio(
    activePortfolio?.leverage,
    cashValue,
  );

  const showEmptyHint =
    isLoaded &&
    visibleHoldings.length === 0 &&
    archivedHoldings.length === 0 &&
    !hasLegacyPortfolioBackup;

  const showLegacyRestoreHint =
    isLoaded &&
    visibleHoldings.length === 0 &&
    archivedHoldings.length === 0 &&
    hasLegacyPortfolioBackup;

  const isActiveReady = activePortfolio?.id === portfolioId;

  if (!isLoaded || !isPlanLoaded) {
    return <PageLoading label="Loading Invest" layout="cards" />;
  }

  return (
    <FreeResourceOpenGuard
      resource="portfolio"
      isResourceLoaded={isLoaded && isPlanLoaded}
      canOpen={canOpen}
      listHref={INVEST_PORTFOLIO_PATH}
      listLabel="Back to Invest"
    >
      {!isCurrencyLoaded || !isActiveReady || !activePortfolio ? (
        <PageLoading label="Loading Invest" layout="cards" />
      ) : tab === "options" ? (
        <PortfolioOptionsScreen portfolioId={portfolioId} />
      ) : (
        <div className="flex flex-1 flex-col gap-3" data-portfolio-tab="holdings">
          <PillarBackLink href={INVEST_PATH} label="Invest" current="Portfolio" />
          <PortfolioTabBar active="holdings" portfolioId={portfolioId} />
          <RetirePageHeader
            title={
              <InlineTitle
                value={activePortfolio.name}
                onCommit={(next) => renamePortfolio(portfolioId, next)}
                ariaLabel="Portfolio name"
              />
            }
            titleAddon={
              <CurrencyToggle
                compact
                currency={currency}
                onChange={setCurrency}
                rates={rates}
                isLoading={isFxLoading}
                error={fxError}
              />
            }
            description={
              isLoading
                ? "Fetching live prices…"
                : lastUpdated
                  ? `Your portfolio — holdings, mix, and the leverage numbers you typed. Updated ${lastUpdated.toLocaleTimeString()}${isRefreshing ? " · refreshing" : ""}.`
                  : "Holdings, concentration, target mix, and leverage you type from the broker. This page does not place trades."
            }
            action={
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  className="size-10 rounded-[var(--radius)] border-border bg-muted"
                  onClick={() => refetch()}
                  disabled={isLoading}
                  aria-label="Refresh prices"
                  title="Refresh prices"
                >
                  <RefreshCw
                    className={cn("size-4", isRefreshing && "animate-spin")}
                  />
                </Button>
                <AddTransactionButton onClick={() => setDialogOpen(true)} />
              </div>
            }
          />

          {activePortfolio.isPrimary ? (
            <span className="inline-flex w-fit items-center gap-1 rounded-md border border-primary/25 bg-primary/10 px-1.5 py-0.5 text-[0.7rem] font-medium text-primary">
              <Star className="size-3 fill-primary" />
              Primary portfolio
            </span>
          ) : (
            <p className="text-xs text-muted-foreground">
              Viewing this portfolio — Primary is the checkup default.
            </p>
          )}

          {showLegacyRestoreHint ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/5 px-4 py-3.5 text-sm">
              <div className="flex items-start gap-3">
                <AlertCircle className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <p>
                  A browser backup of holdings was found and is not in this
                  portfolio yet. Restore uploads it into your cloud portfolios
                  (only when cloud holdings are empty).
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void reloadFromCloud()}
              >
                Restore to cloud
              </Button>
            </div>
          ) : null}

          {(syncError || error || fxError) && (
            <div
              className={cn(
                "flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm",
                syncError || error
                  ? "border border-destructive/25 bg-destructive/5 text-destructive"
                  : "border border-amber-500/30 bg-amber-500/5 text-amber-800 dark:text-amber-200",
              )}
            >
              <AlertCircle className="size-4 shrink-0" />
              {syncError ?? error ?? fxError}
            </div>
          )}

          {showEmptyHint ? (
            <RetirePanel>
              <RetireEmptyState
                icon={<Plus className="size-5" />}
                title="No holdings yet"
                description="Add a stock, crypto, cash, or custom asset to start your portfolio. Buy and sell stay on this page."
                actions={
                  <AddTransactionButton onClick={() => setDialogOpen(true)} />
                }
              />
            </RetirePanel>
          ) : (
            <>
            <BookHero
              checkup={checkup}
              dayChange={dayChange}
              leverageUtil={leverageUtil}
              currency={currency}
              rates={rates}
              isLoading={totals.hasLoadingPrices || isLoading}
            />
            <PortfolioAllocationChart
              holdings={enrichedHoldings}
              currency={currency}
              rates={rates}
              compact
            />
            </>
          )}

          <LeveragePanel
            leverage={activePortfolio.leverage}
            cashValue={cashValue}
            currency={currency}
            rates={rates}
            onSave={(next) => updateLeverage(portfolioId, next)}
          />

          {!showEmptyHint ? (
            <RetirePanel className="holdings-scroll">
              <div className="border-b border-border/60 px-5 py-4">
                <h2 className="text-sm font-semibold">Holdings</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Weight is % of this portfolio. 10%+ is a note, 25%+ is a flag.
                  Expand a name for facts.
                </p>
              </div>
              <div className="px-2 pb-2 sm:px-3 sm:pb-3">
                {overview ? (
                  <PortfolioOverviewTable
                    holdings={enrichedHoldings}
                    isLoading={isLoading}
                    currency={currency}
                    rates={rates}
                    expandedHoldingId={expandedHoldingId}
                    dayChanges={changes}
                    belowHighBySymbol={belowHighBySymbol}
                    onToggleExpand={(holding) =>
                      setExpandedHoldingId((current) =>
                        current === holding.id ? null : holding.id,
                      )
                    }
                    onEdit={(holding) => setEditingHolding(holding)}
                    onDelete={(holding) => setDeletingHolding(holding)}
                    onAdd={() => setDialogOpen(true)}
                  />
                ) : (
                  <PortfolioTable
                    holdings={enrichedHoldings}
                    isLoading={isLoading}
                    currency={currency}
                    rates={rates}
                    expandedHoldingId={expandedHoldingId}
                    dayChanges={changes}
                    onToggleExpand={(holding) =>
                      setExpandedHoldingId((current) =>
                        current === holding.id ? null : holding.id,
                      )
                    }
                    onEdit={(holding) => setEditingHolding(holding)}
                    onDelete={(holding) => setDeletingHolding(holding)}
                    onAdd={() => setDialogOpen(true)}
                  />
                )}
              </div>
            </RetirePanel>
          ) : null}

          {enrichedArchived.length > 0 ? (
            <RetirePanel>
              <div className="border-b border-border/60 px-5 py-4">
                <h2 className="text-sm font-semibold">Closed positions</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Zero quantity — kept for the buy/sell ledger.
                </p>
              </div>
              <div className="px-2 pb-2 sm:px-3 sm:pb-3">
                {overview ? (
                  <PortfolioOverviewTable
                    holdings={enrichedArchived}
                    currency={currency}
                    rates={rates}
                    expandedHoldingId={expandedHoldingId}
                    dayChanges={changes}
                    belowHighBySymbol={belowHighBySymbol}
                    onToggleExpand={(holding) =>
                      setExpandedHoldingId((current) =>
                        current === holding.id ? null : holding.id,
                      )
                    }
                    onEdit={(holding) => setEditingHolding(holding)}
                    onDelete={(holding) => setDeletingHolding(holding)}
                  />
                ) : (
                  <PortfolioTable
                    holdings={enrichedArchived}
                    currency={currency}
                    rates={rates}
                    expandedHoldingId={expandedHoldingId}
                    dayChanges={changes}
                    onToggleExpand={(holding) =>
                      setExpandedHoldingId((current) =>
                        current === holding.id ? null : holding.id,
                      )
                    }
                    onEdit={(holding) => setEditingHolding(holding)}
                    onDelete={(holding) => setDeletingHolding(holding)}
                  />
                )}
              </div>
            </RetirePanel>
          ) : null}

          {enrichedHoldings.length > 0 ? (
            <TargetMixPanel
              checkup={checkup}
              currency={currency}
              rates={rates}
              portfolioId={portfolioId}
              storedTargets={activePortfolio.targetAllocation}
              onSave={updateTargetAllocation}
            />
          ) : null}

          <AddTransactionDialog
            open={dialogOpen}
            onOpenChange={setDialogOpen}
            onAdd={addTransaction}
            holdings={holdings}
            explainFields={explainFields}
          />

          <EditHoldingDialog
            showTarget={overview}
            holding={editingHolding}
            open={editingHolding !== null}
            onOpenChange={(open) => {
              if (!open) setEditingHolding(null);
            }}
            onSave={updateHolding}
          />

          <DeleteHoldingDialog
            holding={deletingHolding}
            open={deletingHolding !== null}
            onOpenChange={(open) => {
              if (!open) setDeletingHolding(null);
            }}
            onConfirm={removeHolding}
          />
        </div>
      )}
    </FreeResourceOpenGuard>
  );
}

function BookHero({
  checkup,
  dayChange,
  leverageUtil,
  currency,
  rates,
  isLoading,
}: {
  checkup: ReturnType<typeof buildInvestmentCheckup>;
  dayChange: ReturnType<typeof getPortfolioDayChange>;
  leverageUtil: ReturnType<typeof leverageUtilizationFromPortfolio>;
  currency: Parameters<typeof formatDisplayMoney>[1];
  rates: Parameters<typeof formatDisplayMoney>[2];
  isLoading: boolean;
}) {
  const money = (value: number) => formatDisplayMoney(value, currency, rates);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      <section className="budget-panel px-6 py-6">
        <div className="flex flex-wrap items-center gap-4">
          <InvestRiskChip chip={checkup.riskChip} />
          <LeverageUtilChip
            flag={leverageUtil.flag}
            percent={leverageUtil.utilizationPercent}
          />
        </div>
        <p className="money-hero mt-6">
          {isLoading ? "…" : money(checkup.totalValue)}
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          Book value · {currency}
        </p>
      </section>

      <RetirePanel className="grid grid-cols-1 divide-y divide-border/60">
        <Metric
          label="Day change"
          value={
            !dayChange
              ? "—"
              : `${dayChange.change >= 0 ? "+" : "−"}${money(Math.abs(dayChange.change))}`
          }
          hint={dayChange ? formatPercent(dayChange.changePercent) : undefined}
          tone={!dayChange ? "neutral" : dayChange.change >= 0 ? "in" : "danger"}
        />
        <Metric
          label="Cost-basis P/L"
          value={
            isLoading
              ? "…"
              : `${checkup.profitLoss >= 0 ? "+" : "−"}${money(Math.abs(checkup.profitLoss))}`
          }
          hint={formatPercent(checkup.profitLossPercent)}
          tone={checkup.profitLoss >= 0 ? "in" : "danger"}
        />
      </RetirePanel>
    </div>
  );
}

function Metric({
  label,
  value,
  hint,
  tone = "neutral",
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "in" | "out" | "danger" | "neutral";
}) {
  return (
    <div className="flex flex-col justify-center px-5 py-4">
      <p className="budget-metric-label">{label}</p>
      <p className="budget-metric-value mt-1.5">
        <RetireMoney value={value} tone={tone} />
      </p>
      {hint ? (
        <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}
