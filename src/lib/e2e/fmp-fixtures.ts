import { toFmpEquitySymbol } from "@/lib/market/csv";

type FixtureOptions = {
  path: string;
  query?: Record<string, string | number | undefined | null>;
};

const KNOWN: Record<string, { name: string; price: number; exchange: string }> = {
  AAPL: { name: "Apple Inc.", price: 189.42, exchange: "NASDAQ" },
  NVDA: { name: "NVIDIA Corporation", price: 131.18, exchange: "NASDAQ" },
  AVGO: { name: "Broadcom Inc.", price: 172.4, exchange: "NASDAQ" },
  MSFT: { name: "Microsoft Corporation", price: 428.55, exchange: "NASDAQ" },
  "SHOP.TO": { name: "Shopify Inc.", price: 112.3, exchange: "TSX" },
  SPY: { name: "SPDR S&P 500 ETF Trust", price: 562.14, exchange: "NYSE" },
  XOM: { name: "Exxon Mobil Corporation", price: 118.4, exchange: "NYSE" },
  CVX: { name: "Chevron Corporation", price: 154.2, exchange: "NYSE" },
  NEM: { name: "Newmont Corporation", price: 108.5, exchange: "NYSE" },
  AEM: { name: "Agnico Eagle Mines Limited", price: 171.4, exchange: "NYSE" },
};

function symbolFrom(query: FixtureOptions["query"]): string {
  const raw = query?.symbol;
  return toFmpEquitySymbol(raw == null ? "" : String(raw));
}

function profile(symbol: string) {
  const row = KNOWN[symbol];
  if (!row) return [];
  return [
    {
      symbol,
      companyName: row.name,
      price: row.price,
      mktCap: 1_000_000_000_000,
      exchange: row.exchange,
      exchangeShortName: row.exchange,
      currency: symbol.endsWith(".TO") ? "CAD" : "USD",
      sector: symbol === "SPY" ? "ETF" : "Technology",
      industry: symbol === "SPY" ? "Asset Management" : "Software",
      description: `${row.name} fixture for tests. Educational, not advice.`,
      isEtf: symbol === "SPY",
      isFund: false,
      beta: 1.1,
    },
  ];
}

function quote(symbol: string) {
  const row = KNOWN[symbol];
  if (!row) return [];
  return [
    {
      symbol,
      name: row.name,
      price: row.price,
      change: 1.25,
      changePercentage: 0.66,
      changesPercentage: 0.66,
      marketCap:
        symbol === "NVDA"
          ? 3_200_000_000_000
          : symbol === "MSFT"
            ? 3_100_000_000_000
            : symbol === "AAPL"
              ? 2_900_000_000_000
              : 1_000_000_000_000,
      volume: 1_000_000,
      avgVolume: 2_000_000,
      dayLow: row.price - 1,
      dayHigh: row.price + 1,
      yearLow: row.price * 0.8,
      yearHigh: row.price * 1.2,
      exchange: row.exchange,
      currency: symbol.endsWith(".TO") ? "CAD" : "USD",
    },
  ];
}

function history(symbol: string) {
  const row = KNOWN[symbol];
  if (!row) return [];
  const bars = [];
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  for (let i = 2920; i >= 0; i -= 1) {
    const date = new Date(today);
    date.setUTCDate(today.getUTCDate() - i);
    if (date.getUTCDay() === 0 || date.getUTCDay() === 6) continue;
    const wobble = Math.sin(i / 9) * 4;
    const close = Number((row.price + wobble - i * 0.02).toFixed(2));
    const iso = date.toISOString().slice(0, 10);
    bars.push({
      symbol,
      date: iso,
      open: close - 0.4,
      high: close + 0.6,
      low: close - 0.8,
      close,
      price: close,
      volume: 1_500_000,
    });
  }
  return bars;
}

function latestWeekdayUtc(from = new Date()): Date {
  const date = new Date(from);
  date.setUTCHours(0, 0, 0, 0);
  while (date.getUTCDay() === 0 || date.getUTCDay() === 6) {
    date.setUTCDate(date.getUTCDate() - 1);
  }
  return date;
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

/** Latest cash session in 15-min steps so 1D has real fixture bars. */
function intradaySession(symbol: string, stepMinutes: number) {
  const row = KNOWN[symbol];
  if (!row) return [];
  const session = latestWeekdayUtc();
  const isoDay = session.toISOString().slice(0, 10);
  const bars = [];
  const openMinutes = 9 * 60 + 30;
  const closeMinutes = 16 * 60;
  let i = 0;
  for (let minute = openMinutes; minute <= closeMinutes; minute += stepMinutes) {
    const hour = Math.floor(minute / 60);
    const min = minute % 60;
    const wobble = Math.sin(i / 4) * 0.8;
    const close = Number((row.price + wobble).toFixed(2));
    bars.push({
      symbol,
      date: `${isoDay} ${pad2(hour)}:${pad2(min)}:00`,
      open: close - 0.1,
      high: close + 0.2,
      low: close - 0.2,
      close,
      volume: 80_000,
    });
    i += 1;
  }
  return bars;
}

/** Generic statement years for Past-tab charts. 2018 is omitted so Unknown years stay visible. */
const STATEMENT_YEARS = [
  2025, 2024, 2023, 2022, 2021, 2020, 2019, 2017, 2016, 2015,
] as const;

function statementScale(symbol: string): number {
  if (symbol === "NVDA") return 1.4;
  if (symbol === "MSFT") return 1.2;
  if (symbol === "AAPL") return 1.1;
  if (symbol === "SHOP.TO") return 0.08;
  return 1;
}

function annualIncome(symbol: string) {
  if (!KNOWN[symbol] || symbol === "SPY") return [];
  const scale = statementScale(symbol);
  return STATEMENT_YEARS.map((year, index) => {
    const age = STATEMENT_YEARS.length - 1 - index;
    const revenue = Math.round((42_000_000_000 + age * 6_400_000_000) * scale);
    const lossYear = year === 2019;
    const netIncome = lossYear
      ? Math.round(-2_400_000_000 * scale)
      : Math.round(revenue * (0.12 + age * 0.008));
    const grossProfit = Math.round(revenue * (0.38 + age * 0.006));
    const operatingIncome = lossYear
      ? Math.round(-800_000_000 * scale)
      : Math.round(revenue * (0.16 + age * 0.007));
    const shares = 1_000_000_000;
    return {
      symbol,
      date: `${year}-12-31`,
      calendarYear: String(year),
      fiscalYear: String(year),
      period: "FY",
      revenue,
      grossProfit,
      operatingIncome,
      ebit: operatingIncome,
      netIncome,
      epsdiluted: Number((netIncome / shares).toFixed(2)),
      eps: Number((netIncome / shares).toFixed(2)),
      weightedAverageShsOutDil: shares,
      weightedAverageShsOut: shares,
    };
  });
}

function annualCashflow(symbol: string) {
  if (!KNOWN[symbol] || symbol === "SPY") return [];
  const scale = statementScale(symbol);
  return STATEMENT_YEARS.map((year, index) => {
    const age = STATEMENT_YEARS.length - 1 - index;
    const revenue = Math.round((42_000_000_000 + age * 6_400_000_000) * scale);
    const freeCashFlow =
      year === 2019
        ? Math.round(-1_100_000_000 * scale)
        : Math.round(revenue * (0.1 + age * 0.005));
    return {
      symbol,
      date: `${year}-12-31`,
      calendarYear: String(year),
      fiscalYear: String(year),
      period: "FY",
      operatingCashFlow: freeCashFlow + Math.round(1_800_000_000 * scale),
      capitalExpenditure: Math.round(-1_800_000_000 * scale),
      freeCashFlow,
      stockBasedCompensation: Math.round(900_000_000 * scale),
    };
  });
}

function annualBalance(symbol: string) {
  if (!KNOWN[symbol] || symbol === "SPY") return [];
  const scale = statementScale(symbol);
  return STATEMENT_YEARS.map((year) => ({
    symbol,
    date: `${year}-12-31`,
    calendarYear: String(year),
    fiscalYear: String(year),
    period: "FY",
    cashAndCashEquivalents: Math.round(18_000_000_000 * scale),
    cashAndShortTermInvestments: Math.round(22_000_000_000 * scale),
    totalDebt: Math.round(9_000_000_000 * scale),
    totalCurrentAssets: Math.round(40_000_000_000 * scale),
    totalCurrentLiabilities: Math.round(16_000_000_000 * scale),
    totalNonCurrentLiabilities: Math.round(12_000_000_000 * scale),
    totalStockholdersEquity: Math.round(55_000_000_000 * scale),
    totalEquity: Math.round(55_000_000_000 * scale),
    totalAssets: Math.round(90_000_000_000 * scale),
  }));
}

function quarterIncome(symbol: string) {
  if (!KNOWN[symbol] || symbol === "SPY") return [];
  const scale = statementScale(symbol);
  const quarters = [
    { year: 2025, q: 4, month: "12" },
    { year: 2025, q: 3, month: "09" },
    { year: 2025, q: 2, month: "06" },
    { year: 2025, q: 1, month: "03" },
    { year: 2024, q: 4, month: "12" },
    { year: 2024, q: 3, month: "09" },
    { year: 2024, q: 2, month: "06" },
    { year: 2024, q: 1, month: "03" },
  ];
  return quarters.map((item, index) => {
    const revenue = Math.round((24_000_000_000 + (8 - index) * 400_000_000) * scale);
    const netIncome = Math.round(revenue * 0.18);
    return {
      symbol,
      date: `${item.year}-${item.month}-28`,
      calendarYear: String(item.year),
      fiscalYear: String(item.year),
      period: `Q${item.q}`,
      revenue,
      netIncome,
      epsdiluted: Number((netIncome / 1_000_000_000).toFixed(2)),
      eps: Number((netIncome / 1_000_000_000).toFixed(2)),
    };
  });
}

function search(query: string) {
  const needle = query.trim().toUpperCase();
  if (!needle) return [];
  return Object.entries(KNOWN)
    .filter(([symbol, row]) => symbol.includes(needle) || row.name.toUpperCase().includes(needle))
    .slice(0, 8)
    .map(([symbol, row]) => ({
      symbol,
      name: row.name,
      currency: symbol.endsWith(".TO") ? "CAD" : "USD",
      exchange: row.exchange,
      exchangeFullName: row.exchange,
      stockExchange: row.exchange,
      exchangeShortName: row.exchange,
      type: symbol === "SPY" ? "etf" : "stock",
    }));
}

/** Stable-API shaped JSON. Unknown tickers are empty arrays, not thrown errors. */
export function e2eFmpFixture(options: FixtureOptions): unknown {
  const path = options.path.startsWith("/") ? options.path : `/${options.path}`;
  const symbol = symbolFrom(options.query);
  if (path === "/profile") return profile(symbol);
  if (path === "/quote" || path === "/batch-quote") {
    const batch = options.query?.symbols;
    if (typeof batch === "string" && batch.trim()) {
      return batch
        .split(",")
        .flatMap((item) => quote(toFmpEquitySymbol(item)));
    }
    return quote(symbol);
  }
  if (path === "/historical-price-eod/full" || path === "/historical-price-eod/light") {
    return history(symbol);
  }
  if (path === "/historical-chart/1hour") return history(symbol).slice(0, 48);
  if (path === "/historical-chart/5min") return intradaySession(symbol, 5);
  if (path === "/historical-chart/15min") return intradaySession(symbol, 15);
  if (path === "/search-symbol" || path === "/search-name") {
    const q = options.query?.query;
    return search(q == null ? "" : String(q));
  }
  if (path === "/income-statement") {
    return options.query?.period === "quarter"
      ? quarterIncome(symbol)
      : annualIncome(symbol);
  }
  if (path === "/cash-flow-statement") return annualCashflow(symbol);
  if (path === "/balance-sheet-statement") return annualBalance(symbol);
  if (path === "/price-target-consensus") return priceTargetConsensus(symbol);
  if (path === "/price-target-summary") return priceTargetSummary(symbol);
  if (path === "/grades-consensus") return gradesConsensus(symbol);
  if (path === "/financial-estimates" || path === "/analyst-estimates") {
    return analystEstimates(symbol, options.query?.period);
  }
  return [];
}

function streetScale(symbol: string): {
  low: number;
  average: number;
  high: number;
  analysts: number;
} | null {
  const row = KNOWN[symbol];
  if (!row || symbol === "SPY") return null;
  return {
    low: Number((row.price * 0.72).toFixed(2)),
    average: Number((row.price * 1.28).toFixed(2)),
    high: Number((row.price * 1.85).toFixed(2)),
    analysts: symbol === "NVDA" ? 42 : 28,
  };
}

function priceTargetConsensus(symbol: string) {
  const street = streetScale(symbol);
  if (!street) return [];
  return [
    {
      symbol,
      targetHigh: street.high,
      targetLow: street.low,
      targetConsensus: street.average,
      targetMedian: street.average,
    },
  ];
}

function priceTargetSummary(symbol: string) {
  const street = streetScale(symbol);
  if (!street) return [];
  return [
    {
      symbol,
      lastYearCount: street.analysts,
      lastQuarterCount: Math.max(1, Math.round(street.analysts * 0.4)),
      lastMonthCount: 2,
    },
  ];
}

function gradesConsensus(symbol: string) {
  if (!KNOWN[symbol] || symbol === "SPY") return [];
  return [
    {
      symbol,
      strongBuy: 6,
      buy: 18,
      hold: 9,
      sell: 2,
      strongSell: 1,
      consensus: "Buy",
    },
  ];
}

function analystEstimates(
  symbol: string,
  period: string | number | undefined | null,
) {
  const row = KNOWN[symbol];
  if (!row || symbol === "SPY") return [];
  const annual = period !== "quarter";
  return [
    {
      symbol,
      date: annual ? "2027-12-31" : "2027-03-31",
      epsAvg: Number((row.price / 28).toFixed(2)),
      revenueAvg: 80_000_000_000,
      numAnalystsEps: 18,
      numAnalystsRevenue: 16,
    },
  ];
}
