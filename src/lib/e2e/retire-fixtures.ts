import {
  EXAMPLE_COUPLE_PLAN,
  EXAMPLE_COUPLE_YEAR,
} from "@/lib/retirement/example-couple";
import { retirementYearFromAges } from "@/types/retirement";
import type { RetirementPlan } from "@/types/retirement";

/** Stable id so Playwright can open the fixture Retire plan. */
export const E2E_RETIRE_PLAN_ID = "00000000-0000-4000-8000-00000000e301";

const STAMP = "2026-01-15T00:00:00.000Z";

/**
 * Sample couples plan for fixture-mode screenshots and smoke.
 * Figures are invented. They are not a real household.
 */
export const E2E_RETIRE_PLAN: RetirementPlan = {
  ...EXAMPLE_COUPLE_PLAN,
  id: E2E_RETIRE_PLAN_ID,
  name: "Sample Retire plan",
  retirementYear: retirementYearFromAges(
    EXAMPLE_COUPLE_PLAN.currentAge,
    EXAMPLE_COUPLE_PLAN.retirementAge,
    EXAMPLE_COUPLE_YEAR,
  ),
  priceProjectionScenario: "expected",
  createdAt: STAMP,
  updatedAt: STAMP,
};

export function e2eRetirementPlanRows(): Array<{
  id: string;
  data: RetirementPlan;
}> {
  return [{ id: E2E_RETIRE_PLAN.id, data: E2E_RETIRE_PLAN }];
}
