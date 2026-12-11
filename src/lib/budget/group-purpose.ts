import {
  computeMonthSummary,
  getCategoryAvailable,
  getCurrentMonthKey,
} from "@/lib/budget/calculations";
import { isCreditCardPaymentsGroup } from "@/lib/budget/credit-card-payments";
import { BUDGET_PATH, budgetPlanPath } from "@/lib/chrome/nav";
import type {
  BudgetCurrency,
  BudgetGroupPurpose,
  BudgetPlan,
} from "@/types/budget";

export const BUDGET_GROUP_PURPOSES = ["bills", "savings", "invest"] as const;

/** Hash target on a budget plan, where a group tag is set. */
export const BUDGET_GROUPS_ANCHOR = "budget-groups";

export const BUDGET_GROUP_PURPOSE_LABELS: Record<BudgetGroupPurpose, string> = {
  bills: "Bills",
  savings: "Savings",
  invest: "Invest",
};

export function isBudgetGroupPurpose(
  value: unknown,
): value is BudgetGroupPurpose {
  return (
    value === "bills" || value === "savings" || value === "invest"
  );
}

/** Drop an unknown tag so an old or hand-edited plan still loads. */
export function normalizeGroupPurpose(
  value: unknown,
): BudgetGroupPurpose | undefined {
  return isBudgetGroupPurpose(value) ? value : undefined;
}

export type BudgetPurposeTotals = {
  /**
   * `missing` — no budget plan.
   * `untagged` — no user group has a purpose, so the three totals are not shown.
   * `ready` — at least one user group is tagged. Untagged groups are left out.
   */
  status: "missing" | "untagged" | "ready";
  currency: BudgetCurrency;
  readyToAssign: number | null;
  bills: number | null;
  savings: number | null;
  invest: number | null;
  /** User groups that still have no purpose. System payment groups are ignored. */
  untaggedGroupCount: number;
  /** Largest envelopes by available money. Empty when there is no plan. */
  topEnvelopes: { name: string; available: number }[];
  href: string;
};

function topEnvelopes(
  plan: BudgetPlan,
  monthKey: string,
): { name: string; available: number }[] {
  return plan.categories
    .map((category) => ({
      name: category.name,
      available: getCategoryAvailable(plan, category.id, monthKey),
    }))
    .filter((row) => row.available !== 0)
    .sort((a, b) => Math.abs(b.available) - Math.abs(a.available))
    .slice(0, 2);
}

function sumPurpose(
  plan: BudgetPlan,
  monthKey: string,
  purpose: BudgetGroupPurpose,
): number {
  const groupIds = new Set(
    plan.categoryGroups
      .filter((group) => group.purpose === purpose)
      .map((group) => group.id),
  );
  return plan.categories
    .filter((category) => groupIds.has(category.groupId))
    .reduce(
      (sum, category) => sum + getCategoryAvailable(plan, category.id, monthKey),
      0,
    );
}

/**
 * Available money in groups tagged Bills, Savings, or Invest, plus Ready to Assign.
 * Groups with no tag are excluded. Nothing is guessed into a bucket.
 */
export function budgetPurposeTotals(
  plan: BudgetPlan | null | undefined,
  monthKey: string = getCurrentMonthKey(),
): BudgetPurposeTotals {
  if (!plan) {
    return {
      status: "missing",
      currency: "USD",
      readyToAssign: null,
      bills: null,
      savings: null,
      invest: null,
      untaggedGroupCount: 0,
      topEnvelopes: [],
      href: BUDGET_PATH,
    };
  }

  const currency = plan.currency ?? "USD";
  const userGroups = plan.categoryGroups.filter(
    (group) => !isCreditCardPaymentsGroup(group),
  );
  const untaggedGroupCount = userGroups.filter(
    (group) => !isBudgetGroupPurpose(group.purpose),
  ).length;
  const tagged = userGroups.some((group) => isBudgetGroupPurpose(group.purpose));
  const readyToAssign = computeMonthSummary(plan, monthKey).readyToAssign;
  const href = budgetPlanPath(plan.id);
  const envelopes = topEnvelopes(plan, monthKey);

  if (!tagged) {
    return {
      status: "untagged",
      currency,
      readyToAssign,
      bills: null,
      savings: null,
      invest: null,
      untaggedGroupCount,
      topEnvelopes: envelopes,
      href,
    };
  }

  return {
    status: "ready",
    currency,
    readyToAssign,
    bills: sumPurpose(plan, monthKey, "bills"),
    savings: sumPurpose(plan, monthKey, "savings"),
    invest: sumPurpose(plan, monthKey, "invest"),
    untaggedGroupCount,
    topEnvelopes: envelopes,
    href,
  };
}
