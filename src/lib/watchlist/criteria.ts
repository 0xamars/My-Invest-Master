/**
 * Watchlist comparison columns. Labels stay plain.
 * Price is not a criterion: it always shows beside company size.
 * Company size always shows. The Size toggle only adds it to the match.
 */

export const WATCHLIST_GROUP_IDS = [
  "growth",
  "valuation",
  "profitability",
  "balance",
  "momentum",
  "analyst",
  "size",
] as const;

export type WatchlistGroupId = (typeof WATCHLIST_GROUP_IDS)[number];

export type CriterionId =
  | "salesGrowth1y"
  | "salesCagr3y"
  | "salesQuarterYoy"
  | "epsGrowth"
  | "pe"
  | "ps"
  | "pb"
  | "pfcf"
  | "peg"
  | "forwardPe"
  | "fcfYield"
  | "grossMargin"
  | "operatingMargin"
  | "netMargin"
  | "roic"
  | "sbcToSales"
  | "shareCountGrowth"
  | "currentRatio"
  | "interestCoverage"
  | "debtToEquity"
  | "altmanZ"
  | "piotroski"
  | "below1yHigh"
  | "belowHistoryHigh"
  | "perf1m"
  | "perf3m"
  | "perf6m"
  | "perf1y"
  | "perf5y"
  | "vsAvg50"
  | "vsAvg200"
  | "targetConsensus"
  | "targetHigh"
  | "targetLow"
  | "roomToTarget"
  | "analystMix"
  | "marketCap";

export type ScoreDirection = "higher" | "lower";

export type CriterionFormat =
  | "percent"
  | "multiple"
  | "score"
  | "money"
  | "mix";

export type CriterionTone = "change" | "plain";

export type ColorScaleKind = "higher-green" | "higher-red" | "none";

export type Criterion = {
  id: CriterionId;
  group: WatchlistGroupId;
  label: string;
  /** Compact desktop header. Full `label` stays in the tooltip and on cards. */
  shortLabel: string;
  direction: ScoreDirection;
  format: CriterionFormat;
  tone: CriterionTone;
  /**
   * Column text color vs the rest of this list.
   * higher-green agrees with direction "higher"; higher-red with "lower".
   */
  colorScale: ColorScaleKind;
  /**
   * Valuation multiples at or below zero are not cheap.
   * Negatives use the weakest red text and stay out of the positive percentile rank.
   */
  negativeIsWorst: boolean;
  /** Absolute prices are shown and are left out of the match. */
  scored: boolean;
};

export const GROUP_LABELS: Record<WatchlistGroupId, string> = {
  growth: "Growth",
  valuation: "Valuation",
  profitability: "Profitability",
  balance: "Balance sheet",
  momentum: "Momentum",
  analyst: "Analyst views",
  size: "Size",
};

export const CRITERIA: readonly Criterion[] = [
  {
    id: "salesGrowth1y",
    group: "growth",
    label: "Sales growth last year",
    shortLabel: "Sales 1Y",
    direction: "higher",
    format: "percent",
    tone: "change",
    colorScale: "higher-green",
    negativeIsWorst: false,
    scored: true,
  },
  {
    id: "salesCagr3y",
    group: "growth",
    label: "Sales growth per year, 3 years",
    shortLabel: "Sales 3Y CAGR",
    direction: "higher",
    format: "percent",
    tone: "change",
    colorScale: "higher-green",
    negativeIsWorst: false,
    scored: true,
  },
  {
    id: "salesQuarterYoy",
    group: "growth",
    label: "Latest quarter vs a year ago",
    shortLabel: "Qtr YoY",
    direction: "higher",
    format: "percent",
    tone: "change",
    colorScale: "higher-green",
    negativeIsWorst: false,
    scored: true,
  },
  {
    id: "epsGrowth",
    group: "growth",
    label: "EPS growth",
    shortLabel: "EPS growth",
    direction: "higher",
    format: "percent",
    tone: "change",
    colorScale: "higher-green",
    negativeIsWorst: false,
    scored: true,
  },
  {
    id: "pe",
    group: "valuation",
    label: "Price / earnings",
    shortLabel: "P/E",
    direction: "lower",
    format: "multiple",
    tone: "plain",
    colorScale: "higher-red",
    negativeIsWorst: true,
    scored: true,
  },
  {
    id: "ps",
    group: "valuation",
    label: "Price / sales",
    shortLabel: "P/S",
    direction: "lower",
    format: "multiple",
    tone: "plain",
    colorScale: "higher-red",
    negativeIsWorst: true,
    scored: true,
  },
  {
    id: "pb",
    group: "valuation",
    label: "Price / book value",
    shortLabel: "P/B",
    direction: "lower",
    format: "multiple",
    tone: "plain",
    colorScale: "higher-red",
    negativeIsWorst: true,
    scored: true,
  },
  {
    id: "pfcf",
    group: "valuation",
    label: "Price / cash profit",
    shortLabel: "P/FCF",
    direction: "lower",
    format: "multiple",
    tone: "plain",
    colorScale: "higher-red",
    negativeIsWorst: true,
    scored: true,
  },
  {
    id: "peg",
    group: "valuation",
    label: "Price / earnings vs growth",
    shortLabel: "PEG",
    direction: "lower",
    format: "multiple",
    tone: "plain",
    colorScale: "higher-red",
    negativeIsWorst: true,
    scored: true,
  },
  {
    id: "forwardPe",
    group: "valuation",
    label: "Price / expected earnings",
    shortLabel: "Fwd P/E",
    direction: "lower",
    format: "multiple",
    tone: "plain",
    colorScale: "higher-red",
    negativeIsWorst: true,
    scored: true,
  },
  {
    id: "fcfYield",
    group: "valuation",
    label: "Cash-profit yield",
    shortLabel: "FCF yield",
    direction: "higher",
    format: "percent",
    tone: "plain",
    colorScale: "higher-green",
    negativeIsWorst: false,
    scored: true,
  },
  {
    id: "grossMargin",
    group: "profitability",
    label: "Gross margin",
    shortLabel: "Gross mgn",
    direction: "higher",
    format: "percent",
    tone: "plain",
    colorScale: "higher-green",
    negativeIsWorst: false,
    scored: true,
  },
  {
    id: "operatingMargin",
    group: "profitability",
    label: "Operating margin",
    shortLabel: "Op mgn",
    direction: "higher",
    format: "percent",
    tone: "plain",
    colorScale: "higher-green",
    negativeIsWorst: false,
    scored: true,
  },
  {
    id: "netMargin",
    group: "profitability",
    label: "Profit margin",
    shortLabel: "Net mgn",
    direction: "higher",
    format: "percent",
    tone: "plain",
    colorScale: "higher-green",
    negativeIsWorst: false,
    scored: true,
  },
  {
    id: "roic",
    group: "profitability",
    label: "Return on invested capital",
    shortLabel: "ROIC",
    direction: "higher",
    format: "percent",
    tone: "plain",
    colorScale: "higher-green",
    negativeIsWorst: false,
    scored: true,
  },
  {
    id: "sbcToSales",
    group: "profitability",
    label: "Stock pay as % of sales",
    shortLabel: "SBC % sales",
    direction: "lower",
    format: "percent",
    tone: "plain",
    colorScale: "higher-red",
    negativeIsWorst: false,
    scored: true,
  },
  {
    id: "shareCountGrowth",
    group: "profitability",
    label: "Share count growth",
    shortLabel: "Share growth",
    direction: "lower",
    format: "percent",
    tone: "change",
    colorScale: "higher-red",
    negativeIsWorst: false,
    scored: true,
  },
  {
    id: "currentRatio",
    group: "balance",
    label: "Short-term bills covered",
    shortLabel: "Current ratio",
    direction: "higher",
    format: "multiple",
    tone: "plain",
    colorScale: "higher-green",
    negativeIsWorst: false,
    scored: true,
  },
  {
    id: "interestCoverage",
    group: "balance",
    label: "Interest covered by earnings",
    shortLabel: "Int. cover",
    direction: "higher",
    format: "multiple",
    tone: "plain",
    colorScale: "higher-green",
    negativeIsWorst: false,
    scored: true,
  },
  {
    id: "debtToEquity",
    group: "balance",
    label: "Debt vs equity",
    shortLabel: "Debt/Equity",
    direction: "lower",
    format: "multiple",
    tone: "plain",
    colorScale: "higher-red",
    negativeIsWorst: false,
    scored: true,
  },
  {
    id: "altmanZ",
    group: "balance",
    label: "Altman score",
    shortLabel: "Altman Z",
    direction: "higher",
    format: "score",
    tone: "plain",
    colorScale: "higher-green",
    negativeIsWorst: false,
    scored: true,
  },
  {
    id: "piotroski",
    group: "balance",
    label: "Piotroski score",
    shortLabel: "Piotroski",
    direction: "higher",
    format: "score",
    tone: "plain",
    colorScale: "higher-green",
    negativeIsWorst: false,
    scored: true,
  },
  {
    id: "below1yHigh",
    group: "momentum",
    label: "Below 1-year high",
    shortLabel: "vs 1Y high",
    direction: "higher",
    format: "percent",
    tone: "change",
    colorScale: "higher-green",
    negativeIsWorst: false,
    scored: true,
  },
  {
    id: "belowHistoryHigh",
    group: "momentum",
    label: "Below 6-year high",
    shortLabel: "vs ATH",
    direction: "higher",
    format: "percent",
    tone: "change",
    colorScale: "higher-green",
    negativeIsWorst: false,
    scored: true,
  },
  {
    id: "perf1m",
    group: "momentum",
    label: "1-month change",
    shortLabel: "1M",
    direction: "higher",
    format: "percent",
    tone: "change",
    colorScale: "higher-green",
    negativeIsWorst: false,
    scored: true,
  },
  {
    id: "perf3m",
    group: "momentum",
    label: "3-month change",
    shortLabel: "3M",
    direction: "higher",
    format: "percent",
    tone: "change",
    colorScale: "higher-green",
    negativeIsWorst: false,
    scored: true,
  },
  {
    id: "perf6m",
    group: "momentum",
    label: "6-month change",
    shortLabel: "6M",
    direction: "higher",
    format: "percent",
    tone: "change",
    colorScale: "higher-green",
    negativeIsWorst: false,
    scored: true,
  },
  {
    id: "perf1y",
    group: "momentum",
    label: "1-year change",
    shortLabel: "1Y",
    direction: "higher",
    format: "percent",
    tone: "change",
    colorScale: "higher-green",
    negativeIsWorst: false,
    scored: true,
  },
  {
    id: "perf5y",
    group: "momentum",
    label: "5-year change",
    shortLabel: "5Y",
    direction: "higher",
    format: "percent",
    tone: "change",
    colorScale: "higher-green",
    negativeIsWorst: false,
    scored: true,
  },
  {
    id: "vsAvg50",
    group: "momentum",
    label: "Vs 50-day average",
    shortLabel: "vs 50D",
    direction: "higher",
    format: "percent",
    tone: "change",
    colorScale: "higher-green",
    negativeIsWorst: false,
    scored: true,
  },
  {
    id: "vsAvg200",
    group: "momentum",
    label: "Vs 200-day average",
    shortLabel: "vs 200D",
    direction: "higher",
    format: "percent",
    tone: "change",
    colorScale: "higher-green",
    negativeIsWorst: false,
    scored: true,
  },
  {
    id: "targetConsensus",
    group: "analyst",
    label: "Average target",
    shortLabel: "Avg target",
    direction: "higher",
    format: "money",
    tone: "plain",
    colorScale: "none",
    negativeIsWorst: false,
    scored: false,
  },
  {
    id: "targetHigh",
    group: "analyst",
    label: "High target",
    shortLabel: "High target",
    direction: "higher",
    format: "money",
    tone: "plain",
    colorScale: "none",
    negativeIsWorst: false,
    scored: false,
  },
  {
    id: "targetLow",
    group: "analyst",
    label: "Low target",
    shortLabel: "Low target",
    direction: "higher",
    format: "money",
    tone: "plain",
    colorScale: "none",
    negativeIsWorst: false,
    scored: false,
  },
  {
    id: "roomToTarget",
    group: "analyst",
    label: "Room to analyst target",
    shortLabel: "Upside",
    direction: "higher",
    format: "percent",
    tone: "change",
    colorScale: "higher-green",
    negativeIsWorst: false,
    scored: true,
  },
  {
    id: "analystMix",
    group: "analyst",
    label: "Analyst mix",
    shortLabel: "Analyst mix",
    direction: "higher",
    format: "mix",
    tone: "plain",
    colorScale: "higher-green",
    negativeIsWorst: false,
    scored: true,
  },
  {
    id: "marketCap",
    group: "size",
    label: "Company size",
    shortLabel: "Mkt cap",
    direction: "higher",
    format: "money",
    tone: "plain",
    colorScale: "none",
    negativeIsWorst: false,
    scored: true,
  },
];

const BY_ID = new Map(CRITERIA.map((criterion) => [criterion.id, criterion]));

export function criterionById(id: CriterionId): Criterion {
  const found = BY_ID.get(id);
  if (!found) throw new Error(`Unknown criterion ${id}`);
  return found;
}

export type WatchlistGroupPrefs = Record<WatchlistGroupId, boolean>;

/** Growth, valuation, and profitability start on. The rest start off. */
export function defaultWatchlistGroups(): WatchlistGroupPrefs {
  return {
    growth: true,
    valuation: true,
    profitability: true,
    balance: false,
    momentum: false,
    analyst: false,
    size: false,
  };
}

export function parseWatchlistGroups(raw: unknown): WatchlistGroupPrefs {
  const groups = defaultWatchlistGroups();
  if (!raw || typeof raw !== "object") return groups;
  const source = (raw as { groups?: unknown }).groups;
  if (!source || typeof source !== "object") return groups;
  const record = source as Record<string, unknown>;
  for (const id of WATCHLIST_GROUP_IDS) {
    if (typeof record[id] === "boolean") groups[id] = record[id];
  }
  return groups;
}

/** Columns that follow the toggles. Company size is not in this list. */
export function toggledCriteria(groups: WatchlistGroupPrefs): Criterion[] {
  return CRITERIA.filter(
    (criterion) => criterion.id !== "marketCap" && groups[criterion.group],
  );
}

export function scoredCriteria(groups: WatchlistGroupPrefs): Criterion[] {
  return CRITERIA.filter(
    (criterion) => criterion.scored && groups[criterion.group],
  );
}

export const MATCH_SCORE_HELP =
  "Match ranks this list only, using the columns you turned on. A higher number means it ranked higher on those columns. It is not advice.";

export const COMPARE_EMPTY_TITLE = "Add a ticker to start comparing";
