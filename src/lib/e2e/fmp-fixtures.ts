import { toFmpEquitySymbol } from "@/lib/market/csv";

type FixtureOptions = {
  path: string;
  query?: Record<string, string | number | undefined | null>;
};

const KNOWN: Record<string, { name: string; price: number; exchange: string }> = {
  AAPL: { name: "Apple Inc.", price: 189.42, exchange: "NASDAQ" },
  NVDA: { name: "NVIDIA Corporation", price: 131.18, exchange: "NASDAQ" },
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
  for (let i = 260; i >= 0; i -= 1) {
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
  if (path === "/search-symbol" || path === "/search-name") {
    const q = options.query?.query;
    return search(q == null ? "" : String(q));
  }
  return [];
}
