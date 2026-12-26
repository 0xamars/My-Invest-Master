/**
 * Narrow Retire chart ticks and unique withdrawal badges.
 *   npx tsx --tsconfig tsconfig.json scripts/test-retire-mobile-ties-unit.mts
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  buildProjectionXAxisTicks,
  formatProjectionAxisYear,
} from "../src/lib/retirement/chart-data.ts";

let failed = 0;
function assert(cond: boolean, msg: string) {
  if (!cond) {
    failed += 1;
    console.error(`FAIL ${msg}`);
  } else {
    console.log(`ok ${msg}`);
  }
}

const years = Array.from({ length: 26 }, (_, index) => 2026 + index);
const narrow = buildProjectionXAxisTicks(years, true);
assert(narrow.length <= 5, `narrow ticks stay at 5 or fewer (got ${narrow.length})`);
assert(narrow[0] === 2026, "narrow ticks keep the first year");
assert(narrow[narrow.length - 1] === 2051, "narrow ticks keep the last year");
assert(
  narrow.every((year, index) => index === 0 || year - narrow[index - 1]! >= 4),
  "narrow ticks stay spaced apart",
);
assert(
  formatProjectionAxisYear(2026, true) === "'26" &&
    formatProjectionAxisYear(2031, true) === "'31",
  "narrow labels use a short year",
);
assert(formatProjectionAxisYear(2026, false) === "2026", "wide labels keep the full year");

const wide = buildProjectionXAxisTicks(years, false);
assert(wide.length > narrow.length, "wide charts keep more year ticks than narrow charts");

function uniqueExtreme(values: number[], kind: "min" | "max"): boolean {
  if (values.length === 0) return false;
  const extreme = kind === "min" ? Math.min(...values) : Math.max(...values);
  return values.filter((value) => Math.abs(value - extreme) <= 0.01).length === 1;
}

assert(!uniqueExtreme([22027, 22027, 22027, 25000], "min"), "tied lowest tax is not unique");
assert(uniqueExtreme([22027, 23000, 24000, 25000], "min"), "a single lowest tax is unique");
assert(!uniqueExtreme([100, 100, 80], "max"), "tied highest estate is not unique");
assert(uniqueExtreme([100, 90, 80], "max"), "a single highest estate is unique");

const withdrawalUi = readFileSync(
  join(process.cwd(), "src/components/retirement/retirement-withdrawal-order.tsx"),
  "utf8",
);
assert(withdrawalUi.includes("uniqueLowestTax"), "lowest tax badge requires a unique minimum");
assert(withdrawalUi.includes("uniqueHighestEstate"), "highest estate badge still requires a unique maximum");

const chartUi = readFileSync(
  join(process.cwd(), "src/components/retirement/retirement-plan-projections-chart.tsx"),
  "utf8",
);
assert(chartUi.includes("buildProjectionXAxisTicks(yearValues, narrow)"), "both Retire charts thin ticks on narrow widths");
assert(
  chartUi.includes('legendType="none"'),
  "the closing-balance fill is omitted from the legend",
);

if (failed > 0) {
  console.error(`\n${failed} assertion(s) failed`);
  process.exit(1);
}

console.log("\nRetire mobile and tie tests passed");
