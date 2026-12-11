"use client";

import { useMemo } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, XAxis, YAxis } from "recharts";
import { EmptyState } from "@/components/ui/empty-state";
import { Kpi } from "@/components/ui/kpi";
import { SectionHeader } from "@/components/ui/section-header";
import { SignedFigure } from "@/components/ui/signed-figure";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { computeMonthSummary } from "@/lib/budget/calculations";
import { formatBudgetMoney, formatBudgetMoneySigned } from "@/lib/budget/format";
import { getSpendingByCategoryInRange } from "@/lib/budget/reports";
import { buildAllocationChartData } from "@/lib/portfolio/allocation-chart";
import { enrichHoldings } from "@/lib/portfolio/calculations";
import { formatDisplayMoney } from "@/lib/portfolio/format";
import { computeRetirementDashboard } from "@/lib/retirement/dashboard";
import { formatHomeShare } from "@/lib/journey/signed-in-home";
import { formatProjectionMoney } from "@/lib/retirement/format";
import { numberTone } from "@/lib/format/numbers";
import { getMonthKey } from "@/types/budget";
import type { BudgetPlan } from "@/types/budget";
import type { DisplayCurrency, FxRates } from "@/types/currency";
import type { UserPortfolio } from "@/types/portfolio";
import type { RetirementPlan } from "@/types/retirement";

const spendConfig = {
  amount: { label: "Spent", color: "var(--chart-1)" },
} satisfies ChartConfig;

export function HomeDashboard({
  budget,
  portfolio,
  retire,
  prices,
  loadingSymbols,
  currency,
  rates,
}: {
  budget: BudgetPlan | null;
  portfolio: UserPortfolio | null;
  retire: RetirementPlan | null;
  prices: Record<string, number>;
  loadingSymbols: Set<string>;
  currency: DisplayCurrency;
  rates: FxRates;
}) {
  const monthKey = getMonthKey();
  const summary = budget ? computeMonthSummary(budget, monthKey) : null;
  const spending = useMemo(() => {
    if (!budget) return [];
    const end = `${monthKey}-31`;
    return getSpendingByCategoryInRange(budget, `${monthKey}-01`, end).slice(0, 6);
  }, [budget, monthKey]);

  const allocation = useMemo(() => {
    if (!portfolio) return [];
    return buildAllocationChartData(
      enrichHoldings(portfolio.holdings, prices, loadingSymbols, rates),
    );
  }, [portfolio, prices, loadingSymbols, rates]);

  const retireDash = useMemo(
    () => (retire ? computeRetirementDashboard(retire) : null),
    [retire],
  );
  const progress =
    retireDash?.projectedNestEggToday != null &&
    retireDash.targetNestEgg != null &&
    retireDash.targetNestEgg > 0
      ? retireDash.projectedNestEggToday / retireDash.targetNestEgg
      : null;

  const ready = summary?.readyToAssign ?? null;

  return (
    <section className="desk-stack" aria-label="Home dashboard">
      <SectionHeader
        title="This month"
        subtitle="Figures come from the plans on this account."
      />
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="budget-panel px-5 py-5">
          {ready == null || !budget ? (
            <EmptyState title="No budget yet" description="Create a budget to see Ready to Assign." />
          ) : (
            <Kpi
              className="border-0 bg-transparent p-0 shadow-none"
              label="Ready to Assign"
              value={
                <SignedFigure
                  value={ready}
                  text={formatBudgetMoneySigned(ready, budget.currency)}
                />
              }
              tone={
                numberTone(ready) === "positive"
                  ? "positive"
                  : numberTone(ready) === "negative"
                    ? "negative"
                    : "neutral"
              }
              hint={`${formatBudgetMoney(summary?.totalSpent ?? 0, budget.currency)} spent this month`}
            />
          )}
        </div>

        <div className="budget-panel px-5 py-5 lg:col-span-2">
          <h3 className="type-h4">Spending this month</h3>
          {spending.length === 0 ? (
            <EmptyState
              title="No spending this month"
              description="Outflows you enter show up here."
            />
          ) : (
            <ChartContainer config={spendConfig} className="mt-3 h-52 w-full">
              <BarChart data={spending} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
                <XAxis dataKey="categoryName" tickLine={false} axisLine={false} tick={{ fill: "var(--chart-axis)", fontSize: 11 }} />
                <YAxis hide />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="amount" fill="var(--color-amount)" radius={6} maxBarSize={36} />
              </BarChart>
            </ChartContainer>
          )}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="budget-panel px-5 py-5">
          <h3 className="type-h4">Allocation</h3>
          {allocation.length === 0 ? (
            <EmptyState title="No holdings yet" description="Add holdings to see the mix." />
          ) : (
            <ChartContainer
              config={Object.fromEntries(
                allocation.map((slice) => [slice.id, { label: slice.label, color: slice.fill }]),
              )}
              className="mx-auto mt-2 h-56 w-full max-w-sm"
            >
              <PieChart>
                <Pie data={allocation} dataKey="currentValue" nameKey="label" innerRadius={58} outerRadius={84} stroke="var(--card)">
                  {allocation.map((slice) => (
                    <Cell key={slice.id} fill={slice.fill} />
                  ))}
                </Pie>
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      formatter={(value) =>
                        formatDisplayMoney(Number(value), currency, rates)
                      }
                    />
                  }
                />
              </PieChart>
            </ChartContainer>
          )}
          {allocation.length > 0 ? (
            <ul className="mt-3 grid gap-1 text-sm">
              {allocation.map((slice) => (
                <li key={slice.id} className="flex items-center justify-between gap-3">
                  <span className="flex min-w-0 items-center gap-2">
                    <span
                      className="size-2.5 shrink-0 rounded-full"
                      style={{ background: slice.fill }}
                      aria-hidden
                    />
                    <span className="truncate">{slice.label}</span>
                  </span>
                  <span className="num text-muted-foreground">
                    {slice.portfolioPercent.toFixed(1)}%
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <div className="budget-panel px-5 py-5">
          <h3 className="type-h4">Retire progress</h3>
          <p className="type-caption mt-1 text-muted-foreground">Educational, not advice.</p>
          {progress == null ? (
            <EmptyState
              title="Enter your age to see your plan"
              description="Enter your yearly spending in retirement."
            />
          ) : (
            <ProgressRing
              ratio={progress}
              label={formatHomeShare(progress)}
              amount={
                retireDash?.projectedNestEggToday != null
                  ? formatProjectionMoney(
                      retireDash.projectedNestEggToday,
                      retire?.currency ?? currency,
                      rates,
                    )
                  : ""
              }
              caption="Of the target, in today's dollars. Same share as the Retire card."
            />
          )}
        </div>
      </div>
    </section>
  );
}

function ProgressRing({
  ratio,
  label,
  amount,
  caption,
}: {
  ratio: number;
  label: string;
  amount: string;
  caption: string;
}) {
  const shown = Math.max(0, Math.min(1, ratio));
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const dash = circumference * shown;
  return (
    <div className="mt-4 flex items-center gap-5">
      <svg viewBox="0 0 140 140" className="size-32" aria-hidden>
        <circle cx="70" cy="70" r={radius} fill="none" stroke="var(--muted)" strokeWidth="10" />
        <circle
          cx="70"
          cy="70"
          r={radius}
          fill="none"
          stroke="var(--primary)"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference - dash}`}
          transform="rotate(-90 70 70)"
        />
      </svg>
      <div>
        <p className="money-hero money-hero--card num">{label}</p>
        <p className="type-small mt-1 text-foreground">{amount}</p>
        <p className="type-caption mt-1 text-muted-foreground">{caption}</p>
      </div>
    </div>
  );
}
