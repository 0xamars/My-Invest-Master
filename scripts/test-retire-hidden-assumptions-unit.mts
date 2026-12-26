/**
 * Removing the Assumptions card must not change Retire math.
 * The engine still reads persisted withdrawal assumptions, else defaults.
 *   npx tsx --tsconfig tsconfig.json scripts/test-retire-hidden-assumptions-unit.mts
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { computeRetirementDashboard } from "../src/lib/retirement/dashboard.ts";
import {
  EXAMPLE_CAD_PER_USD,
  EXAMPLE_COUPLE_PLAN,
  EXAMPLE_COUPLE_YEAR,
} from "../src/lib/retirement/example-couple.ts";
import { normalizeRetirementPlan } from "../src/lib/retirement/normalize.ts";
import {
  computeRetirementProjections,
  nestEggAtRetirement,
} from "../src/lib/retirement/projections.ts";
import {
  compareWithdrawalOrders,
  resolveWithdrawalAssumptions,
  sharedTaxComparison,
} from "../src/lib/retirement/withdrawal-orders.ts";
import { DEFAULT_WITHDRAWAL_ASSUMPTIONS } from "../src/types/retirement.ts";

let failed = 0;
function assert(cond: boolean, msg: string) {
  if (!cond) {
    failed += 1;
    console.error(`FAIL ${msg}`);
  } else {
    console.log(`ok ${msg}`);
  }
}

function near(actual: number, expected: number, msg: string, tol = 1e-6) {
  assert(Math.abs(actual - expected) <= tol, `${msg} (got ${actual}, expected ${expected})`);
}

const plan = normalizeRetirementPlan(EXAMPLE_COUPLE_PLAN, {
  currentYear: EXAMPLE_COUPLE_YEAR,
});
const dash = computeRetirementDashboard(plan, { currentYear: EXAMPLE_COUPLE_YEAR });
const projections = computeRetirementProjections(plan, {
  currentYear: EXAMPLE_COUPLE_YEAR,
});
const comparison = compareWithdrawalOrders(plan, {
  currentYear: EXAMPLE_COUPLE_YEAR,
  cadPerUsd: EXAMPLE_CAD_PER_USD,
});
const resolved = resolveWithdrawalAssumptions(
  plan,
  EXAMPLE_CAD_PER_USD,
  EXAMPLE_COUPLE_YEAR,
);

assert(dash.verdict === "behind", "fixture stays behind");
assert(dash.freedomYear == null, "fixture has no invented retire year");
assert(dash.freedomAge == null, "fixture has no invented retire age");
near(dash.currentPortfolio, 1470588.2352941174, "fixture portfolio is unchanged");
near(dash.targetNestEgg ?? NaN, 2022058.8235294116, "fixture target is unchanged");
near(dash.projectedNestEgg ?? NaN, 1476470.588235294, "fixture nest egg at the date is unchanged");
near(dash.gapToday ?? NaN, -545588.2352941176, "fixture gap is unchanged");
assert(dash.depletionYear == null, "fixture still lasts past the plan end");
near(
  nestEggAtRetirement(projections, plan.retirementYear) ?? NaN,
  1476470.588235294,
  "fixture balance at the target age is unchanged",
);
near(
  projections[projections.length - 1]?.closingBalance ?? NaN,
  1167907.0265289862,
  "fixture ending balance is unchanged",
);

assert(resolved.unrealizedGainShare === 0.5, "default gain share stays 50%");
assert(resolved.capitalGainsInclusionRate === 0.5, "default inclusion stays 50%");
near(resolved.meltdownTargetIncome * EXAMPLE_CAD_PER_USD, 58523, "default meltdown target stays the published bracket", 0.02);
near(resolved.annualTfsaRoom * EXAMPLE_CAD_PER_USD, 7000, "default TFSA room stays the published limit", 0.02);

assert(comparison.status === "ready", "fixture withdrawal comparison is ready");
if (comparison.status === "ready") {
  const shared = sharedTaxComparison(comparison.orders);
  const expectedTax: Record<string, number> = {
    "rrsp-first": 356800.0819298237,
    "tfsa-last": 416302.19041243,
    "non-registered-first": 286907.5670342705,
    meltdown: 326952.1010277181,
  };
  for (const order of comparison.orders) {
    near(
      shared.taxes[order.id]?.totalTax ?? order.totals.totalTax,
      expectedTax[order.id] ?? NaN,
      `${order.id} tax is unchanged`,
      1e-4,
    );
  }
}

const persisted = normalizeRetirementPlan(
  {
    ...EXAMPLE_COUPLE_PLAN,
    withdrawalAssumptions: {
      ...DEFAULT_WITHDRAWAL_ASSUMPTIONS,
      unrealizedGainShare: 0.8,
      capitalGainsInclusionRate: 0.5,
      meltdownTargetIncome: 20_000,
      annualTfsaRoom: 3_000,
    },
  },
  { currentYear: EXAMPLE_COUPLE_YEAR },
);
assert(
  persisted.withdrawalAssumptions.unrealizedGainShare === 0.8,
  "a saved gain share is kept with no UI",
);
assert(
  persisted.withdrawalAssumptions.meltdownTargetIncome === 20_000,
  "a saved meltdown target is kept with no UI",
);
assert(
  persisted.withdrawalAssumptions.annualTfsaRoom === 3_000,
  "a saved TFSA room is kept with no UI",
);
const persistedResolved = resolveWithdrawalAssumptions(
  persisted,
  EXAMPLE_CAD_PER_USD,
  EXAMPLE_COUPLE_YEAR,
);
assert(persistedResolved.unrealizedGainShare === 0.8, "the engine reads the saved gain share");
assert(persistedResolved.meltdownTargetIncome === 20_000, "the engine reads the saved meltdown target");
assert(persistedResolved.annualTfsaRoom === 3_000, "the engine reads the saved TFSA room");

const persistedComparison = compareWithdrawalOrders(persisted, {
  currentYear: EXAMPLE_COUPLE_YEAR,
  cadPerUsd: EXAMPLE_CAD_PER_USD,
});
assert(persistedComparison.status === "ready", "a plan with saved assumptions still compares");
if (comparison.status === "ready" && persistedComparison.status === "ready") {
  const baseTax = comparison.orders.find((order) => order.id === "rrsp-first")?.totals.totalTax ?? 0;
  const savedTax =
    persistedComparison.orders.find((order) => order.id === "rrsp-first")?.totals.totalTax ?? 0;
  assert(savedTax !== baseTax, "saved assumptions still change tax; they are not reset to defaults");
}

const withdrawalUi = readFileSync(
  join(process.cwd(), "src/components/retirement/retirement-withdrawal-order.tsx"),
  "utf8",
);
assert(!withdrawalUi.includes("Generic tax parameters"), "the Assumptions card copy is gone");
assert(!withdrawalUi.includes("meltdown-target"), "meltdown target input is gone");
assert(!withdrawalUi.includes("tfsa-room"), "TFSA room input is gone");
assert(!withdrawalUi.includes("Unrealized gain share"), "gain share input is gone");
assert(!withdrawalUi.includes("Capital gains inclusion"), "inclusion input is gone");
assert(!withdrawalUi.includes("Bracket sources"), "bracket sources left the main withdrawal card");

const heroUi = readFileSync(
  join(process.cwd(), "src/components/retirement/retirement-verdict-hero.tsx"),
  "utf8",
);
assert(heroUi.includes("data-retire-hero"), "the hero summary is marked for smoke");
assert(heroUi.includes("hero-lead"), "the hero still uses the clean date surface");

if (failed > 0) {
  console.error(`\n${failed} assertion(s) failed`);
  process.exit(1);
}

console.log("\nHidden-assumptions retire tests passed");
