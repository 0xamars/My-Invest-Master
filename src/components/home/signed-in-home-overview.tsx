"use client";

import { useMemo } from "react";
import Link from "next/link";
import { HomeChecklist } from "@/components/home/home-checklist";
import { buttonVariants } from "@/components/ui/button";
import { useDisplayCurrency } from "@/hooks/use-display-currency";
import { useFxRate } from "@/hooks/use-fx-rate";
import { usePortfolioPrices } from "@/hooks/use-portfolio-prices";
import { budgetPurposeTotals } from "@/lib/budget/group-purpose";
import { formatBudgetMoney, formatBudgetMoneySigned } from "@/lib/budget/format";
import { investPortfolioPath, RETIRE_PATH } from "@/lib/chrome/nav";
import type { HomeChecklistItem } from "@/lib/journey/home-checklist";
import {
  homeInvestFigures,
  homeRetireOverview,
} from "@/lib/journey/signed-in-home";
import { enrichHoldings } from "@/lib/portfolio/calculations";
import { formatDisplayMoney, formatPercent } from "@/lib/portfolio/format";
import { isHoldingVisible } from "@/lib/portfolio/transactions";
import { cn } from "@/lib/utils";
import type { BudgetCurrency, BudgetPlan } from "@/types/budget";
import type { UserPortfolio } from "@/types/portfolio";
import type { RetirementPlan } from "@/types/retirement";

function budgetMoney(value: number, currency: BudgetCurrency): string {
  if (value < 0) return formatBudgetMoneySigned(value, currency);
  return formatBudgetMoney(value, currency);
}

function Figure({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="min-w-0">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 break-words text-xl font-semibold tracking-tight tabular-nums text-foreground">
        {value}
      </p>
    </div>
  );
}

export function SignedInHomeOverview({
  selectedBudgetPlan,
  primaryPortfolio,
  checklist,
  latestRetire,
}: {
  selectedBudgetPlan: BudgetPlan | null;
  primaryPortfolio: UserPortfolio | null;
  checklist: HomeChecklistItem[] | null;
  latestRetire: RetirementPlan | null;
}) {
  const { currency } = useDisplayCurrency();
  const { rates } = useFxRate();
  const visibleHoldings = useMemo(
    () => (primaryPortfolio?.holdings ?? []).filter(isHoldingVisible),
    [primaryPortfolio],
  );
  const { prices, changes, isLoading: quotesLoading, loadingSymbols } =
    usePortfolioPrices(visibleHoldings);
  const purpose = useMemo(
    () => budgetPurposeTotals(selectedBudgetPlan),
    [selectedBudgetPlan],
  );
  const enriched = useMemo(
    () => enrichHoldings(visibleHoldings, prices, loadingSymbols, rates),
    [visibleHoldings, prices, loadingSymbols, rates],
  );
  const invest = useMemo(
    () => homeInvestFigures(enriched, changes, quotesLoading),
    [enriched, changes, quotesLoading],
  );
  const retire = useMemo(
    () => homeRetireOverview(latestRetire),
    [latestRetire],
  );

  const portfolioHref = primaryPortfolio
    ? investPortfolioPath(primaryPortfolio.id)
    : investPortfolioPath();

  return (
    <div className="desk-stack" data-home-overview="v2">
      {checklist ? <HomeChecklist items={checklist} /> : null}
      <div className="grid content-start gap-4 md:grid-cols-3">
        <section className="budget-panel px-5 py-5" data-home-section="budget">
          <h2 className="text-sm font-semibold tracking-tight">Budget</h2>
          {purpose.status === "missing" ? (
            <div className="mt-4">
              <p className="text-base text-foreground">Create a budget to see this.</p>
              <Link
                href={purpose.href}
                className={cn(buttonVariants({ size: "sm" }), "mt-4")}
              >
                Create a budget
              </Link>
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-2 gap-4">
              <Figure
                label="Ready to Assign"
                value={budgetMoney(purpose.readyToAssign ?? 0, purpose.currency)}
              />
              {purpose.status === "untagged" ? (
                <div className="col-span-2">
                  <Link
                    href={purpose.href}
                    className="text-base font-medium text-foreground underline-offset-4 hover:underline"
                  >
                    Tag your budget groups to see this
                  </Link>
                </div>
              ) : (
                <>
                  <Figure
                    label="Set aside for bills"
                    value={budgetMoney(purpose.bills ?? 0, purpose.currency)}
                  />
                  <Figure
                    label="In savings"
                    value={budgetMoney(purpose.savings ?? 0, purpose.currency)}
                  />
                  <Figure
                    label="Ready to invest"
                    value={budgetMoney(purpose.invest ?? 0, purpose.currency)}
                  />
                  {purpose.untaggedGroupCount > 0 ? (
                    <div className="col-span-2">
                      <Link
                        href={purpose.href}
                        className="text-sm text-muted-foreground underline-offset-4 hover:underline"
                      >
                        Some groups have no tag, so they are not in these totals.
                      </Link>
                    </div>
                  ) : null}
                </>
              )}
            </div>
          )}
        </section>

        <section className="budget-panel px-5 py-5" data-home-section="invest">
          <h2 className="text-sm font-semibold tracking-tight">Invest</h2>
          {invest.status === "empty" ? (
            <div className="mt-4">
              <p className="text-base text-foreground">Add a holding to see this.</p>
              <Link
                href={portfolioHref}
                className={cn(buttonVariants({ size: "sm" }), "mt-4")}
              >
                Add a holding
              </Link>
            </div>
          ) : invest.status === "loading" ? (
            <p className="mt-4 text-base text-muted-foreground">Updating prices…</p>
          ) : (
            <div className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <Figure
                  label={invest.worthCaption}
                  value={
                    invest.worth == null
                      ? "—"
                      : formatDisplayMoney(invest.worth, currency, rates)
                  }
                />
                <div className="col-span-2">
                  <Figure
                    label="Today's change"
                    value={
                      invest.change
                        ? `${invest.change.change >= 0 ? "+" : "−"}${formatDisplayMoney(Math.abs(invest.change.change), currency, rates)} (${formatPercent(invest.change.changePercent)})`
                        : "Not in yet"
                    }
                  />
                </div>
                <Figure
                  label={invest.biggestCaption}
                  value={invest.biggest ?? "—"}
                />
              </div>
              <Link
                href={portfolioHref}
                className={cn(buttonVariants({ size: "sm" }), "w-full sm:w-auto")}
              >
                Open portfolio
              </Link>
            </div>
          )}
        </section>

        <section className="budget-panel px-5 py-5" data-home-section="retire">
          <h2 className="text-sm font-semibold tracking-tight">Retire</h2>
          {retire.prompt ? (
            <div className="mt-4">
              <p className="text-base text-foreground">{retire.prompt}</p>
              <Link
                href={RETIRE_PATH}
                className={cn(buttonVariants({ size: "sm" }), "mt-4")}
              >
                Open Retire
              </Link>
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <Figure label="Of your target" value={retire.percent ?? "—"} />
                <Figure label="Projected date" value={retire.date ?? "—"} />
              </div>
              <Link
                href={RETIRE_PATH}
                className={cn(buttonVariants({ size: "sm" }), "w-full sm:w-auto")}
              >
                Open Retire
              </Link>
            </div>
          )}
          <p className="mt-4 text-xs text-muted-foreground">Educational, not advice.</p>
        </section>
      </div>
    </div>
  );
}
