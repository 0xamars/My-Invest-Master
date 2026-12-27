/**
 * Pure helpers that turn cached FMP statements into dated narrative facts.
 * Never invents figures. Ranking prefers material revenue share.
 */
import type { JsonRow } from "@/lib/market-data/warehouse/types";
import { num, str } from "@/lib/market-data/fmp/client";
import {
  fyYoyGrowth,
  latestQuarterLabel,
  likeForLikeForwardGrowth,
  mrqYoyGrowth,
  ttmFcfMargin,
  ttmFreeCashFlow,
  ttmSum,
  ttmYoyGrowth,
} from "@/lib/market-data/warehouse/growth-math";
import type { AnalysisRecentEvent } from "@/lib/analysis/recent-events";
import type {
  NarrativeCashClass,
  NarrativeDatedFacts,
  NarrativeSegmentFact,
} from "@/lib/analysis/narrative/types";

const CYCLICAL_RE =
  /\b(auto|automobile|automotive|steel|airline|oil|gas|mining|copper|aluminum|chemical|semiconductor|homebuild|construction|hotel|lodging|shipping|commodity)\b/i;

function pick(row: JsonRow | null | undefined, ...keys: string[]): number | null {
  if (!row) return null;
  for (const key of keys) {
    const v = num(row[key]);
    if (v != null) return v;
  }
  return null;
}

function live(rows: JsonRow[] | null | undefined): JsonRow[] {
  return (rows ?? []).filter((r) => r && r.__empty !== true);
}

export function classifyCashFlow(input: {
  operatingCashFlow: number | null;
  capitalExpenditure: number | null;
  freeCashFlow: number | null;
  netIncome?: number | null;
}): NarrativeCashClass {
  const ocf = input.operatingCashFlow;
  const fcf = input.freeCashFlow;
  const capexAbs =
    input.capitalExpenditure == null
      ? null
      : Math.abs(input.capitalExpenditure);
  if (ocf != null && ocf > 0 && fcf != null && fcf < 0) {
    return "heavy_capex_generator";
  }
  if (
    ocf != null &&
    ocf > 0 &&
    capexAbs != null &&
    capexAbs > ocf * 0.6 &&
    (fcf == null || fcf < ocf * 0.4)
  ) {
    return "heavy_capex_generator";
  }
  if ((ocf != null && ocf < 0) || (fcf != null && fcf < 0 && (input.netIncome ?? 0) < 0)) {
    return "cash_burner";
  }
  if (ocf != null && ocf > 0 && (fcf == null || fcf >= 0)) return "converting";
  return "unknown";
}

export function shareCountDilutionYoy(
  incomeQuarter: JsonRow[],
  incomeAnnual: JsonRow[],
): number | null {
  const q = live(incomeQuarter);
  const latestQ = pick(
    q[0],
    "weightedAverageShsOutDil",
    "weightedAverageShsOutDiluted",
    "weightedAverageShsOut",
  );
  const yearAgoQ = pick(
    q[4],
    "weightedAverageShsOutDil",
    "weightedAverageShsOutDiluted",
    "weightedAverageShsOut",
  );
  if (latestQ != null && yearAgoQ != null && yearAgoQ !== 0) {
    return (latestQ - yearAgoQ) / Math.abs(yearAgoQ);
  }
  const a = live(incomeAnnual);
  const latestA = pick(
    a[0],
    "weightedAverageShsOutDil",
    "weightedAverageShsOutDiluted",
    "weightedAverageShsOut",
  );
  const priorA = pick(
    a[1],
    "weightedAverageShsOutDil",
    "weightedAverageShsOutDiluted",
    "weightedAverageShsOut",
  );
  if (latestA != null && priorA != null && priorA !== 0) {
    return (latestA - priorA) / Math.abs(priorA);
  }
  return null;
}

export function cashRunwayYears(input: {
  cash: number | null;
  freeCashFlow: number | null;
  operatingCashFlow: number | null;
}): number | null {
  if (input.cash == null || input.cash <= 0) return null;
  // Runway is a cash-burn concept. Positive operating cash funding capex is not burn.
  if (input.operatingCashFlow != null && input.operatingCashFlow > 0) return null;
  const burn =
    input.operatingCashFlow != null && input.operatingCashFlow < 0
      ? Math.abs(input.operatingCashFlow)
      : input.freeCashFlow != null && input.freeCashFlow < 0
        ? Math.abs(input.freeCashFlow)
        : null;
  if (burn == null || burn === 0) return null;
  const years = input.cash / burn;
  return Number.isFinite(years) ? years : null;
}

function segmentEntries(raw: unknown): Array<{ name: string; revenue: number }> {
  if (!raw) return [];
  const rows = Array.isArray(raw) ? raw : [raw];
  const latest = rows[0];
  if (!latest || typeof latest !== "object") return [];
  const row = latest as Record<string, unknown>;
  const blob =
    row.data && typeof row.data === "object" && !Array.isArray(row.data)
      ? (row.data as Record<string, unknown>)
      : row;
  const skip = new Set([
    "symbol",
    "date",
    "fiscalYear",
    "calendarYear",
    "period",
    "reportedCurrency",
    "cik",
    "data",
    "fillingDate",
    "acceptedDate",
  ]);
  const out: Array<{ name: string; revenue: number }> = [];
  for (const [name, value] of Object.entries(blob)) {
    if (skip.has(name)) continue;
    const revenue = num(value);
    if (revenue == null || revenue <= 0) continue;
    out.push({ name, revenue });
  }
  return out;
}

export function rankSegments(
  raw: unknown,
  kind: "product" | "geographic",
  minShare = 0.05,
  limit = 5,
): NarrativeSegmentFact[] {
  const entries = segmentEntries(raw);
  const total = entries.reduce((s, e) => s + e.revenue, 0);
  if (total <= 0) return [];
  return entries
    .map((e) => ({
      name: e.name,
      revenue: e.revenue,
      share: e.revenue / total,
      kind,
    }))
    .filter((e) => e.share >= minShare)
    .sort((a, b) => b.share - a.share)
    .slice(0, limit);
}

export function nextEarningsDateFromRows(
  rows: JsonRow[],
  asOf = new Date(),
): string | null {
  const today = asOf.toISOString().slice(0, 10);
  const dates = rows
    .map((row) => str(row.date) ?? str(row.fiscalDateEnding))
    .filter((d): d is string => Boolean(d && /^\d{4}-\d{2}-\d{2}/.test(d)))
    .map((d) => d.slice(0, 10))
    .filter((d) => d >= today)
    .sort();
  return dates[0] ?? null;
}

export function inferCompanyKind(input: {
  industry?: string | null;
  sector?: string | null;
  operatingMargin?: number | null;
  netMargin?: number | null;
  revenue?: number | null;
}): NarrativeDatedFacts["companyKind"] {
  if (
    (input.operatingMargin != null && input.operatingMargin < 0) ||
    (input.netMargin != null && input.netMargin < 0) ||
    (input.revenue != null && input.revenue <= 0)
  ) {
    return "unprofitable";
  }
  const blob = `${input.industry ?? ""} ${input.sector ?? ""}`;
  if (CYCLICAL_RE.test(blob)) return "cyclical";
  return "standard";
}

export function valuationLooksRich(input: {
  trailingPe: number | null;
  priceToSales: number | null;
  revenueGrowth: number | null;
  earningsPositive: boolean;
  fcfPositive: boolean;
}): boolean {
  if (!input.earningsPositive || !input.fcfPositive) {
    return input.priceToSales != null && input.priceToSales >= 12;
  }
  if (input.trailingPe == null || input.trailingPe <= 0) return false;
  const growthPct =
    input.revenueGrowth != null ? Math.abs(input.revenueGrowth) * 100 : null;
  if (growthPct != null && growthPct >= 20 && input.trailingPe <= growthPct) {
    return false;
  }
  if (input.trailingPe <= 18 && (growthPct == null || growthPct >= 10)) {
    return false;
  }
  return input.trailingPe >= 35;
}

function marginOf(
  row: JsonRow | null | undefined,
  kind: "gross" | "operating" | "net",
): number | null {
  const revenue = pick(row, "revenue");
  if (revenue == null || revenue === 0) return null;
  const value =
    kind === "gross"
      ? pick(row, "grossProfit")
      : kind === "operating"
        ? pick(row, "operatingIncome", "ebit")
        : pick(row, "netIncome");
  if (value == null) return null;
  return value / revenue;
}

function ttmMargin(
  quarters: JsonRow[],
  kind: "gross" | "operating" | "net",
  start = 0,
): number | null {
  const window = quarters.slice(start, start + 4);
  if (window.length < 4) return null;
  const revenue = ttmSum(window, "revenue");
  if (revenue == null || revenue === 0) return null;
  const key =
    kind === "gross"
      ? "grossProfit"
      : kind === "operating"
        ? "operatingIncome"
        : "netIncome";
  const value =
    kind === "operating"
      ? ttmSum(window, "operatingIncome", "ebit")
      : ttmSum(window, key);
  if (value == null) return null;
  return value / revenue;
}

export function buildDatedFacts(input: {
  currency?: string | null;
  updatedAt?: string | null;
  industry?: string | null;
  sector?: string | null;
  price?: number | null;
  week52High?: number | null;
  incomeQuarter: JsonRow[];
  incomeAnnual: JsonRow[];
  cashflowQuarter: JsonRow[];
  cashflowAnnual: JsonRow[];
  balanceQuarter: JsonRow[];
  fundamentals?: {
    trailingPE?: number | null;
    forwardPE?: number | null;
    priceToSales?: number | null;
    evToSales?: number | null;
    revenueEstimateGrowth?: number | null;
    earningsEstimateGrowth?: number | null;
    growthPeriod?: "ttm" | "mrq" | "fy" | null;
    totalCash?: number | null;
    totalDebt?: number | null;
    operatingCashflow?: number | null;
    capitalExpenditure?: number | null;
    freeCashflow?: number | null;
    grossMargins?: number | null;
    operatingMargins?: number | null;
    profitMargins?: number | null;
    totalRevenue?: number | null;
  } | null;
  fy1Revenue?: number | null;
  fy1Eps?: number | null;
  productSegments?: unknown;
  geoSegments?: unknown;
  earningsRows?: JsonRow[];
}): NarrativeDatedFacts {
  const incomeQ = live(input.incomeQuarter);
  const cashQ = live(input.cashflowQuarter);
  const incomeA = live(input.incomeAnnual);
  const cashA = live(input.cashflowAnnual);
  const balQ = live(input.balanceQuarter);
  const f = input.fundamentals ?? null;

  const revenueTtm = ttmYoyGrowth(incomeQ, "revenue");
  const revenueMrq = mrqYoyGrowth(incomeQ, "revenue");
  const earningsTtm = ttmYoyGrowth(incomeQ, "epsdiluted", "eps", "netIncome");
  const earningsMrq = mrqYoyGrowth(incomeQ, "epsdiluted", "eps", "netIncome");
  const fcfTtm =
    ttmYoyGrowth(cashQ, "freeCashFlow") ??
    (() => {
      if (cashQ.length < 8) return null;
      return likeForLikeForwardGrowth(
        ttmFreeCashFlow(cashQ),
        ttmFreeCashFlow(cashQ.slice(4, 8)),
      );
    })();
  const fcfMrq = mrqYoyGrowth(cashQ, "freeCashFlow");

  const growthPeriod =
    f?.growthPeriod ??
    (revenueTtm != null ? "ttm" : fyYoyGrowth(incomeA, "revenue") != null ? "fy" : null);

  const ocf =
    ttmSum(cashQ, "operatingCashFlow") ??
    f?.operatingCashflow ??
    pick(cashA[0], "operatingCashFlow");
  const capex =
    ttmSum(cashQ, "capitalExpenditure") ??
    f?.capitalExpenditure ??
    pick(cashA[0], "capitalExpenditure");
  const fcf =
    ttmFreeCashFlow(cashQ) ?? f?.freeCashflow ?? pick(cashA[0], "freeCashFlow");
  const netIncome = ttmSum(incomeQ, "netIncome") ?? pick(incomeA[0], "netIncome");

  const cash =
    pick(balQ[0], "cashAndShortTermInvestments", "cashAndCashEquivalents") ??
    f?.totalCash ??
    null;
  const debt = pick(balQ[0], "totalDebt") ?? f?.totalDebt ?? null;

  const lastFyRevenue = pick(incomeA[0], "revenue");
  const lastFyEps = pick(incomeA[0], "epsdiluted", "eps");
  const forwardRevenueGrowth =
    f?.revenueEstimateGrowth ??
    likeForLikeForwardGrowth(input.fy1Revenue ?? null, lastFyRevenue);
  const forwardEpsGrowth =
    f?.earningsEstimateGrowth ??
    likeForLikeForwardGrowth(input.fy1Eps ?? null, lastFyEps);

  const gross = ttmMargin(incomeQ, "gross") ?? f?.grossMargins ?? marginOf(incomeA[0], "gross");
  const operating =
    ttmMargin(incomeQ, "operating") ??
    f?.operatingMargins ??
    marginOf(incomeA[0], "operating");
  const net = ttmMargin(incomeQ, "net") ?? f?.profitMargins ?? marginOf(incomeA[0], "net");

  const price = input.price ?? null;
  const high = input.week52High ?? null;
  const pctOff52wHigh =
    price != null && high != null && high > 0 ? (price - high) / high : null;

  const dataThrough =
    latestQuarterLabel(incomeQ[0]) ?? latestQuarterLabel(incomeA[0]);
  const updated = (input.updatedAt ?? new Date().toISOString()).slice(0, 10);
  const updatedLabel = formatUpdatedDay(updated);
  const periodLabel = dataThrough
    ? `Data through ${dataThrough} · Updated ${updatedLabel}`
    : `Updated ${updatedLabel}`;

  const cashClass = classifyCashFlow({
    operatingCashFlow: ocf,
    capitalExpenditure: capex,
    freeCashFlow: fcf,
    netIncome,
  });

  const segments = [
    ...rankSegments(input.productSegments, "product"),
    ...rankSegments(input.geoSegments, "geographic", 0.12, 3),
  ];

  return {
    currency: input.currency ?? null,
    dataThrough,
    updatedAt: updated,
    periodLabel,
    growthPeriod,
    revenueGrowthTtm: revenueTtm ?? (growthPeriod === "fy" ? fyYoyGrowth(incomeA, "revenue") : null),
    revenueGrowthMrq: revenueMrq,
    earningsGrowthTtm: earningsTtm,
    earningsGrowthMrq: earningsMrq,
    fcfGrowthTtm: fcfTtm,
    fcfGrowthMrq: fcfMrq,
    forwardRevenueGrowth,
    forwardEpsGrowth,
    grossMargin: gross,
    operatingMargin: operating,
    netMargin: net,
    priorGrossMargin: ttmMargin(incomeQ, "gross", 4) ?? marginOf(incomeA[1], "gross"),
    priorOperatingMargin:
      ttmMargin(incomeQ, "operating", 4) ?? marginOf(incomeA[1], "operating"),
    priorNetMargin: ttmMargin(incomeQ, "net", 4) ?? marginOf(incomeA[1], "net"),
    operatingCashFlow: ocf,
    capitalExpenditure: capex,
    freeCashFlow: fcf,
    cashClass,
    revenue: ttmSum(incomeQ, "revenue") ?? f?.totalRevenue ?? lastFyRevenue,
    trailingPe: f?.trailingPE ?? null,
    forwardPe: f?.forwardPE ?? null,
    priceToSales: f?.priceToSales ?? null,
    evToSales: f?.evToSales ?? null,
    pctOff52wHigh,
    cashAndShortTermInvestments: cash,
    totalDebt: debt,
    shareCountDilutionYoy: shareCountDilutionYoy(incomeQ, incomeA),
    runwayYears: cashRunwayYears({
      cash,
      freeCashFlow: fcf,
      operatingCashFlow: ocf,
    }),
    nextEarningsDate: nextEarningsDateFromRows(input.earningsRows ?? []),
    segments,
    companyKind: inferCompanyKind({
      industry: input.industry,
      sector: input.sector,
      operatingMargin: operating,
      netMargin: net,
      revenue: ttmSum(incomeQ, "revenue") ?? f?.totalRevenue ?? lastFyRevenue,
    }),
  };
}

export function formatUpdatedDay(isoDay: string): string {
  const t = Date.parse(`${isoDay}T00:00:00Z`);
  if (!Number.isFinite(t)) return isoDay;
  return new Date(t).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function formatFactPct(value: number | null | undefined): string | null {
  if (value == null || !Number.isFinite(value)) return null;
  const pct = value * 100;
  const sign = pct > 0 ? "+" : "";
  return `${sign}${pct.toFixed(1)}%`;
}

export function formatFactMoney(
  value: number | null | undefined,
  currency: string | null | undefined,
): string | null {
  if (value == null || !Number.isFinite(value)) return null;
  const unit = currency?.trim() || "USD";
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (abs >= 1_000_000_000) {
    return `${sign}${unit} ${(abs / 1_000_000_000).toFixed(1)}B`;
  }
  if (abs >= 1_000_000) {
    return `${sign}${unit} ${(abs / 1_000_000).toFixed(1)}M`;
  }
  return `${sign}${unit} ${abs.toFixed(0)}`;
}

const ROUTINE_INSIDER_COUNT_RE =
  /\b(net insider|insider open-market|open-market (sales?|purchases?|selling|buying)|insiders?\b[\s\S]{0,48}\b(sales?|purchases?|selling|buying))\b/i;

/** Routine Form-4 sale/purchase counts are Summary filler, not a material event. */
export function isRoutineInsiderCountEvent(event: {
  type?: string | null;
  summary?: string | null;
}): boolean {
  if ((event.type ?? "") !== "insider") return false;
  const summary = event.summary ?? "";
  if (!summary.trim()) return true;
  return ROUTINE_INSIDER_COUNT_RE.test(summary);
}

/** Narrative Summary facts keep M&A and drop routine insider transaction counts. */
export function narrativeRecentEvents(
  events: AnalysisRecentEvent[] | null | undefined,
): AnalysisRecentEvent[] {
  return (events ?? []).filter((event) => !isRoutineInsiderCountEvent(event));
}

/** Keep ttmFcfMargin referenced for alignment tests. */
export { ttmFcfMargin };
