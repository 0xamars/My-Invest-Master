export type BudgetAccountType =
  | "chequing"
  | "savings"
  | "credit-card"
  | "cash"
  | "line-of-credit"
  | "brokerage"
  | "mortgage"
  | "auto-loan"
  | "other";

/** One annual rate, kept from the date it takes effect. */
export interface BudgetInterestRate {
  /** YYYY-MM-DD. A later date does not erase earlier rates. */
  effectiveDate: string;
  /** Annual percent. 5.25 means 5.25% per year. */
  annualPercent: number;
}

export interface BudgetAccount {
  id: string;
  name: string;
  type: BudgetAccountType;
  sortOrder: number;
  /**
   * On-budget accounts affect Ready to Assign and category Activity.
   * Tracking / off-budget accounts (brokerage, mortgage, auto loan, etc.) do not.
   * Missing or true means on-budget; normalize writes this explicitly.
   */
  onBudget?: boolean;
  /**
   * Rate history for a mortgage, auto loan, or line of credit.
   * Each effective date is kept. Missing means no rate has been entered.
   */
  interestRates?: BudgetInterestRate[];
  /** Minimum payment. Missing means not set. */
  minimumPayment?: number;
  /** Day of the month the payment is due, from 1 to 31. Missing means not set. */
  paymentDueDay?: number;
  /** Balance owed when the loan was added. Missing means not set. */
  openingBalance?: number;
  /** Date of that opening balance, YYYY-MM-DD. */
  openingBalanceDate?: string;
  lastReconciledAt?: string;
  /** Bank-linked account id from Plaid. */
  plaidAccountId?: string;
  plaidItemId?: string;
  plaidMask?: string;
  lastSyncedAt?: string;
}

export type BudgetCategoryGroupKind = "user" | "credit-card-payments";

/** What the available money in a category group is for. Missing on older plans. */
export type BudgetGroupPurpose = "bills" | "savings" | "invest";

export interface BudgetCategoryGroup {
  id: string;
  name: string;
  sortOrder: number;
  /** System group that holds one payment category per credit-card / LOC account. */
  kind?: BudgetCategoryGroupKind;
  /**
   * Bills, savings, or invest. Missing or omitted means no tag.
   * Older plans load without this field.
   */
  purpose?: BudgetGroupPurpose;
}

export interface BudgetCategory {
  id: string;
  groupId: string;
  name: string;
  sortOrder: number;
  /** When set, this is the automatic payment category for that liability account. */
  creditCardAccountId?: string;
}

export type BudgetTransactionType = "inflow" | "outflow" | "transfer";

/** Register cleared triad. Legacy boolean migrates in normalizeBudgetPlan. */
export type BudgetClearedState = "uncleared" | "cleared" | "reconciled";

export type BudgetCurrency = "USD" | "CAD";

export const READY_TO_ASSIGN_ID = "ready-to-assign";

export const BUDGET_CURRENCIES: BudgetCurrency[] = ["USD", "CAD"];

export type RecurringFrequency =
  | "weekly"
  | "every-2-weeks"
  | "monthly"
  | "yearly";

export interface BudgetScheduledTransaction {
  id: string;
  nextDate: string;
  frequency: RecurringFrequency;
  payee: string;
  accountId: string;
  /**
   * Null for transfers, and for inflows that go to leftover.
   * Set on an inflow to put a refund or reimbursement back in an envelope.
   * Unused when splits are present.
   */
  categoryId: string | null;
  amount: number;
  type: BudgetTransactionType;
  memo?: string;
  transferAccountId?: string;
  splits?: BudgetTransactionSplit[];
  endDate?: string;
  remainingCount?: number;
  /** False once remaining count or end date is exhausted. Defaults to true. */
  active?: boolean;
}

export interface BudgetTransactionSplit {
  id: string;
  categoryId: string | null;
  amount: number;
  memo?: string;
}

export type PayeeRuleMatchType = "contains" | "starts-with" | "exact";

/**
 * Cleans a bank payee on import. First enabled rule whose pattern matches
 * the imported text wins (lowest priority number, then id).
 */
export interface PayeeRule {
  id: string;
  /** Text compared to the imported or typed payee. */
  match: string;
  matchType: PayeeRuleMatchType;
  /** Payee name to store when this rule matches. Existing or new. */
  renameTo: string;
  /** Spending category to assign. Omitted means leave the category alone. */
  categoryId?: string | null;
  memo?: string;
  /** Lower numbers run first. */
  priority: number;
  enabled: boolean;
}

export interface BudgetTransaction {
  id: string;
  date: string;
  payee: string;
  accountId: string;
  /**
   * Null for transfers, and for inflows that go to leftover.
   * Set on an inflow to put a refund or reimbursement back in an envelope.
   * Unused when splits are present.
   */
  categoryId: string | null;
  amount: number;
  type: BudgetTransactionType;
  cleared: BudgetClearedState;
  memo?: string;
  /** Destination account when type is "transfer". */
  transferAccountId?: string;
  /** Category lines for split outflows. Activity uses these instead of categoryId. */
  splits?: BudgetTransactionSplit[];
  /** Set when this row was posted from a recurring schedule. */
  scheduledTransactionId?: string;
  /**
   * False for CSV-imported inbox rows until the user approves.
   * Missing means approved (legacy / typed transactions).
   */
  approved?: boolean;
  /** Stable import key. Exact re-imports of the same row stay skipped. */
  importId?: string;
  /** Set when an imported row was matched onto this already-entered transaction. */
  matchedTransactionId?: string;
  /**
   * Payee text the bank or the user typed before a rule renamed it.
   * Rules re-run against this so a cleaned name does not hide the import.
   */
  originalPayee?: string;
  /**
   * True when the user picked the category. Rules must not replace it.
   * False when a rule or last-used category filled it in.
   * Missing on older rows: a set category is treated as chosen.
   */
  categoryManual?: boolean;
}

export interface MonthOpening {
  leftover: number;
  envelopes: Record<string, number>;
}

export interface MonthBudget {
  assignments: Record<string, number>;
  /** Set when the user closes this month. */
  closedAt?: string;
  /** Opening leftover and envelope available after the previous month close. */
  opening?: MonthOpening;
}

export type CategoryGoalType =
  | "monthly-funding"
  | "needed-for-spending"
  | "target-balance";

export interface CategoryGoal {
  id: string;
  categoryId: string;
  type: CategoryGoalType;
  targetAmount: number;
  targetDate?: string;
  label?: string;
}

export interface BudgetPlan {
  id: string;
  name: string;
  accounts: BudgetAccount[];
  categoryGroups: BudgetCategoryGroup[];
  categories: BudgetCategory[];
  transactions: BudgetTransaction[];
  scheduledTransactions: BudgetScheduledTransaction[];
  monthBudgets: Record<string, MonthBudget>;
  goals: CategoryGoal[];
  /** Rename and categorize rules for imported payee text. */
  payeeRules?: PayeeRule[];
  /**
   * Last month the user closed.
   * `null` = explicit close mode, nothing closed yet.
   * Missing = legacy implicit close (months before the viewed month).
   */
  closedThrough?: string | null;
  /** Display currency only — no FX conversion. Defaults to USD on normalize. */
  currency?: BudgetCurrency;
  createdAt: string;
  updatedAt: string;
}

/** @deprecated Use BudgetPlan — kept for calculation helpers */
export interface BudgetData {
  accounts?: BudgetAccount[];
  categoryGroups: BudgetCategoryGroup[];
  categories: BudgetCategory[];
  transactions: BudgetTransaction[];
  scheduledTransactions?: BudgetScheduledTransaction[];
  monthBudgets: Record<string, MonthBudget>;
  goals: CategoryGoal[];
  payeeRules?: PayeeRule[];
  closedThrough?: string | null;
  currency?: BudgetCurrency;
  updatedAt: string;
}

export interface BudgetPlanSummary {
  id: string;
  name: string;
  availableToBudget: number;
  totalAssigned: number;
  totalSpent: number;
  currency?: BudgetCurrency;
  updatedAt: string;
}

export function createDefaultAccount(name = "Spending"): BudgetAccount {
  return {
    id: crypto.randomUUID(),
    name,
    type: "chequing",
    onBudget: true,
    sortOrder: 0,
  };
}

export function createEmptyBudgetPlan(name = "New Budget Plan"): BudgetPlan {
  const now = new Date().toISOString();
  const categoryGroups: BudgetCategoryGroup[] = [];
  const categories: BudgetCategory[] = [];
  const defaultAccount = createDefaultAccount();

  DEFAULT_STRUCTURE.forEach((entry, groupIndex) => {
    const groupId = crypto.randomUUID();
    categoryGroups.push({
      id: groupId,
      name: entry.group,
      sortOrder: groupIndex,
    });

    entry.categories.forEach((categoryName, categoryIndex) => {
      categories.push({
        id: crypto.randomUUID(),
        groupId,
        name: categoryName,
        sortOrder: categoryIndex,
      });
    });
  });

  return {
    id: crypto.randomUUID(),
    name,
    accounts: [defaultAccount],
    categoryGroups,
    categories,
    transactions: [],
    scheduledTransactions: [],
    monthBudgets: {},
    goals: [],
    payeeRules: [],
    closedThrough: null,
    currency: "USD",
    createdAt: now,
    updatedAt: now,
  };
}

/** @deprecated Use createEmptyBudgetPlan */
export function createEmptyBudget(): BudgetData {
  const plan = createEmptyBudgetPlan();
  return {
    categoryGroups: plan.categoryGroups,
    categories: plan.categories,
    transactions: plan.transactions,
    monthBudgets: plan.monthBudgets,
    goals: plan.goals,
    updatedAt: plan.updatedAt,
  };
}

const DEFAULT_STRUCTURE: Array<{ group: string; categories: string[] }> = [
  {
    group: "Immediate Obligations",
    categories: ["Rent / Mortgage", "Utilities", "Insurance"],
  },
  {
    group: "Living Expenses",
    categories: ["Groceries", "Transport", "Healthcare"],
  },
  {
    group: "Quality of Life",
    categories: ["Dining Out", "Fun", "Subscriptions"],
  },
  {
    group: "Future Goals",
    categories: ["Emergency Fund", "Vacation", "Investments"],
  },
];


export function getMonthKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

export function parseMonthKey(monthKey: string): Date {
  const [year, month] = monthKey.split("-").map(Number);
  return new Date(year, month - 1, 1);
}

export function shiftMonthKey(monthKey: string, delta: number): string {
  const date = parseMonthKey(monthKey);
  date.setMonth(date.getMonth() + delta);
  return getMonthKey(date);
}

export function formatMonthLabel(monthKey: string): string {
  return parseMonthKey(monthKey).toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });
}
