/**
 * Narrow Retire chart ticks and unique withdrawal badges.
 *   npx tsx --tsconfig tsconfig.json scripts/test-retire-mobile-ties-unit.mts
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  buildProjectionXAxisTicks,
  formatProjectionAxisYear,
  milestoneCaptionRows,
  milestoneCaptionsCollide,
  milestoneYearRows,
  projectionAxisWidthPx,
  projectionMilestoneCaption,
  PROJECTION_TICK_MIN_GAP_PX,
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

const longYears = Array.from({ length: 49 }, (_, index) => 2026 + index);
const viewportPx = 390;
const axisWidthPx = projectionAxisWidthPx(viewportPx);
const longNarrow = buildProjectionXAxisTicks(longYears, true, {
  widthPx: viewportPx,
});
assert(longNarrow[0] === 2026, "2026-2074 narrow ticks keep the first year");
assert(
  longNarrow[longNarrow.length - 1] === 2074,
  "2026-2074 narrow ticks keep the last year",
);
assert(
  longNarrow.length >= 4 && longNarrow.length <= 5,
  `2026-2074 narrow ticks stay around 4-5 labels (got ${longNarrow.join(", ")})`,
);
assert(
  !longNarrow.includes(2030) || !longNarrow.includes(2026) || longNarrow[1]! - 2026 >= 8,
  "2026-2074 narrow ticks do not keep a decade year beside the first year",
);
assert(
  !longNarrow.includes(2070) || 2074 - longNarrow[longNarrow.length - 2]! >= 8,
  "2026-2074 narrow ticks do not keep a decade year beside the last year",
);

const yearGaps = longNarrow.slice(1).map((year, index) => year - longNarrow[index]!);
const minYearGap = Math.min(...yearGaps);
const maxYearGap = Math.max(...yearGaps);
assert(
  maxYearGap - minYearGap <= 2,
  `2026-2074 narrow ticks use a uniform step (gaps ${yearGaps.join(", ")})`,
);

function tickPixelX(year: number): number {
  return ((year - 2026) / (2074 - 2026)) * axisWidthPx;
}

for (let index = 1; index < longNarrow.length; index += 1) {
  const gapPx = tickPixelX(longNarrow[index]!) - tickPixelX(longNarrow[index - 1]!);
  assert(
    gapPx >= PROJECTION_TICK_MIN_GAP_PX,
    `2026-2074 labels stay at least ${PROJECTION_TICK_MIN_GAP_PX}px apart at 390px (got ${gapPx.toFixed(1)}px)`,
  );
}

const withMilestones = buildProjectionXAxisTicks(longYears, true, {
  widthPx: viewportPx,
  milestoneYears: [2035, 2068],
});
for (const tick of withMilestones) {
  for (const milestone of [2035, 2068]) {
    assert(tick !== milestone, `milestone year ${milestone} is not also a regular tick`);
    const gapPx = Math.abs(tickPixelX(tick) - tickPixelX(milestone));
    assert(
      gapPx >= PROJECTION_TICK_MIN_GAP_PX,
      `tick ${tick} stays ${PROJECTION_TICK_MIN_GAP_PX}px from milestone ${milestone} (got ${gapPx.toFixed(1)}px)`,
    );
  }
}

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
assert(
  chartUi.includes("buildProjectionXAxisTicks(yearValues, narrow"),
  "both Retire charts thin ticks on narrow widths",
);
assert(
  chartUi.includes('legendType="none"'),
  "the closing-balance fill is omitted from the legend",
);
assert(
  chartUi.includes('caption: "Depletion year"'),
  "depletion milestone caption uses sentence case",
);

assert(
  projectionMilestoneCaption("Target year", true) === "Target" &&
    projectionMilestoneCaption("Depletion year", true) === "Depletes",
  "narrow milestone captions shorten to Target and Depletes",
);
assert(
  projectionMilestoneCaption("Target year", false) === "Target year" &&
    projectionMilestoneCaption("Depletion Year", false) === "Depletion year",
  "wide milestone captions stay Target year and Depletion year",
);

// '49 and '57 sit about 46px apart on a 390px Retire chart.
assert(
  milestoneCaptionsCollide(120, "Target year", 166, "Depletion Year"),
  "full Target year and Depletion Year captions collide when 46px apart",
);
assert(
  !milestoneCaptionsCollide(120, "Target", 166, "Depletes"),
  "short Target and Depletes captions stay clear when 46px apart",
);
assert(
  milestoneCaptionsCollide(120, "Target", 148, "Depletes"),
  "short captions still collide when closer than their combined width",
);
assert(
  !milestoneCaptionsCollide(80, "Target year", 220, "Depletion year"),
  "distant milestone captions do not collide",
);

const collidingRows = milestoneCaptionRows([
  { pixelX: 120, caption: "Target year" },
  { pixelX: 166, caption: "Depletion Year" },
]);
assert(
  collidingRows[0] === 0 && collidingRows[1] === 1,
  "colliding milestone captions stagger onto two rows",
);
const closeYearRows = milestoneYearRows([
  { pixelX: 40, caption: "Target" },
  { pixelX: 58, caption: "Depletes" },
]);
assert(
  closeYearRows[0] === 0 && closeYearRows[1] === 1,
  "milestone years closer than 28px stagger onto two rows",
);
const closeCaptionRows = milestoneCaptionRows([
  { pixelX: 40, caption: "Target" },
  { pixelX: 58, caption: "Depletes" },
]);
assert(
  closeCaptionRows[0] === 0 && closeCaptionRows[1] === 1,
  "captions follow staggered milestone years onto the next row",
);
const clearRows = milestoneCaptionRows([
  { pixelX: 80, caption: "Target" },
  { pixelX: 220, caption: "Depletes" },
]);
assert(
  clearRows[0] === 0 && clearRows[1] === 0,
  "separated milestone captions stay on one row",
);

const labelUi = readFileSync(
  join(process.cwd(), "src/components/retirement/projection-x-axis-labels.tsx"),
  "utf8",
);
assert(
  labelUi.includes("milestoneCaptionRows") &&
    labelUi.includes("projectionMilestoneCaption"),
  "chart labels shorten and stagger colliding milestone captions",
);

if (failed > 0) {
  console.error(`\n${failed} assertion(s) failed`);
  process.exit(1);
}

console.log("\nRetire mobile and tie tests passed");
