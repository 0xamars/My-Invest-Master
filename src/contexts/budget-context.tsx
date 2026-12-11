"use client";

import { createContext, useContext, type ReactNode } from "react";
import {
  useBudgetPlanMutations,
  type AddBudgetScheduledTransactionInput,
  type AddBudgetTransactionInput,
} from "@/hooks/use-budget-plan-mutations";
import type { LoanTermsDraft } from "@/lib/budget/loans";
import type { PayeeRuleDraft } from "@/lib/budget/payee-rules";
import type {
  BudgetAccount,
  BudgetAccountType,
  BudgetCategory,
  BudgetCategoryGroup,
  BudgetClearedState,
  BudgetCurrency,
  BudgetGroupPurpose,
  BudgetPlan,
  BudgetTransaction,
  CategoryGoalType,
} from "@/types/budget";

interface BudgetContextValue {
  plan: BudgetPlan | undefined;
  budget: BudgetPlan | undefined;
  planId: string;
  isLoaded: boolean;
  syncError: string | null;
  isCloudSynced: boolean;
  addTransaction: (input: AddBudgetTransactionInput) => void;
  importTransactions: (inputs: AddBudgetTransactionInput[]) => void;
  importFromPlaid: (
    payload: import("@/lib/plaid/types").PlaidSyncPayload,
    choices?: readonly import("@/lib/budget/plaid").PlaidAccountChoice[],
  ) => import("@/types/budget").BudgetPlan | null;
  unlinkPlaidItem: (itemId: string) => void;
  importFromCsv: (
    inputs: AddBudgetTransactionInput[],
    matches: Array<{ transactionId: string; importId: string }>,
  ) => void;
  setTransactionApproved: (transactionId: string, approved: boolean) => void;
  updateTransaction: (
    transactionId: string,
    input: AddBudgetTransactionInput,
  ) => void;
  deleteTransaction: (transactionId: string) => void;
  addCategoryGroup: (name: string) => void;
  addCategory: (groupId: string, name: string) => void;
  updateCategoryGroup: (
    groupId: string,
    name: string,
    purpose?: BudgetGroupPurpose | null,
  ) => void;
  moveCategoryGroup: (groupId: string, direction: "up" | "down") => void;
  moveCategory: (categoryId: string, direction: "up" | "down") => void;
  deleteCategoryGroup: (
    groupId: string,
    strategy:
      | { type: "move"; targetGroupId: string }
      | { type: "delete-categories" },
  ) => void;
  updateCategory: (
    categoryId: string,
    updates: { name?: string; groupId?: string },
  ) => void;
  deleteCategory: (categoryId: string) => void;
  assignToCategory: (monthKey: string, categoryId: string, amount: number) => void;
  adjustCategoryAssignment: (
    monthKey: string,
    categoryId: string,
    delta: number,
  ) => void;
  assignLeftover: (
    monthKey: string,
    allocations: Array<{ categoryId: string; amount: number }>,
  ) => void;
  closeMonth: (monthKey: string) => void;
  moveMoney: (
    monthKey: string,
    fromCategoryId: string,
    toCategoryId: string,
    amount: number,
  ) => void;
  coverOverspend: (
    monthKey: string,
    categoryId: string,
    source: { type: "rta" } | { type: "category"; categoryId: string },
    amount: number,
  ) => void;
  autoAssignUnderfunded: (monthKey: string) => void;
  resetAvailable: (
    monthKey: string,
    options?: { coverOverspend?: boolean },
  ) => void;
  bulkCategorizeTransactions: (
    transactionIds: string[],
    categoryId: string | null,
  ) => void;
  bulkApproveTransactions: (transactionIds: string[]) => void;
  bulkDeleteTransactions: (transactionIds: string[]) => void;
  bulkToggleClearedTransactions: (transactionIds: string[]) => void;
  enterScheduledTransactionNow: (scheduleId: string) => void;
  setPlanCurrency: (currency: BudgetCurrency) => void;
  setCategoryGoal: (goal: {
    id?: string;
    categoryId: string;
    type?: CategoryGoalType;
    targetAmount: number;
    targetDate?: string;
    label?: string;
  }) => void;
  removeCategoryGoal: (categoryId: string) => void;
  addAccount: (input: {
    name: string;
    type: BudgetAccountType;
    onBudget?: boolean;
    startingBalance?: { amount: number; date: string };
    loan?: LoanTermsDraft;
  }) => void;
  updateAccount: (
    accountId: string,
    updates: {
      name?: string;
      type?: BudgetAccountType;
      onBudget?: boolean;
      loan?: LoanTermsDraft;
    },
  ) => void;
  deleteAccount: (
    accountId: string,
    strategy:
      | { type: "move"; targetAccountId: string }
      | { type: "delete-transactions" },
  ) => void;
  setTransactionCleared: (
    transactionId: string,
    cleared: BudgetClearedState,
  ) => void;
  cycleTransactionCleared: (transactionId: string) => void;
  finishAccountReconciliation: (accountId: string) => void;
  undoLastMutation: () => void;
  canUndo: boolean;
  lastMutationLabel: string | null;
  addScheduledTransaction: (input: AddBudgetScheduledTransactionInput) => void;
  updateScheduledTransaction: (
    scheduleId: string,
    input: AddBudgetScheduledTransactionInput,
  ) => void;
  deleteScheduledTransaction: (scheduleId: string) => void;
  savePayeeRule: (
    draft: PayeeRuleDraft,
    options?: { id?: string; applyToExisting?: boolean },
  ) => void;
  removePayeeRule: (ruleId: string) => void;
  movePayeeRule: (ruleId: string, direction: "up" | "down") => void;
  togglePayeeRule: (ruleId: string, enabled: boolean) => void;
  mergeBudgetPayees: (fromName: string, toName: string) => void;
}

const BudgetContext = createContext<BudgetContextValue | null>(null);

export function BudgetPlanProvider({
  planId,
  children,
}: {
  planId: string;
  children: ReactNode;
}) {
  const value = useBudgetPlanMutations(planId);
  return (
    <BudgetContext.Provider value={value}>{children}</BudgetContext.Provider>
  );
}

export function useBudget() {
  const context = useContext(BudgetContext);
  if (!context) {
    throw new Error("useBudget must be used within BudgetPlanProvider");
  }
  if (!context.budget) {
    throw new Error("Budget plan not found");
  }
  return context as BudgetContextValue & { budget: BudgetPlan; plan: BudgetPlan };
}

export type { BudgetTransaction, BudgetCategory, BudgetCategoryGroup };
