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

export type Criterion = {
  id: CriterionId;
  group: WatchlistGroupId;
  label: string;
  direction: ScoreDirection;
  format: CriterionFormat;
  tone: CriterionTone;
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
    direction: "higher",
    format: "percent",
    tone: "change",
    scored: true,
  },
  {
    id: "salesCagr3y",
    group: "growth",
    label: "Sales growth per year, 3 years",
    direction: "higher",
    format: "percent",
    tone: "change",
    scored: true,
  },
  {
    id: "salesQuarterYoy",
    group: "growth",
    label: "Latest quarter vs a year ago",
    direction: "higher",
    format: "percent",
    tone: "change",
    scored: true,
  },
  {
    id: "epsGrowth",
    group: "growth",
    label: "EPS growth",
    direction: "higher",
    format: "percent",
    tone: "change",
    scored: true,
  },
  {
    id: "pe",
    group: "valuation",
    label: "Price / earnings",
    direction: "lower",
    format: "multiple",
    tone: "plain",
    scored: true,
  },
  {
    id: "ps",
    group: "valuation",
    label: "Price / sales",
    direction: "lower",
    format: "multiple",
    tone: "plain",
    scored: true,
  },
  {
    id: "pb",
    group: "valuation",
    label: "Price / book value",
    direction: "lower",
    format: "multiple",
    tone: "plain",
    scored: true,
  },
  {
    id: "pfcf",
    group: "valuation",
    label: "Price / cash profit",
    direction: "lower",
    format: "multiple",
    tone: "plain",
    scored: true,
  },
  {
    id: "peg",
    group: "valuation",
    label: "Price / earnings vs growth",
    direction: "lower",
    format: "multiple",
    tone: "plain",
    scored: true,
  },
  {
    id: "forwardPe",
    group: "valuation",
    label: "Price / expected earnings",
    direction: "lower",
    format: "multiple",
    tone: "plain",
    scored: true,
  },
  {
    id: "fcfYield",
    group: "valuation",
    label: "Cash-profit yield",
    direction: "higher",
    format: "percent",
    tone: "plain",
    scored: true,
  },
  {
    id: "grossMargin",
    group: "profitability",
    label: "Gross margin",
    direction: "higher",
    format: "percent",
    tone: "plain",
    scored: true,
  },
  {
    id: "operatingMargin",
    group: "profitability",
    label: "Operating margin",
    direction: "higher",
    format: "percent",
    tone: "plain",
    scored: true,
  },
  {
    id: "netMargin",
    group: "profitability",
    label: "Profit margin",
    direction: "higher",
    format: "percent",
    tone: "plain",
    scored: true,
  },
  {
    id: "roic",
    group: "profitability",
    label: "Return on invested capital",
    direction: "higher",
    format: "percent",
    tone: "plain",
    scored: true,
  },
  {
    id: "sbcToSales",
    group: "profitability",
    label: "Stock pay as % of sales",
    direction: "lower",
    format: "percent",
    tone: "plain",
    scored: true,
  },
  {
    id: "shareCountGrowth",
    group: "profitability",
    label: "Share count growth",
    direction: "lower",
    format: "percent",
    tone: "change",
    scored: true,
  },
  {
    id: "currentRatio",
    group: "balance",
    label: "Short-term bills covered",
    direction: "higher",
    format: "multiple",
    tone: "plain",
    scored: true,
  },
  {
    id: "interestCoverage",
    group: "balance",
    label: "Interest covered by earnings",
    direction: "higher",
    format: "multiple",
    tone: "plain",
    scored: true,
  },
  {
    id: "debtToEquity",
    group: "balance",
    label: "Debt vs equity",
    direction: "lower",
    format: "multiple",
    tone: "plain",
    scored: true,
  },
  {
    id: "altmanZ",
    group: "balance",
    label: "Altman score",
    direction: "higher",
    format: "score",
    tone: "plain",
    scored: true,
  },
  {
    id: "piotroski",
    group: "balance",
    label: "Piotroski score",
    direction: "higher",
    format: "score",
    tone: "plain",
    scored: true,
  },
  {
    id: "below1yHigh",
    group: "momentum",
    label: "Below 1-year high",
    direction: "higher",
    format: "percent",
    tone: "change",
    scored: true,
  },
  {
    id: "belowHistoryHigh",
    group: "momentum",
    label: "Below 6-year high",
    direction: "higher",
    format: "percent",
    tone: "change",
    scored: true,
  },
  {
    id: "perf1m",
    group: "momentum",
    label: "1-month change",
    direction: "higher",
    format: "percent",
    tone: "change",
    scored: true,
  },
  {
    id: "perf3m",
    group: "momentum",
    label: "3-month change",
    direction: "higher",
    format: "percent",
    tone: "change",
    scored: true,
  },
  {
    id: "perf6m",
    group: "momentum",
    label: "6-month change",
    direction: "higher",
    format: "percent",
    tone: "change",
    scored: true,
  },
  {
    id: "perf1y",
    group: "momentum",
    label: "1-year change",
    direction: "higher",
    format: "percent",
    tone: "change",
    scored: true,
  },
  {
    id: "perf5y",
    group: "momentum",
    label: "5-year change",
    direction: "higher",
    format: "percent",
    tone: "change",
    scored: true,
  },
  {
    id: "vsAvg50",
    group: "momentum",
    label: "Vs 50-day average",
    direction: "higher",
    format: "percent",
    tone: "change",
    scored: true,
  },
  {
    id: "vsAvg200",
    group: "momentum",
    label: "Vs 200-day average",
    direction: "higher",
    format: "percent",
    tone: "change",
    scored: true,
  },
  {
    id: "targetConsensus",
    group: "analyst",
    label: "Average target",
    direction: "higher",
    format: "money",
    tone: "plain",
    scored: false,
  },
  {
    id: "targetHigh",
    group: "analyst",
    label: "High target",
    direction: "higher",
    format: "money",
    tone: "plain",
    scored: false,
  },
  {
    id: "targetLow",
    group: "analyst",
    label: "Low target",
    direction: "higher",
    format: "money",
    tone: "plain",
    scored: false,
  },
  {
    id: "roomToTarget",
    group: "analyst",
    label: "Room to analyst target",
    direction: "higher",
    format: "percent",
    tone: "change",
    scored: true,
  },
  {
    id: "analystMix",
    group: "analyst",
    label: "Analyst mix",
    direction: "higher",
    format: "mix",
    tone: "plain",
    scored: true,
  },
  {
    id: "marketCap",
    group: "size",
    label: "Company size",
    direction: "higher",
    format: "money",
    tone: "plain",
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
