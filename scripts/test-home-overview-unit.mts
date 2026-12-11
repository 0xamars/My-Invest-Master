/**
 * Home overview totals, below-high, and holding target gap.
 *   npx tsx --tsconfig tsconfig.json scripts/test-home-overview-unit.mts
 */
import { normalizeBudgetPlan } from "../src/lib/budget/migrate-plan.ts";
import { budgetPurposeTotals } from "../src/lib/budget/group-purpose.ts";
import { homeRetireOverview } from "../src/lib/journey/signed-in-home.ts";
import {
  belowHighColumnLabel,
  belowHighPercent,
  highestCloseFromBars,
  historyCoversFullLife,
} from "../src/lib/portfolio/below-high.ts";
import {
  formatGapPoints,
  gapToTarget,
  normalizeTargetPercent,
  sumHoldingTargets,
  withHoldingTarget,
} from "../src/lib/portfolio/holding-targets.ts";
import { createEmptyPlan } from "../src/types/retirement.ts";
import type { BudgetPlan, BudgetTransaction } from "../src/types/budget.ts";

function assert(condition: unknown, message: string) {
  if (!condition) throw new Error(message);
}

function tx(
  partial: Pick<BudgetTransaction, "id" | "date" | "amount" | "type"> &
    Partial<BudgetTransaction>,
): BudgetTransaction {
  return {
    payee: "Payee",
    accountId: "acct-1",
    categoryId: null,
    cleared: "cleared",
    ...partial,
  };
}

function plan(overrides: Partial<BudgetPlan>): BudgetPlan {
  return normalizeBudgetPlan({
    id: "plan-1",
    name: "Home",
    accounts: [
      {
        id: "acct-1",
        name: "Checking",
        type: "chequing",
        sortOrder: 0,
        onBudget: true,
      },
      {
        id: "card-1",
        name: "Card",
        type: "credit-card",
        sortOrder: 1,
        onBudget: true,
      },
    ],
    categoryGroups: [],
    categories: [],
    transactions: [],
    scheduledTransactions: [],
    monthBudgets: {},
    goals: [],
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-02T00:00:00.000Z",
    ...overrides,
  });
}

const tagged = plan({
  categoryGroups: [
    { id: "bills", name: "Bills", sortOrder: 0, purpose: "bills" },
    { id: "save", name: "Savings", sortOrder: 1, purpose: "savings" },
    { id: "invest", name: "Invest", sortOrder: 2, purpose: "invest" },
    { id: "fun", name: "Fun", sortOrder: 3 },
    {
      id: "cards",
      name: "Credit Card Payments",
      sortOrder: 4,
      kind: "credit-card-payments",
    },
  ],
  categories: [
    { id: "rent", groupId: "bills", name: "Rent", sortOrder: 0 },
    { id: "emergency", groupId: "save", name: "Emergency", sortOrder: 0 },
    { id: "broker", groupId: "invest", name: "Broker", sortOrder: 0 },
    { id: "dining", groupId: "fun", name: "Dining", sortOrder: 0 },
  ],
  transactions: [
    tx({ id: "in", date: "2026-01-02", amount: 2000, type: "inflow" }),
  ],
  monthBudgets: {
    "2026-01": {
      assignments: { rent: 500, emergency: 200, broker: 100, dining: 50 },
    },
  },
});

const taggedTotals = budgetPurposeTotals(tagged, "2026-01");
assert(taggedTotals.status === "ready", "tagged groups produce the three totals");
assert(taggedTotals.bills === 500, "bills total is available in the bills group");
assert(taggedTotals.savings === 200, "savings total is available in the savings group");
assert(taggedTotals.invest === 100, "invest total is available in the invest group");
assert(
  taggedTotals.bills! + taggedTotals.savings! + taggedTotals.invest! === 800,
  "untagged group money is not added to a bucket",
);
assert(taggedTotals.readyToAssign === 1150, "Ready to Assign is income minus assignments");
assert(
  taggedTotals.untaggedGroupCount === 1,
  "the untagged user group is counted and the payment group is not",
);

const untagged = plan({
  categoryGroups: [{ id: "living", name: "Living", sortOrder: 0 }],
  categories: [{ id: "rent", groupId: "living", name: "Rent", sortOrder: 0 }],
  transactions: [tx({ id: "in", date: "2026-01-02", amount: 400, type: "inflow" })],
  monthBudgets: { "2026-01": { assignments: { rent: 100 } } },
});
const untaggedTotals = budgetPurposeTotals(untagged, "2026-01");
assert(untaggedTotals.status === "untagged", "no purpose tags means the totals stay hidden");
assert(untaggedTotals.bills === null, "untagged bills are not invented as zero");
assert(untaggedTotals.savings === null, "untagged savings are not invented as zero");
assert(untaggedTotals.invest === null, "untagged invest is not invented as zero");
assert(untaggedTotals.readyToAssign === 300, "Ready to Assign still comes from the plan");

const legacy = plan({
  categoryGroups: [{ id: "g1", name: "Living", sortOrder: 0 }],
  categories: [{ id: "rent", groupId: "g1", name: "Rent", sortOrder: 0 }],
});
assert(
  legacy.categoryGroups.find((group) => group.id === "g1")?.purpose === undefined,
  "an old plan loads with the purpose tag missing",
);
assert(
  budgetPurposeTotals(legacy, "2026-01").status === "untagged",
  "an old plan without tags does not invent bucket totals",
);

const junk = plan({
  categoryGroups: [
    {
      id: "g1",
      name: "Living",
      sortOrder: 0,
      purpose: "nope" as unknown as "bills",
    },
  ],
});
assert(
  junk.categoryGroups.find((group) => group.id === "g1")?.purpose === undefined,
  "an unknown purpose tag is dropped on load",
);

assert(
  budgetPurposeTotals(null, "2026-01").status === "missing",
  "no budget plan is a missing overview",
);

const windowStart = "2020-12-01";
const bars = [
  { time: Date.parse("2024-06-01T00:00:00.000Z"), close: 80 },
  { time: Date.parse("2024-06-02T00:00:00.000Z"), close: 100 },
  { time: Date.parse("2024-06-03T00:00:00.000Z"), close: 90 },
];
const high = highestCloseFromBars(bars);
assert(high?.highestClose === 100, "below high uses the highest close, not the high of the day");
assert(
  historyCoversFullLife(high!.earliestTime, windowStart),
  "a series that starts years after the window is the name's whole history",
);
assert(
  !historyCoversFullLife(Date.parse("2020-12-02T00:00:00.000Z"), windowStart),
  "a series that starts on the window edge is only about six years",
);
function near(actual: number | null, expected: number): boolean {
  return actual != null && Math.abs(actual - expected) < 1e-9;
}

assert(
  near(belowHighPercent({ assetType: "stock", price: 80, highestClose: 100 }), -20),
  "below high is price / highest close - 1, as a percent",
);
assert(
  belowHighPercent({ assetType: "stock", price: 100, highestClose: 100 }) === 0,
  "a price at the highest close is zero, which is a real result",
);
assert(
  belowHighPercent({ assetType: "crypto", price: 80, highestClose: 100 }) === null,
  "crypto below high is missing, not zero",
);
assert(
  belowHighPercent({ assetType: "cash", price: 1, highestClose: 1 }) === null,
  "cash below high is missing, not zero",
);
assert(
  belowHighPercent({ assetType: "stock", price: null, highestClose: 100 }) === null,
  "a missing price is a dash, not zero",
);
assert(
  belowHighPercent({ assetType: "stock", price: 80, highestClose: null }) === null,
  "missing history is a dash, not zero",
);
assert(
  belowHighPercent({ assetType: "custom", price: 80, highestClose: 100 }) === null,
  "a custom holding without exchange history is a dash",
);
assert(highestCloseFromBars([]) === null, "no bars means no high");

assert(
  belowHighColumnLabel([
    { percent: -20, fullHistory: false },
    { percent: -5, fullHistory: true },
  ]) === "Below 6-year high",
  "a mixed history window stays labelled as six years",
);
assert(
  belowHighColumnLabel([
    { percent: -20, fullHistory: true },
    { percent: null, fullHistory: false },
  ]) === "Below all-time high",
  "when every priced name has its whole history, the column says all-time",
);
assert(
  belowHighColumnLabel([{ percent: null, fullHistory: false }]) === "Below 6-year high",
  "with no usable history the column stays the six-year label",
);

assert(gapToTarget(20, 15) === 5, "gap is share minus target, in percentage points");
assert(gapToTarget(8, 15) === -7, "a share under target is a negative gap");
assert(gapToTarget(20, null) === null, "no target means no gap");
assert(gapToTarget(20, undefined) === null, "an old holding without a target has no gap");
assert(gapToTarget(null, 15) === null, "a missing share means no gap");
assert(formatGapPoints(5) === "+5.00 pp", "a positive gap shows percentage points");
assert(formatGapPoints(-2.5) === "-2.50 pp", "a negative gap keeps its sign");

const short = sumHoldingTargets([60, 32, undefined]);
assert(short.sum === 92, "target sum adds only entered targets");
assert(
  short.warning === "Targets add up to 92%, not 100%",
  "a sum that is not 100% gets a plain warning",
);
const whole = sumHoldingTargets([60, 40]);
assert(whole.sum === 100 && whole.warning === null, "a 100% sum has no warning");
const none = sumHoldingTargets([undefined, null]);
assert(none.sum === null && none.warning === null, "no targets means no sum and no warning");
assert(
  sumHoldingTargets([100.02]).warning === null,
  "a sum within a rounding hair of 100% is not a warning",
);

assert(normalizeTargetPercent(undefined) === undefined, "a missing target stays missing");
assert(normalizeTargetPercent(-1) === undefined, "a negative target is dropped");
assert(normalizeTargetPercent(25) === 25, "a saved target is kept");
const oldHolding = withHoldingTarget({ id: "h1", symbol: "AAA" });
assert(
  !("targetPercent" in oldHolding),
  "an older holding without a target still loads",
);
const kept = withHoldingTarget({ id: "h2", symbol: "BBB", targetPercent: 12 });
assert(kept.targetPercent === 12, "a stored target survives normalize");

const emptyRetire = homeRetireOverview(createEmptyPlan("Retire"), 2026);
assert(
  emptyRetire.prompt === "Add your age and yearly spending to see this",
  "a Retire plan with missing inputs names what to add",
);
assert(emptyRetire.percent === null && emptyRetire.date === null, "missing inputs do not invent a percent");
assert(
  !JSON.stringify(emptyRetire).includes("Unknown"),
  "missing Retire inputs are not labelled Unknown",
);
assert(
  homeRetireOverview(null, 2026).prompt === "Add a Retire plan to see this",
  "no Retire plan asks for a plan",
);

console.log("home overview unit tests passed");
