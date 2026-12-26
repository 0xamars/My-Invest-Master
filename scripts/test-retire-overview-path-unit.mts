/**
 * Retire overview still uses Invest holdings plus Ready to Assign.
 *   npx tsx --tsconfig tsconfig.json scripts/test-retire-overview-path-unit.mts
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { buildDesignFixture } from "../src/lib/admin/design-fixture.ts";
import { leftoverPresenceFromBudgetPlans } from "../src/lib/invest/leftover.ts";
import { computeRetirementDashboard } from "../src/lib/retirement/dashboard.ts";
import {
  bindFreedomPathPlan,
  bookPresenceFromPortfolio,
  pickFreedomLever,
} from "../src/lib/retirement/freedom-path.ts";
import { normalizeRetirementPlan } from "../src/lib/retirement/normalize.ts";
import {
  computeProjectionYDomain,
  projectionYTicks,
} from "../src/lib/retirement/chart-data.ts";
import { formatProjectionCompactMoney } from "../src/lib/retirement/format.ts";
import { DEFAULT_FX_RATES } from "../src/types/currency.ts";

let failed = 0;
function assert(cond: boolean, msg: string) {
  if (!cond) {
    failed += 1;
    console.error(`FAIL ${msg}`);
  } else {
    console.log(`ok ${msg}`);
  }
}

function near(actual: number, expected: number, msg: string, tol = 1e-4) {
  assert(
    Math.abs(actual - expected) <= tol,
    `${msg} (got ${actual}, expected ${expected})`,
  );
}

const now = new Date("2026-12-26T12:00:00.000Z");
const fixture = buildDesignFixture({ now });
const leftover = leftoverPresenceFromBudgetPlans([fixture.budget]);
const book = bookPresenceFromPortfolio(fixture.portfolio);
const assumptions = normalizeRetirementPlan(fixture.retire, { currentYear: 2026 });
const overview = bindFreedomPathPlan(
  assumptions,
  leftover,
  book,
  {},
  DEFAULT_FX_RATES,
);
const overviewDash = computeRetirementDashboard(overview, { currentYear: 2026 });
const savedDash = computeRetirementDashboard(assumptions, { currentYear: 2026 });

assert(overview.assets.length === 7, "overview path is the six holdings plus Ready to Assign");
assert(
  overview.assets.every((asset) => asset.symbol !== "SAMPLE"),
  "overview path does not use the saved plan funds",
);
assert(overview.annualContribution === 0, "overview path does not invent annual savings");
assert(overview.incomeStreams.length === 0, "overview path does not invent income");
assert(overviewDash.verdict === "behind", "overview fixture stays behind");
assert(overviewDash.freedomYear == null, "overview fixture has no invented retire year");
near(overviewDash.gapToday ?? NaN, -1194484.609588511, "overview gap matches pre-declutter behavior");
near(
  overviewDash.projectedNestEgg ?? NaN,
  10885.100119711402,
  "overview at-the-date balance matches pre-declutter behavior",
);
assert(overviewDash.requiredGrowthRate === 21.5, "overview still needs 21.5% a year");
near(overviewDash.currentPortfolio, 22433, "overview portfolio is holdings plus Ready to Assign");
assert(
  pickFreedomLever(leftover, book, overviewDash) === "spend-less",
  "overview lever stays spend less when the path is behind",
);

assert(
  Math.abs((savedDash.gapToday ?? 0) - (overviewDash.gapToday ?? 0)) > 1,
  "saved-plan gap is a different number from the overview path",
);
assert(
  savedDash.requiredGrowthRate !== overviewDash.requiredGrowthRate,
  "saved-plan growth need is a different number from the overview path",
);

const homeSrc = readFileSync(
  join(process.cwd(), "src/components/retire/retire-home-content.tsx"),
  "utf8",
);
assert(
  homeSrc.includes("bindFreedomPathPlan(assumptions, leftover, book, prices, rates)"),
  "overview still binds Invest holdings and Ready to Assign",
);
assert(
  !homeSrc.includes("path: savedPlan"),
  "overview does not swap in the saved plan assets",
);

const domain = computeProjectionYDomain(
  [
    {
      year: 2026,
      yearLabel: "2026",
      openingBalance: 1_800_000,
      closingBalance: 1_900_000,
      balanceAfterAppreciation: 1_900_000,
      assetAppreciation: 100_000,
      lifestyleSpending: 0,
      contribution: 0,
      income: 0,
      portfolioWithdrawal: 0,
      netChange: 100_000,
    },
    {
      year: 2027,
      yearLabel: "2027",
      openingBalance: 1_900_000,
      closingBalance: 2_050_000,
      balanceAfterAppreciation: 2_050_000,
      assetAppreciation: 150_000,
      lifestyleSpending: 0,
      contribution: 0,
      income: 0,
      portfolioWithdrawal: 0,
      netChange: 150_000,
    },
  ],
  "total-closing",
  [],
  [4_000_000],
);
assert(domain[1] < 4_000_000, "a distant target does not stretch the axis to the target");
const ticks = projectionYTicks(domain);
const labels = ticks.map((tick) => formatProjectionCompactMoney(tick, "USD", DEFAULT_FX_RATES));
assert(new Set(labels).size === labels.length, "y-axis compact labels are unique");
assert(
  formatProjectionCompactMoney(1_500_000, "USD", DEFAULT_FX_RATES) !==
    formatProjectionCompactMoney(2_000_000, "USD", DEFAULT_FX_RATES),
  "1.5 million and 2 million do not share a compact label",
);

const withdrawalUi = readFileSync(
  join(process.cwd(), "src/components/retirement/retirement-withdrawal-order.tsx"),
  "utf8",
);
assert(
  withdrawalUi.includes("uniqueHighestEstate"),
  "highest ending estate badge requires a unique max",
);

const chartUi = readFileSync(
  join(process.cwd(), "src/components/retirement/retirement-plan-projections-chart.tsx"),
  "utf8",
);
assert(chartUi.includes('assets.length === 1 ? "asset" : "assets"'), "chart pluralizes asset");

if (failed > 0) {
  console.error(`\n${failed} assertion(s) failed`);
  process.exit(1);
}

console.log("\nRetire overview path tests passed");
