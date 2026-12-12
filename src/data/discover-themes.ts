/**
 * Discover theme membership. Maintain this file by hand.
 *
 * This list is the only source of which companies belong to a theme.
 * Do not generate it from a model, and do not fill it at runtime.
 *
 * How to update a theme:
 * 1. Add or remove a US-listed ticker on the leaf it clearly belongs to.
 * 2. Keep about 8–15 liquid names on each leaf.
 * 3. Check the symbol with an FMP quote before committing.
 *    Drop anything that is delisted, halted, or no longer trading.
 * 4. Tickers must be unique within a leaf. The same ticker may sit on two
 *    different leaves when the business really belongs to both.
 * 5. Do not put market caps, prices, or ratings in this file. At request
 *    time the app ranks these symbols by market cap from the cached FMP
 *    quote layer and shows the top 5. A symbol with no cached market cap
 *    is skipped.
 *
 * Checked against FMP quotes on 12 Dec 2026. Primary NYSE and Nasdaq
 * listings only. Groups are Sectors, Industries, Themes, Income, and Funds.
 * FMP lists SPCX as Space Exploration Technologies Corp. (NASDAQ) and ANT
 * as Anthropic PBC (NASDAQ). Both have live quotes, so they stay.
 * Quantum is pure-plays plus IBM and Honeywell, not the mega-cap platform names.
 */

export const DISCOVER_GROUPS = [
  { id: "sectors", label: "Sectors" },
  { id: "industries", label: "Industries" },
  { id: "themes", label: "Themes" },
  { id: "income", label: "Income" },
  { id: "funds", label: "Funds" },
] as const;

export type DiscoverGroupId = (typeof DISCOVER_GROUPS)[number]["id"];

export type DiscoverThemeLeaf = {
  id: string;
  label: string;
  tickers: readonly string[];
};

export type DiscoverCategory = {
  id: string;
  label: string;
  group: DiscoverGroupId;
  /** One level of sub-themes. Omit when this category is itself the theme. */
  themes?: readonly DiscoverThemeLeaf[];
  /** Candidates when this category has no sub-themes. */
  tickers?: readonly string[];
};

export const DISCOVER_CATEGORIES: readonly DiscoverCategory[] = [
  {
    id: "energy",
    label: "Energy",
    group: "sectors",
    tickers: ["XOM", "CVX", "COP", "EOG", "MPC", "VLO", "PSX", "WMB", "SLB", "OXY", "OKE", "KMI"],
  },
  {
    id: "materials",
    label: "Materials",
    group: "sectors",
    tickers: ["LIN", "SHW", "ECL", "FCX", "NEM", "APD", "NUE", "SCCO", "STLD", "DOW", "DD", "VMC"],
  },
  {
    id: "industrials",
    label: "Industrials",
    group: "sectors",
    tickers: ["SPCX", "GE", "CAT", "RTX", "UNP", "DE", "GEV", "ETN", "HON", "BA", "PH", "UPS"],
  },
  {
    id: "consumer-discretionary",
    label: "Consumer Discretionary",
    group: "sectors",
    tickers: ["AMZN", "TSLA", "HD", "MCD", "TJX", "LOW", "SBUX", "BKNG", "NKE", "CMG", "MAR", "ORLY"],
  },
  {
    id: "consumer-staples",
    label: "Consumer Staples",
    group: "sectors",
    tickers: ["WMT", "COST", "PG", "KO", "PEP", "PM", "MO", "MDLZ", "CL", "TGT", "MNST", "KDP"],
  },
  {
    id: "health-care",
    label: "Health Care",
    group: "sectors",
    tickers: ["LLY", "UNH", "JNJ", "ABBV", "MRK", "TMO", "ABT", "AMGN", "DHR", "ISRG", "PFE", "SYK"],
  },
  {
    id: "financials",
    label: "Financials",
    group: "sectors",
    tickers: ["BRK.B", "JPM", "V", "MA", "BAC", "WFC", "GS", "MS", "AXP", "SPGI", "BLK", "C"],
  },
  {
    id: "information-technology",
    label: "Information Technology",
    group: "sectors",
    tickers: ["NVDA", "AAPL", "MSFT", "AVGO", "ANT", "MU", "AMD", "ORCL", "CSCO", "CRM", "AMAT", "IBM"],
  },
  {
    id: "communication-services",
    label: "Communication Services",
    group: "sectors",
    tickers: ["GOOGL", "META", "NFLX", "DIS", "TMUS", "VZ", "T", "CMCSA", "CHTR", "DASH", "LYV"],
  },
  {
    id: "utilities",
    label: "Utilities",
    group: "sectors",
    tickers: ["NEE", "SO", "DUK", "CEG", "AEP", "D", "SRE", "XEL", "EXC", "ED", "ETR", "VST"],
  },
  {
    id: "real-estate",
    label: "Real Estate",
    group: "sectors",
    tickers: ["PLD", "WELL", "EQIX", "AMT", "SPG", "PSA", "O", "DLR", "VICI", "AVB", "SBAC", "EXR"],
  },
  {
    id: "oil-gas",
    label: "Oil & Gas",
    group: "industries",
    tickers: ["XOM", "CVX", "COP", "EOG", "OXY", "SLB", "HAL", "MPC", "VLO", "PSX", "WMB", "OKE"],
  },
  {
    id: "metals-mining",
    label: "Metals & Mining",
    group: "industries",
    tickers: ["FCX", "NEM", "SCCO", "STLD", "NUE", "MP", "ALB"],
  },
  {
    id: "aerospace",
    label: "Aerospace",
    group: "industries",
    tickers: ["SPCX", "GE", "RTX", "BA", "LMT", "NOC", "GD", "TDG", "LHX", "HII", "AXON", "HON"],
  },
  {
    id: "machinery",
    label: "Machinery",
    group: "industries",
    tickers: ["CAT", "DE", "ETN", "PH", "EMR", "ITW", "GEV", "ROK", "PWR", "HON", "TT", "JCI"],
  },
  {
    id: "transportation",
    label: "Transportation",
    group: "industries",
    tickers: ["UNP", "UPS", "CSX", "NSC", "FDX", "ODFL", "DAL", "UAL", "JBHT", "EXPD", "LUV"],
  },
  {
    id: "automobiles",
    label: "Automobiles",
    group: "industries",
    tickers: ["TSLA", "GM", "F", "RIVN", "APTV", "LCID", "CVNA"],
  },
  {
    id: "retail",
    label: "Retail",
    group: "industries",
    tickers: ["AMZN", "WMT", "COST", "HD", "LOW", "TGT", "TJX", "ORLY"],
  },
  {
    id: "restaurants",
    label: "Restaurants",
    group: "industries",
    tickers: ["MCD", "SBUX", "CMG", "YUM", "DRI", "DPZ", "QSR", "TXRH", "WING", "CAVA"],
  },
  {
    id: "pharmaceuticals",
    label: "Pharmaceuticals",
    group: "industries",
    tickers: ["LLY", "JNJ", "ABBV", "MRK", "PFE", "AMGN", "NVO"],
  },
  {
    id: "biotechnology",
    label: "Biotechnology",
    group: "industries",
    tickers: ["AMGN", "GILD", "VRTX", "REGN", "BIIB", "MRNA", "BNTX", "ALNY", "INCY"],
  },
  {
    id: "medical-devices",
    label: "Medical Devices",
    group: "industries",
    tickers: ["TMO", "DHR", "ISRG", "SYK", "BSX", "MDT", "ABT"],
  },
  {
    id: "banks",
    label: "Banks",
    group: "industries",
    tickers: ["JPM", "BAC", "WFC", "C", "GS", "MS", "SCHW"],
  },
  {
    id: "insurance",
    label: "Insurance",
    group: "industries",
    tickers: ["BRK.B", "PGR", "CB", "MMC", "AON", "MET", "AFL", "ALL", "TRV", "AJG", "AIG", "PRU"],
  },
  {
    id: "software",
    label: "Software",
    group: "industries",
    tickers: ["MSFT", "ORCL", "CRM", "NOW", "INTU", "ADBE", "PANW", "PLTR", "SNOW", "IBM", "SAP", "ANT"],
  },
  {
    id: "semiconductors",
    label: "Semiconductors",
    group: "industries",
    tickers: ["NVDA", "AVGO", "TSM", "AMD", "MU", "QCOM", "TXN", "INTC", "ARM", "AMAT", "LRCX", "KLAC"],
  },
  {
    id: "hardware",
    label: "Hardware",
    group: "industries",
    tickers: ["AAPL", "DELL", "CSCO", "ANET", "HPE", "SMCI", "GLW", "KEYS"],
  },
  {
    id: "telecom",
    label: "Telecom",
    group: "industries",
    tickers: ["TMUS", "T", "VZ", "CMCSA", "CHTR", "AMT", "SBAC", "CCI"],
  },
  {
    id: "media",
    label: "Media & Entertainment",
    group: "industries",
    tickers: ["NFLX", "DIS", "CMCSA", "LYV", "GOOGL", "META", "CHTR"],
  },
  {
    id: "ai",
    label: "AI",
    group: "themes",
    themes: [
      {
        id: "ai-chips",
        label: "Chips",
        tickers: [
          "NVDA",
          "AVGO",
          "TSM",
          "AMD",
          "MU",
          "ASML",
          "AMAT",
          "INTC",
          "TXN",
          "LRCX",
          "KLAC",
          "ARM",
          "QCOM",
          "ADI",
          "MRVL",
        ],
      },
      {
        id: "ai-networking",
        label: "Networking",
        tickers: ["CSCO", "ANET", "GLW", "HPE", "KEYS", "COHR", "LITE", "CIEN", "FFIV", "CRDO", "AKAM", "FN"],
      },
      {
        id: "ai-data-centres",
        label: "Data Centres",
        tickers: ["DELL", "ETN", "EQIX", "TT", "JCI", "VRT", "DLR", "IRM", "NVT", "SMCI", "APLD", "ANET"],
      },
      {
        id: "ai-software",
        label: "Software",
        tickers: [
          "MSFT",
          "GOOGL",
          "AMZN",
          "META",
          "PLTR",
          "ORCL",
          "IBM",
          "ANT",
          "SNOW",
          "ADBE",
          "NOW",
          "CRM",
          "DDOG",
        ],
      },
    ],
  },
  {
    id: "power-grid",
    label: "Power & Grid",
    group: "themes",
    themes: [
      {
        id: "power-utilities",
        label: "Utilities & Generation",
        tickers: ["NEE", "SO", "DUK", "AEP", "D", "SRE", "XEL", "EXC", "ED", "CEG", "VST", "ETR"],
      },
      {
        id: "power-equipment",
        label: "Grid Equipment",
        tickers: ["GEV", "ETN", "PWR", "EMR", "HUBB", "NVT", "GNRC", "WCC", "MYRG", "MTZ", "POWL", "PRIM"],
      },
      {
        id: "power-nuclear",
        label: "Nuclear",
        tickers: ["CEG", "VST", "CCJ", "BWXT", "OKLO", "SMR", "LEU", "UEC"],
      },
    ],
  },
  {
    id: "robotics",
    label: "Robotics & Automation",
    group: "themes",
    tickers: ["ISRG", "HON", "AME", "ROK", "TER", "SYM", "ZBRA", "TRMB", "CGNX", "PATH"],
  },
  {
    id: "autonomy",
    label: "Autonomy",
    group: "themes",
    tickers: ["TSLA", "GOOGL", "GM", "MBLY", "AUR", "LAZR", "OUST", "APTV", "AMBA", "F"],
  },
  {
    id: "space",
    label: "Space",
    group: "themes",
    tickers: ["SPCX", "RKLB", "ASTS", "PL", "LUNR", "RDW", "IRDM", "GSAT"],
  },
  {
    id: "quantum",
    label: "Quantum",
    group: "themes",
    tickers: ["IONQ", "RGTI", "QBTS", "QUBT", "ARQQ", "INFQ", "IBM", "HON"],
  },
  {
    id: "consumer",
    label: "Consumer",
    group: "themes",
    tickers: ["AMZN", "SHOP", "NKE", "SBUX", "HD", "WMT", "COST", "TGT", "MCD", "LULU", "ULTA", "BKNG"],
  },
  {
    id: "materials-commodities",
    label: "Materials & Commodities",
    group: "themes",
    tickers: ["LIN", "SHW", "ECL", "FCX", "NEM", "APD", "NUE", "SCCO", "AA", "CF", "MOS", "CLF"],
  },
  {
    id: "cybersecurity",
    label: "Cybersecurity",
    group: "themes",
    tickers: ["PANW", "CRWD", "FTNT", "NET", "ZS", "OKTA", "S", "GEN", "CHKP", "QLYS", "TENB"],
  },
  {
    id: "fintech-payments",
    label: "Fintech & Payments",
    group: "themes",
    tickers: ["V", "MA", "SHOP", "AXP", "INTU", "NU", "PYPL", "XYZ", "SOFI", "AFRM", "FIS", "TOST"],
  },
  {
    id: "crypto",
    label: "Crypto",
    group: "themes",
    themes: [
      {
        id: "crypto-miners",
        label: "Miners",
        tickers: ["HUT", "RIOT", "IREN", "WULF", "CORZ", "CIFR", "MARA", "CLSK"],
      },
      {
        id: "crypto-exchanges",
        label: "Exchanges & Infrastructure",
        tickers: ["HOOD", "XYZ", "COIN", "MSTR", "CRCL", "GLXY", "BLSH", "ETOR"],
      },
      {
        id: "crypto-etfs",
        label: "ETFs",
        tickers: ["IBIT", "FBTC", "BITO", "ETHA", "BITQ", "WGMI"],
      },
    ],
  },
  {
    id: "glp1",
    label: "GLP-1 & Obesity",
    group: "themes",
    tickers: ["LLY", "NVO", "AMGN", "VKTX", "HIMS", "PFE", "GPCR"],
  },
  {
    id: "defense",
    label: "Defense",
    group: "themes",
    tickers: ["LMT", "RTX", "NOC", "GD", "BA", "LHX", "HII", "TDG", "AXON", "KTOS", "LDOS", "GE"],
  },
  {
    id: "evs-batteries",
    label: "EVs & Batteries",
    group: "themes",
    tickers: ["TSLA", "GM", "F", "RIVN", "ALB", "QS", "LCID", "SQM", "MP", "APTV"],
  },
  {
    id: "semiconductor-equipment",
    label: "Semiconductor Equipment",
    group: "themes",
    tickers: ["AMAT", "LRCX", "KLAC", "ASML", "TER", "ENTG", "ONTO", "MKSI", "AMKR", "COHU", "ACLS"],
  },
  {
    id: "cloud",
    label: "Cloud",
    group: "themes",
    tickers: ["AMZN", "MSFT", "GOOGL", "ORCL", "CRM", "NOW", "SNOW", "DDOG", "NET", "MDB", "ESTC", "PLTR"],
  },
  {
    id: "dividend",
    label: "Dividend",
    group: "income",
    tickers: ["JNJ", "PG", "KO", "PEP", "XOM", "CVX", "JPM", "ABBV", "MO", "PM", "T", "VZ", "SO", "HD"],
  },
  {
    id: "reits",
    label: "REITs",
    group: "income",
    tickers: ["PLD", "WELL", "EQIX", "AMT", "SPG", "PSA", "O", "DLR", "VICI", "AVB", "SBAC", "EXR"],
  },
  {
    id: "broad-etfs",
    label: "Broad Market",
    group: "funds",
    tickers: ["SPY", "VOO", "IVV", "QQQ", "VTI", "IWM", "DIA", "TLT"],
  },
  {
    id: "sector-etfs",
    label: "Sector & Theme",
    group: "funds",
    tickers: ["XLK", "XLF", "XLE", "XLV", "XLY", "SMH", "VNQ", "CIBR", "BOTZ", "LIT", "IBB", "GLD"],
  },
];
