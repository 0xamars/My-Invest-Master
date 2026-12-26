"use client";

import { useMemo, useState } from "react";
import { RetireDisclosure, RetireEmptyState } from "@/components/retirement/retire-ui";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatProjectionMoney } from "@/lib/retirement/format";
import { missingRetirementInputs } from "@/lib/retirement/inputs";
import {
  compareWithdrawalOrders,
  sharedTaxComparison,
  WITHDRAWAL_ORDER_DETAILS,
  type PersonWithdrawalYearRow,
  type WithdrawalOrderComparison,
} from "@/lib/retirement/withdrawal-orders";
import { getFxRate } from "@/lib/portfolio/prices/fx";
import { cn } from "@/lib/utils";
import type { DisplayCurrency, FxRates } from "@/types/currency";
import {
  personLabel,
  type RetirementPersonId,
  type RetirementPlan,
  type RetirementWithdrawalAssumptions,
  type WithdrawalOrderId,
} from "@/types/retirement";

type Viewer = RetirementPersonId | "household";

const MONEY = "min-w-[7.5rem] px-3 py-2 text-right text-sm tabular-nums";
const STICKY = "sticky left-0 z-10 min-w-[7rem] bg-card px-3 py-2 text-left text-sm";

function money(
  value: number,
  currency: DisplayCurrency,
  rates: FxRates,
): string {
  return formatProjectionMoney(value, currency, rates);
}

function patchAssumptions(
  plan: RetirementPlan,
  patch: Partial<RetirementWithdrawalAssumptions>,
): RetirementPlan {
  return {
    ...plan,
    withdrawalAssumptions: { ...plan.withdrawalAssumptions, ...patch },
  };
}

export function RetirementWithdrawalOrder({
  plan,
  currency,
  rates,
  currentYear,
  onChange,
}: {
  plan: RetirementPlan;
  currency: DisplayCurrency;
  rates: FxRates;
  currentYear: number;
  onChange: (plan: RetirementPlan) => void;
}) {
  const missingAccounts = plan.assets.length === 0;
  const gaps = missingRetirementInputs(plan);
  const missingAge = gaps.includes("age");
  const missingSpending =
    gaps.includes("spending") || !(plan.annualLifestyleSpending != null && plan.annualLifestyleSpending > 0);
  const blocked = missingAccounts || missingSpending || missingAge;
  const cadPerUsd = getFxRate("CAD", rates);

  const comparison = useMemo(() => {
    if (blocked) return null;
    const result = compareWithdrawalOrders(plan, { currentYear, cadPerUsd });
    return result.status === "needs-input" ? null : result;
  }, [blocked, plan, currentYear, cadPerUsd]);

  const [viewer, setViewer] = useState<Viewer>("household");
  const selected =
    comparison?.assumptions.selectedOrder ??
    plan.withdrawalAssumptions.selectedOrder;
  const selectedOrder =
    comparison?.orders.find((order) => order.id === selected) ??
    comparison?.orders[0] ??
    null;

  const comparedOrders = comparison?.orders ?? [];
  const shared = comparison ? sharedTaxComparison(comparedOrders) : null;
  const taxValues =
    shared && comparedOrders.length > 0
      ? comparedOrders.map(
          (order) => shared.taxes[order.id]?.totalTax ?? order.totals.totalTax,
        )
      : [];
  const lowestTax = taxValues.length > 0 ? Math.min(...taxValues) : 0;
  const uniqueLowestTax =
    taxValues.filter((value) => Math.abs(value - lowestTax) <= 0.01).length === 1;
  const estateValues = comparison
    ? comparison.orders.map((order) => order.totals.endingAfterTaxEstate)
    : [];
  const highestEstate =
    estateValues.length > 0 ? Math.max(...estateValues) : 0;
  const uniqueHighestEstate =
    estateValues.filter((value) => Math.abs(value - highestEstate) <= 0.01)
      .length === 1;
  const taxLabel =
    shared?.throughYear == null ? "Lifetime tax" : `Tax through ${shared.throughYear}`;
  const taxBadge =
    shared?.throughYear == null
      ? "Lowest lifetime tax"
      : `Lowest tax through ${shared.throughYear}`;

  const you = personLabel(plan, "person1");
  const spouse = personLabel(plan, "person2");

  return (
    <section className="space-y-4" aria-labelledby="withdrawal-order-heading">
      <div className="space-y-1">
        <h2
          id="withdrawal-order-heading"
          className="text-lg font-semibold tracking-tight"
        >
          Withdrawal order
        </h2>
        <p className="type-small max-w-3xl text-muted-foreground">
          Four ways to draw the accounts, with tax each year. Marks are
          comparisons, not a recommendation.
        </p>
      </div>

      {missingAccounts ? (
        <RetireEmptyState
          title="Add accounts to compare withdrawal orders"
          description="Add an RRSP, TFSA, non-registered, or cash balance for each person. This section will not fill in balances for you."
        />
      ) : null}
      {!missingAccounts && missingAge ? (
        <RetireEmptyState
          title="Enter an age to compare withdrawal orders"
          description="Each person needs an age. This section will not choose one."
        />
      ) : null}
      {!missingAccounts && !missingAge && missingSpending ? (
        <RetireEmptyState
          title="Enter annual spending to compare withdrawal orders"
          description="Spending is the gap these orders fund. This section will not assume a spending amount."
        />
      ) : null}

      {comparison && selectedOrder ? (
        <>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            {comparison.orders.map((order) => {
              const orderTax = shared?.taxes[order.id];
              const orderTaxValue = orderTax?.totalTax ?? order.totals.totalTax;
              const lowTax =
                uniqueLowestTax && Math.abs(orderTaxValue - lowestTax) <= 0.01;
              const highEstate =
                uniqueHighestEstate &&
                Math.abs(order.totals.endingAfterTaxEstate - highestEstate) <=
                  0.01;
              const active = order.id === selectedOrder.id;
              return (
                <Card
                  key={order.id}
                  className={cn(
                    "surface-card gap-0 py-0 shadow-none",
                    active && "border-primary",
                  )}
                >
                  <CardHeader className="gap-2 px-4 py-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <CardTitle className="text-sm font-semibold">
                        {order.label}
                      </CardTitle>
                      {lowTax ? (
                        <Badge variant="secondary">{taxBadge}</Badge>
                      ) : null}
                      {highEstate ? (
                        <Badge variant="outline">Highest ending estate</Badge>
                      ) : null}
                    </div>
                    <CardDescription className="text-xs leading-relaxed">
                      {order.summary}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2 px-4 pb-4">
                    <OrderStat
                      label={taxLabel}
                      value={money(
                        orderTax?.totalTax ?? order.totals.totalTax,
                        currency,
                        rates,
                      )}
                    />
                    <OrderStat
                      label="Federal"
                      value={money(
                        orderTax?.federalTax ?? order.totals.federalTax,
                        currency,
                        rates,
                      )}
                    />
                    <OrderStat
                      label="Ontario"
                      value={money(
                        orderTax?.provincialTax ?? order.totals.provincialTax,
                        currency,
                        rates,
                      )}
                    />
                    <OrderStat
                      label="OAS clawback"
                      value={money(
                        orderTax?.oasClawback ?? order.totals.oasClawback,
                        currency,
                        rates,
                      )}
                    />
                    {order.totals.depletionYear != null ? (
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        Depleted in {order.totals.depletionYear}. This order does not
                        cover spending through the end of the plan.
                      </p>
                    ) : null}
                    <OrderStat
                      label="Ending estate, after tax"
                      value={money(
                        order.totals.endingAfterTaxEstate,
                        currency,
                        rates,
                      )}
                    />
                    <OrderStat
                      label="Depletion year"
                      value={
                        order.totals.depletionYear == null
                          ? "Not depleted"
                          : String(order.totals.depletionYear)
                      }
                    />
                    <button
                      type="button"
                      className="type-small font-medium text-[var(--brand-green-text)] underline-offset-4 hover:underline"
                      onClick={() =>
                        onChange(
                          patchAssumptions(plan, { selectedOrder: order.id }),
                        )
                      }
                    >
                      {active ? "Selected order" : "Use this order"}
                    </button>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <RetireDisclosure title="Tax by year" testId="tax-by-year">
            <Card className="surface-card gap-0 py-0 shadow-none">
            <CardHeader className="gap-3 border-b border-border/60 px-4 py-4 sm:px-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <CardTitle className="text-base font-semibold">
                    {selectedOrder.label}
                  </CardTitle>
                  <CardDescription>
                    Household tax for the selected order.
                  </CardDescription>
                </div>
                <Select
                  value={selectedOrder.id}
                  onValueChange={(value) =>
                    onChange(
                      patchAssumptions(plan, {
                        selectedOrder: value as WithdrawalOrderId,
                      }),
                    )
                  }
                >
                  <SelectTrigger
                    className="w-full sm:w-[220px]"
                    aria-label="Withdrawal order"
                  >
                    <SelectValue placeholder="Withdrawal order" />
                  </SelectTrigger>
                  <SelectContent>
                    {WITHDRAWAL_ORDER_DETAILS.map((order) => (
                      <SelectItem key={order.id} value={order.id}>
                        {order.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Tabs
                value={viewer === "person2" && !plan.spouse ? "household" : viewer}
                onValueChange={(value) => setViewer(value as Viewer)}
              >
                <TabsList>
                  <TabsTrigger value="household">Household</TabsTrigger>
                  <TabsTrigger value="person1">{you}</TabsTrigger>
                  {plan.spouse ? (
                    <TabsTrigger value="person2">{spouse}</TabsTrigger>
                  ) : null}
                </TabsList>
              </Tabs>
            </CardHeader>
            <CardContent className="overflow-x-auto px-0 py-0">
              <YearTable
                order={selectedOrder}
                viewer={viewer === "person2" && !plan.spouse ? "household" : viewer}
                currency={currency}
                rates={rates}
              />
            </CardContent>
          </Card>
          </RetireDisclosure>
        </>
      ) : null}
    </section>
  );
}

function OrderStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="tabular-nums">{value}</span>
    </div>
  );
}

function YearTable({
  order,
  viewer,
  currency,
  rates,
}: {
  order: WithdrawalOrderComparison;
  viewer: Viewer;
  currency: DisplayCurrency;
  rates: FxRates;
}) {
  const personRows =
    viewer === "household" ? null : order.rowsByPerson[viewer];
  const showPerson = viewer !== "household";

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className={STICKY}>
            {showPerson ? "Year / age" : "Year"}
          </TableHead>
          {showPerson ? <TableHead className={MONEY}>Alive</TableHead> : null}
          <TableHead className={MONEY}>RRSP / RRIF</TableHead>
          <TableHead className={MONEY}>TFSA</TableHead>
          <TableHead className={MONEY}>Non-registered / cash</TableHead>
          <TableHead className={MONEY}>RRIF minimum</TableHead>
          <TableHead className={MONEY}>Taxable income</TableHead>
          <TableHead className={MONEY}>Federal tax</TableHead>
          <TableHead className={MONEY}>Ontario tax</TableHead>
          <TableHead className={MONEY}>OAS clawback</TableHead>
          <TableHead className={MONEY}>Total tax</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {showPerson
          ? (personRows ?? []).map((row) => (
              <PersonCells
                key={row.year}
                row={row}
                currency={currency}
                rates={rates}
              />
            ))
          : order.householdRows.map((row) => (
              <TableRow key={row.year}>
                <TableCell className={cn(STICKY, "font-medium")}>
                  <span className="block">{row.year}</span>
                  {row.converged ? null : (
                    <span className="type-small block font-normal text-muted-foreground">
                      Tax and the withdrawal did not settle within $0.01.
                    </span>
                  )}
                </TableCell>
                <MoneyCell value={row.withdrawals.rrspRrif} currency={currency} rates={rates} />
                <MoneyCell value={row.withdrawals.tfsa} currency={currency} rates={rates} />
                <MoneyCell
                  value={row.withdrawals.nonRegisteredCash}
                  currency={currency}
                  rates={rates}
                />
                <MoneyCell value={row.rrifMinimum} currency={currency} rates={rates} />
                <MoneyCell value={row.taxableIncome} currency={currency} rates={rates} />
                <MoneyCell value={row.federalTax} currency={currency} rates={rates} />
                <MoneyCell value={row.provincialTax} currency={currency} rates={rates} />
                <MoneyCell value={row.oasClawback} currency={currency} rates={rates} />
                <MoneyCell value={row.totalTax} currency={currency} rates={rates} />
              </TableRow>
            ))}
      </TableBody>
    </Table>
  );
}

function PersonCells({
  row,
  currency,
  rates,
}: {
  row: PersonWithdrawalYearRow;
  currency: DisplayCurrency;
  rates: FxRates;
}) {
  return (
    <TableRow>
      <TableCell className={cn(STICKY, "font-medium")}>
        <span className="block">{row.year}</span>
        <span className="type-small block font-normal text-muted-foreground">
          Age {row.age}
        </span>
        {row.converged ? null : (
          <span className="type-small block font-normal text-muted-foreground">
            Tax and the withdrawal did not settle within $0.01.
          </span>
        )}
      </TableCell>
      <TableCell className={MONEY}>{row.alive ? "Yes" : "No"}</TableCell>
      <MoneyCell value={row.withdrawals.rrspRrif} currency={currency} rates={rates} />
      <MoneyCell value={row.withdrawals.tfsa} currency={currency} rates={rates} />
      <MoneyCell
        value={row.withdrawals.nonRegisteredCash}
        currency={currency}
        rates={rates}
      />
      <MoneyCell value={row.rrifMinimum} currency={currency} rates={rates} />
      <MoneyCell value={row.taxableIncome} currency={currency} rates={rates} />
      <MoneyCell value={row.federalTax} currency={currency} rates={rates} />
      <MoneyCell value={row.provincialTax} currency={currency} rates={rates} />
      <MoneyCell value={row.oasClawback} currency={currency} rates={rates} />
      <MoneyCell value={row.totalTax} currency={currency} rates={rates} />
    </TableRow>
  );
}

function MoneyCell({
  value,
  currency,
  rates,
}: {
  value: number;
  currency: DisplayCurrency;
  rates: FxRates;
}) {
  return <TableCell className={MONEY}>{money(value, currency, rates)}</TableCell>;
}
