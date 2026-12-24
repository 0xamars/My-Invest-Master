import { nearestFutureEstimate } from "@/lib/market-data/warehouse/estimate-outlook";
import {
  CRITERIA,
  type CriterionId,
} from "@/lib/watchlist/criteria";
import {
  belowHighRatio,
  percentPointsToRatio,
  quarterVsYearAgo,
  salesCagr,
  versusAverageRatio,
  type DatedAmount,
} from "@/lib/watchlist/math";

export type CellKind = "value" | "missing" | "na";

export type CriterionCell = {
  kind: CellKind;
  value: number | null;
  text: string | null;
};

export type AssembleInput = {
  asset: "stock" | "crypto";
  price: number | null;
  marketCap: number | null;
  yearHigh: number | null;
  priceAvg50: number | null;
  priceAvg200: number | null;
  ratios: Row | null;
  keyMetrics: Row | null;
  growthRows: Row[];
  incomeAnnual: Row[];
  incomeQuarter: Row[];
  estimates: Row[];
  scores: Row | null;
  street: Row | null;
  quoteChange: Row | null;
  highestClose: number | null;
  /** Ignored for crypto. Fundamentals are always blank. */
  asOf?: string | null;
};

type Row = Record<string, unknown>;

function num(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function pick(row: Row | null, key: string): number | null {
  if (!row) return null;
  const direct = num(row[key]);
  if (direct != null) return direct;
  if (key.endsWith("TTM")) return num(row[key.slice(0, -3)]);
  return num(row[`${key}TTM`]);
}

function dateOf(row: Row): string {
  const raw = row.date ?? row.fiscalDateEnding ?? row.calendarYear;
  if (typeof raw !== "string" || !raw.trim()) return "";
  const text = raw.trim();
  if (/^\d{4}$/.test(text)) return `${text}-12-31`;
  return text.slice(0, 10);
}

function valueCell(value: number | null, text: string | null = null): CriterionCell {
  if (value == null || !Number.isFinite(value)) {
    return { kind: "missing", value: null, text };
  }
  return { kind: "value", value, text };
}

function naCell(): CriterionCell {
  return { kind: "na", value: null, text: null };
}

function missingCell(): CriterionCell {
  return { kind: "missing", value: null, text: null };
}

function newestWith(rows: Row[], keys: string[]): Row | null {
  const matches = rows
    .filter(
      (row) =>
        row.__empty !== true && keys.some((key) => num(row[key]) != null),
    )
    .map((row) => ({ row, date: dateOf(row) }));
  matches.sort((a, b) => b.date.localeCompare(a.date));
  return matches[0]?.row ?? null;
}

function statementSeries(rows: Row[], limit: number): DatedAmount[] {
  const sorted = rows
    .filter((row) => row.__empty !== true)
    .map((row) => ({ row, date: dateOf(row) }))
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, limit);
  return sorted.map(({ row, date }) => ({
    value: num(row.revenue),
    date: date || null,
  }));
}

function nested(row: Row | null, key: string): Row | null {
  if (!row) return null;
  const value = row[key];
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Row;
  }
  return null;
}

function targetRow(street: Row | null): Row | null {
  const nestedTarget = nested(street, "consensus");
  if (
    nestedTarget &&
    (nestedTarget.targetConsensus != null ||
      nestedTarget.targetHigh != null ||
      nestedTarget.targetLow != null)
  ) {
    return nestedTarget;
  }
  if (
    street &&
    (street.targetConsensus != null ||
      street.targetHigh != null ||
      street.targetLow != null)
  ) {
    return street;
  }
  return nestedTarget;
}

function gradesRow(street: Row | null): Row | null {
  const nestedGrades = nested(street, "grades");
  if (
    nestedGrades &&
    (nestedGrades.strongBuy != null ||
      nestedGrades.buy != null ||
      nestedGrades.hold != null ||
      nestedGrades.sell != null ||
      nestedGrades.strongSell != null)
  ) {
    return nestedGrades;
  }
  if (
    street &&
    (street.strongBuy != null ||
      street.buy != null ||
      street.hold != null ||
      street.sell != null ||
      street.strongSell != null)
  ) {
    return street;
  }
  return nestedGrades;
}

function analystMix(grades: Row | null): CriterionCell {
  if (!grades) return missingCell();
  const positiveParts = [num(grades.strongBuy), num(grades.buy)];
  const neutral = num(grades.hold);
  const negativeParts = [num(grades.sell), num(grades.strongSell)];
  const present = [...positiveParts, neutral, ...negativeParts].some(
    (value) => value != null,
  );
  if (!present) return missingCell();
  const positive =
    (positiveParts[0] ?? 0) + (positiveParts[1] ?? 0);
  const middle = neutral ?? 0;
  const negative = (negativeParts[0] ?? 0) + (negativeParts[1] ?? 0);
  const total = positive + middle + negative;
  if (total <= 0) return missingCell();
  return valueCell(
    positive / total,
    `${positive} positive · ${middle} neutral · ${negative} negative`,
  );
}

function quoteChangeRatio(row: Row | null, key: string): number | null {
  if (!row) return null;
  return percentPointsToRatio(num(row[key]));
}

function earningsMultiple(value: number | null, negativeEarnings: boolean): CriterionCell {
  if (negativeEarnings || (value != null && value < 0)) return naCell();
  if (value === 0) return missingCell();
  return valueCell(value);
}

/** A multiple of exactly 0 is missing data, not a real cheap reading. */
function multipleCell(value: number | null): CriterionCell {
  if (value === 0) return missingCell();
  return valueCell(value);
}

/**
 * Build every criterion cell from warehouse rows.
 * Crypto keeps price, company size, and quote momentum. Statement,
 * ratio, score, and analyst cells are dashes.
 */
export function assembleWatchlistCells(
  input: AssembleInput,
): Record<CriterionId, CriterionCell> {
  const crypto = input.asset === "crypto";
  const ratios = crypto ? null : input.ratios;
  const metrics = crypto ? null : input.keyMetrics;
  const growthRows = crypto ? [] : input.growthRows;
  const annual = crypto ? [] : statementSeries(input.incomeAnnual, 4);
  const quarter = crypto ? [] : statementSeries(input.incomeQuarter, 5);
  const estimates = crypto ? [] : input.estimates;
  const scores = crypto ? null : input.scores;
  const street = crypto ? null : input.street;
  const growth = newestWith(growthRows, [
    "revenueGrowth",
    "epsgrowth",
    "epsGrowth",
    "weightedAverageSharesDilutedGrowth",
  ]);
  const annualNetIncome = crypto
    ? null
    : (() => {
        const sorted = input.incomeAnnual
          .filter((row) => row.__empty !== true)
          .map((row) => ({ row, date: dateOf(row) }))
          .sort((a, b) => b.date.localeCompare(a.date));
        return num(sorted[0]?.row.netIncome);
      })();
  const negativeEarnings = annualNetIncome != null && annualNetIncome < 0;
  const pe = pick(ratios, "priceToEarningsRatioTTM");
  const target = targetRow(street);
  const targetConsensus = num(target?.targetConsensus);
  const fy1 = crypto
    ? null
    : nearestFutureEstimate(estimates, "annual");
  const forward =
    fy1?.epsAvg != null && fy1.epsAvg <= 0
      ? naCell()
      : input.price != null && fy1?.epsAvg != null && fy1.epsAvg > 0
        ? valueCell(input.price / fy1.epsAvg)
        : missingCell();

  const cells: Record<CriterionId, CriterionCell> = {
    salesGrowth1y: valueCell(pick(growth, "revenueGrowth")),
    salesCagr3y: valueCell(salesCagr(annual)),
    salesQuarterYoy: valueCell(quarterVsYearAgo(quarter)),
    epsGrowth: valueCell(pick(growth, "epsgrowth") ?? pick(growth, "epsGrowth")),
    pe: earningsMultiple(pe, negativeEarnings && (pe == null || pe < 0)),
    ps: multipleCell(pick(ratios, "priceToSalesRatioTTM")),
    pb: multipleCell(pick(ratios, "priceToBookRatioTTM")),
    pfcf: multipleCell(pick(ratios, "priceToFreeCashFlowRatioTTM")),
    peg: multipleCell(pick(ratios, "priceToEarningsGrowthRatioTTM")),
    forwardPe: forward.kind === "value" && forward.value === 0 ? missingCell() : forward,
    fcfYield: valueCell(pick(metrics, "freeCashFlowYieldTTM")),
    grossMargin: valueCell(pick(ratios, "grossProfitMarginTTM")),
    operatingMargin: valueCell(pick(ratios, "operatingProfitMarginTTM")),
    netMargin: valueCell(pick(ratios, "netProfitMarginTTM")),
    roic: valueCell(pick(metrics, "returnOnInvestedCapitalTTM")),
    sbcToSales: valueCell(pick(metrics, "stockBasedCompensationToRevenueTTM")),
    shareCountGrowth: valueCell(
      pick(growth, "weightedAverageSharesDilutedGrowth"),
    ),
    currentRatio: valueCell(pick(ratios, "currentRatioTTM")),
    interestCoverage: valueCell(pick(ratios, "interestCoverageRatioTTM")),
    debtToEquity: valueCell(pick(ratios, "debtToEquityRatioTTM")),
    altmanZ: valueCell(pick(scores, "altmanZScore")),
    piotroski: valueCell(pick(scores, "piotroskiScore")),
    below1yHigh: valueCell(belowHighRatio(input.price, input.yearHigh)),
    belowHistoryHigh: crypto
      ? missingCell()
      : valueCell(belowHighRatio(input.price, input.highestClose)),
    perf1m: valueCell(quoteChangeRatio(input.quoteChange, "1M")),
    perf3m: valueCell(quoteChangeRatio(input.quoteChange, "3M")),
    perf6m: valueCell(quoteChangeRatio(input.quoteChange, "6M")),
    perf1y: valueCell(quoteChangeRatio(input.quoteChange, "1Y")),
    perf5y: valueCell(quoteChangeRatio(input.quoteChange, "5Y")),
    vsAvg50: valueCell(versusAverageRatio(input.price, input.priceAvg50)),
    vsAvg200: valueCell(versusAverageRatio(input.price, input.priceAvg200)),
    targetConsensus: valueCell(targetConsensus),
    targetHigh: valueCell(num(target?.targetHigh)),
    targetLow: valueCell(num(target?.targetLow)),
    roomToTarget:
      input.price != null &&
      input.price > 0 &&
      targetConsensus != null &&
      Number.isFinite(targetConsensus)
        ? valueCell(targetConsensus / input.price - 1)
        : missingCell(),
    analystMix: analystMix(gradesRow(street)),
    marketCap: valueCell(input.marketCap),
  };

  for (const criterion of CRITERIA) {
    if (!cells[criterion.id]) cells[criterion.id] = missingCell();
  }
  return cells;
}
