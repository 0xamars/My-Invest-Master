/**
 * Forecast chart geometry, pill collision, and consensus needle (no live FMP).
 *   npx tsx --tsconfig tsconfig.json scripts/test-forecast-chart-unit.mts
 */
import {
  avoidPillCollisions,
  consensusNeedle,
  downsampleForecastHistory,
  forecastConeKind,
  forecastPillText,
  layoutForecastPills,
  normalizeForecastHistory,
  priceTargetSummarySentence,
  targetDelta,
  FORECAST_HISTORY_MS,
} from "../src/lib/analysis/forecast-chart.ts";
import type { ForecastRatings } from "../src/lib/analysis/forecast.ts";

let failed = 0;
function assert(cond: boolean, msg: string) {
  if (!cond) {
    failed += 1;
    console.error(`FAIL ${msg}`);
  } else {
    console.log(`ok ${msg}`);
  }
}

const now = Date.parse("2026-12-27T00:00:00Z");
const day = 24 * 60 * 60 * 1000;
const bars = [];
for (let i = 800; i >= 0; i -= 1) {
  bars.push({
    time: now - i * day,
    close: 100 + Math.sin(i / 20) * 8,
  });
}

const sampled = downsampleForecastHistory(bars, now);
assert(sampled.length >= 50 && sampled.length <= 120, "2Y history downsamples to weekly-scale points");
assert(sampled[0]!.time >= now - FORECAST_HISTORY_MS - day, "downsample drops bars older than 2Y");
assert(
  sampled[sampled.length - 1]!.time === bars[bars.length - 1]!.time,
  "downsample keeps the latest close",
);
assert(
  sampled.every((p, i) => i === 0 || p.time >= sampled[i - 1]!.time),
  "downsample stays chronological",
);

assert(downsampleForecastHistory([], now).length === 0, "empty history stays empty");
assert(
  normalizeForecastHistory([{ time: now, close: 10 }, { time: "bad", close: -1 }]).length === 1,
  "normalize drops invalid history rows",
);

const closePills = layoutForecastPills({
  current: 508,
  low: 525,
  average: 562,
  high: 601,
  domain: { min: 480, max: 640 },
  top: 12,
  height: 220,
  pillHeight: 22,
  gap: 4,
});
assert(closePills.length === 4, "four pills when max/avg/current/min exist");
const ordered = [...closePills].sort((a, b) => a.y - b.y);
for (let i = 1; i < ordered.length; i += 1) {
  const gap = ordered[i]!.y - ordered[i - 1]!.y;
  assert(gap >= 25.9, `close prices keep pill gap (${ordered[i - 1]!.id}→${ordered[i]!.id} ${gap.toFixed(2)})`);
}
assert(
  closePills.every((p) => p.y >= 12 + 11 && p.y <= 12 + 220 - 11),
  "pills stay inside the plot",
);

const stacked = avoidPillCollisions(
  [
    { id: "max", price: 10, anchorY: 40 },
    { id: "avg", price: 10, anchorY: 41 },
    { id: "current", price: 10, anchorY: 42 },
    { id: "min", price: 10, anchorY: 43 },
  ],
  { minY: 20, maxY: 200, gap: 24 },
);
const stackedYs = stacked.map((p) => p.y).sort((a, b) => a - b);
assert(
  stackedYs[1]! - stackedYs[0]! >= 24 &&
    stackedYs[2]! - stackedYs[1]! >= 24 &&
    stackedYs[3]! - stackedYs[2]! >= 24,
  "identical anchors still separate",
);

assert(forecastConeKind(100, 120, 180) === "above", "Min > Current is an all-above cone");
assert(forecastConeKind(100, 40, 90) === "below", "Max < Current is an all-below cone");
assert(forecastConeKind(100, 80, 140) === "split", "targets straddling Current split the cone");
assert(forecastConeKind(null, 80, 140) === "none", "missing Current skips the cone");
assert(forecastConeKind(100, null, 140) === "none", "missing min skips the cone");

const strongBuy: ForecastRatings = {
  strongBuy: 20,
  buy: 0,
  hold: 0,
  sell: 0,
  strongSell: 0,
  consensus: "Strong Buy",
  total: 20,
};
const buyNeedle = consensusNeedle(strongBuy);
assert(buyNeedle != null && Math.abs(buyNeedle.angleDeg - 0) < 0.01, "all Strong Buy points the needle right");
assert(buyNeedle?.label === "Strong Buy", "Strong Buy label");

const strongSell: ForecastRatings = {
  strongBuy: 0,
  buy: 0,
  hold: 0,
  sell: 0,
  strongSell: 12,
  consensus: null,
  total: 12,
};
const sellNeedle = consensusNeedle(strongSell);
assert(sellNeedle != null && Math.abs(sellNeedle.angleDeg - 180) < 0.01, "all Strong Sell points the needle left");
assert(sellNeedle?.label === "Strong Sell", "Strong Sell label from score");

const hold: ForecastRatings = {
  strongBuy: 0,
  buy: 0,
  hold: 10,
  sell: 0,
  strongSell: 0,
  consensus: "Hold",
  total: 10,
};
const holdNeedle = consensusNeedle(hold);
assert(holdNeedle != null && Math.abs(holdNeedle.angleDeg - 90) < 0.01, "all Hold points the needle up");

const mixed: ForecastRatings = {
  strongBuy: 2,
  buy: 58,
  hold: 16,
  sell: 3,
  strongSell: 0,
  consensus: "Buy",
  total: 79,
};
const mixedNeedle = consensusNeedle(mixed);
assert(mixedNeedle != null && mixedNeedle.angleDeg < 90 && mixedNeedle.angleDeg > 0, "Buy-weighted needle sits on the buy side");
assert(mixedNeedle?.label === "Buy", "provider consensus label is kept");
assert(consensusNeedle(null) == null, "missing ratings skip the needle");
assert(
  consensusNeedle({
    strongBuy: 0,
    buy: 0,
    hold: 0,
    sell: 0,
    strongSell: 0,
    consensus: null,
    total: 0,
  }) == null,
  "zero analysts skip the needle",
);

assert(
  priceTargetSummarySentence({
    analystsCount: 84,
    high: 500,
    low: 218,
    formatPrice: (n) => n.toFixed(2),
  }) ===
    "The 84 analysts offering 1-year price forecasts have a max estimate of 500.00 and a min estimate of 218.00.",
  "summary uses real analyst count and min/max",
);
assert(
  priceTargetSummarySentence({
    analystsCount: null,
    high: 500,
    low: 218,
    formatPrice: (n) => n.toFixed(2),
  }) ===
    "Analysts offering 1-year price forecasts have a max estimate of 500.00 and a min estimate of 218.00.",
  "summary omits invented analyst count",
);
assert(
  priceTargetSummarySentence({
    analystsCount: 10,
    high: null,
    low: 218,
    formatPrice: (n) => n.toFixed(2),
  }) == null,
  "summary omitted when max is missing",
);

const delta = targetDelta(225.3, 141.83);
assert(delta != null && Math.abs(delta.pct - 0.5885) < 0.001, "avg vs current percent");
assert(targetDelta(225.3, null) == null, "delta omitted without current price");
assert(
  forecastPillText({ id: "current", price: 141.83, current: 141.83 }) === "Current | 141.83",
  "current pill omits percent",
);
assert(
  forecastPillText({ id: "max", price: 360, current: 141.83 }).startsWith("Max +"),
  "max pill includes percent delta",
);

if (failed) {
  console.error(`\n${failed} assertion(s) failed`);
  process.exit(1);
}
console.log("\nall forecast chart unit checks passed");
