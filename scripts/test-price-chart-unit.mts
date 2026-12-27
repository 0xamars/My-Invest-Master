/**
 * Company Price chart ranges: slice, delta, downsample, latest session.
 *   npx tsx --tsconfig tsconfig.json scripts/test-price-chart-unit.mts
 */
import { parseFmpMarketTime } from "../src/lib/market-data/fmp/history.ts";
import {
  DEFAULT_PRICE_CHART_RANGE,
  downsampleWeekly,
  historyCoversRange,
  latestSessionPoints,
  parsePriceChartRange,
  pickPriceChartTicks,
  periodDelta,
  prepareChartPoints,
  priceChartPeriodLabel,
  slicePointsToRange,
  ytdStartMs,
} from "../src/lib/analysis/price-chart.ts";

function assert(condition: unknown, message: string) {
  if (!condition) throw new Error(message);
}

const day = 24 * 60 * 60 * 1000;
const now = Date.parse("2026-12-27T18:00:00Z");

function dailySeries(count: number, startClose = 100, step = 0.25) {
  const points = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    points.push({
      time: now - i * day,
      close: startClose + (count - 1 - i) * step,
    });
  }
  return points;
}

assert(
  parseFmpMarketTime("2026-12-25") === Date.parse("2026-12-25T00:00:00Z"),
  "daily FMP dates stay UTC midnight",
);
assert(
  new Date(parseFmpMarketTime("2026-12-25 09:30:00")).toLocaleTimeString("en-US", {
    timeZone: "America/New_York",
    hour: "numeric",
    minute: "2-digit",
  }) === "9:30 AM",
  "naive FMP intraday stamps are America/New_York",
);

assert(parsePriceChartRange(null) === "1Y", "missing range defaults to 1Y");
assert(parsePriceChartRange("MAX") === "MAX", "MAX is a valid range");
assert(parsePriceChartRange("2Y") === DEFAULT_PRICE_CHART_RANGE, "unknown range falls back to 1Y");
assert(priceChartPeriodLabel("1D") === "Latest session", "1D label is Latest session");
assert(priceChartPeriodLabel("YTD") === "YTD", "YTD keeps its short label");

const year = dailySeries(400, 80, 0.1);
const week = slicePointsToRange(year, "1W", now);
assert(week.length >= 7 && week.length <= 9, "1W keeps about a week of daily closes");
assert(week[0]!.time >= now - 8 * day, "1W starts inside the 8-day window");

const month = slicePointsToRange(year, "1M", now);
assert(month.length >= 30 && month.length <= 36, "1M keeps about a month of closes");

const quarter = slicePointsToRange(year, "3M", now);
assert(quarter[0]!.time >= now - 100 * day, "3M starts inside the lookback");

const ytd = slicePointsToRange(year, "YTD", now);
assert(ytd[0]!.time >= ytdStartMs(now), "YTD starts on or after Jan 1 UTC");
assert(ytd.every((point) => point.time >= Date.UTC(2026, 0, 1)), "YTD drops prior-year bars");

const oneYear = slicePointsToRange(year, "1Y", now);
assert(oneYear.length >= 2, "1Y has a usable series");
assert(oneYear[0]!.time >= now - 400 * day, "1Y stays inside the 400-day window");

const fiveYearBars = dailySeries(2000, 40, 0.02);
const fiveYear = prepareChartPoints(fiveYearBars, "5Y", now);
assert(fiveYear.length < fiveYearBars.length, "5Y downsamples daily bars");
assert(fiveYear.length <= 280, "5Y weekly series stays compact");
assert(fiveYear[0]!.time === slicePointsToRange(fiveYearBars, "5Y", now)[0]!.time, "5Y keeps the first in-range close");
assert(
  fiveYear[fiveYear.length - 1]!.close === fiveYearBars[fiveYearBars.length - 1]!.close,
  "5Y keeps the latest close",
);

const maxPoints = prepareChartPoints(fiveYearBars, "MAX", now);
assert(maxPoints.length < fiveYearBars.length, "MAX downsamples");
assert(maxPoints[0]!.close === fiveYearBars[0]!.close, "MAX keeps the earliest close");

const delta = periodDelta([
  { time: now - day, close: 100 },
  { time: now, close: 112.4 },
]);
assert(delta != null, "delta needs two closes");
assert(Math.abs((delta?.change ?? 0) - 12.4) < 1e-9, "dollar change is last minus first");
assert(Math.abs((delta?.changePercent ?? 0) - 12.4) < 1e-9, "percent change is vs the first close");

const down = periodDelta([
  { time: now - day, close: 50 },
  { time: now, close: 45 },
]);
assert((down?.change ?? 0) < 0, "a lower last close is a negative dollar change");
assert(Math.abs((down?.changePercent ?? 0) + 10) < 1e-9, "percent decline is -10");

assert(periodDelta([]) === null, "empty series has no delta");
assert(periodDelta([{ time: now, close: 10 }]) === null, "a single close has no delta");
assert(
  periodDelta([
    { time: now - day, close: 0 },
    { time: now, close: 10 },
  ]) === null,
  "a non-positive start close is rejected",
);

assert(slicePointsToRange([], "1Y", now).length === 0, "empty history stays empty");
assert(
  slicePointsToRange([{ time: now, close: 12 }], "1M", now).length === 1,
  "a single bar is not padded",
);
const short = slicePointsToRange(
  [
    { time: now - 2 * day, close: 10 },
    { time: now - day, close: 11 },
  ],
  "5Y",
  now,
);
assert(short.length === 2, "short history keeps the real closes");

const weekly = downsampleWeekly(dailySeries(21, 20, 1));
assert(weekly.length < 21, "weekly downsample reduces point count");
assert(weekly[0]!.close === 20, "weekly downsample keeps the first close");
assert(weekly[weekly.length - 1]!.close === 40, "weekly downsample keeps the last close");
assert(downsampleWeekly([]).length === 0, "empty downsample stays empty");
assert(
  downsampleWeekly([{ time: now, close: 9 }]).length === 1,
  "single-point downsample stays single",
);

const fridayMorning = Date.parse("2026-12-25T15:00:00Z");
const fridayClose = Date.parse("2026-12-25T20:55:00Z");
const thursday = Date.parse("2026-12-24T20:55:00Z");
const session = latestSessionPoints([
  { time: thursday, close: 10 },
  { time: fridayMorning, close: 11 },
  { time: fridayClose, close: 12 },
]);
assert(session.length === 2, "latest session drops the prior day");
assert(session[0]!.close === 11 && session[1]!.close === 12, "latest session keeps Friday bars");

const sundayNow = Date.parse("2026-12-27T18:00:00Z");
const weekendSlice = slicePointsToRange(
  [
    { time: thursday, close: 10 },
    { time: fridayMorning, close: 11 },
    { time: fridayClose, close: 12 },
  ],
  "1D",
  sundayNow,
);
assert(weekendSlice.length === 2, "1D still shows Friday when markets are closed Sunday");

assert(
  historyCoversRange(dailySeries(30), "5Y", now) === false,
  "one month of bars does not cover 5Y",
);
assert(
  historyCoversRange(fiveYearBars, "5Y", now) === true,
  "a long daily series covers 5Y",
);
assert(
  historyCoversRange(dailySeries(400), "MAX", now) === false,
  "about a year of bars does not cover MAX",
);

const tickSource = dailySeries(285, 180, 0.03);
const ticks = pickPriceChartTicks(tickSource, 5);
assert(ticks.length === 5, "axis keeps five ticks on a long series");
assert(ticks[0] === tickSource[0]!.time, "axis ticks start at the first point");
assert(
  ticks[ticks.length - 1] === tickSource[tickSource.length - 1]!.time,
  "axis ticks end at the last point",
);
assert(new Set(ticks).size === ticks.length, "axis ticks stay unique");
assert(
  pickPriceChartTicks(tickSource.slice(0, 3), 5).length === 3,
  "short series keeps every timestamp as a tick",
);

console.log("price chart unit tests passed");
