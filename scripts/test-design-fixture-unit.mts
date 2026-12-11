/**
 * Design-account fixture only. The generic sample stays a placeholder.
 *   npx tsx --tsconfig tsconfig.json scripts/test-design-fixture-unit.mts
 */
import { buildSampleDataset, sampleBudgetLeftoverIsZero } from "../src/lib/admin/demo-data.ts";
import { computeRetirementDashboard } from "../src/lib/retirement/dashboard.ts";
import {
  DESIGN_FIXTURE_EMAIL,
  buildDesignFixture,
  designFixtureHasContent,
} from "../src/lib/admin/design-fixture.ts";

function assert(condition: unknown, message: string) {
  if (!condition) throw new Error(message);
}

const now = new Date("2026-12-11T12:00:00.000Z");
assert(designFixtureHasContent(now), "design fixture has holdings, months, and Retire inputs");
const fixture = buildDesignFixture({ now });
assert(fixture.portfolio.holdings.length >= 6, "six or more holdings");
assert(fixture.budget.transactions.length >= 12, "a few months of transactions");
assert(
  new Set(fixture.budget.transactions.map((tx) => tx.categoryId).filter(Boolean)).size >= 5,
  "several envelopes are used",
);
assert(!fixture.retire.incomeStreams.length, "the fixture does not invent income streams");
assert(fixture.retire.retirementYear === 2026 + (65 - 42), "the Retire year is derived from the ages");
assert(fixture.retire.assets.length === 2, "the plan chart is the two saved funds");
const dash = computeRetirementDashboard(fixture.retire, { currentYear: 2026 });
assert(
  dash.projectedNestEggToday != null &&
    dash.targetNestEgg != null &&
    dash.projectedNestEggToday / dash.targetNestEgg >= 0.2,
  "the saved plan is at least 20% of the target, so Home does not round it to 0%",
);
const text = JSON.stringify(fixture);
assert(!/ynab|simply wall st/i.test(text), "fixture does not name other products");
assert(DESIGN_FIXTURE_EMAIL.includes("+test1@"), "fixture is for the design test address");

const sample = buildSampleDataset({ now });
assert(sampleBudgetLeftoverIsZero(sample), "the generic sample still has zero Ready to Assign");
assert(sample.retire.currentAge === null, "the generic sample still does not set an age");

console.log("design fixture ok");
