/**
 * Discover theme membership. Maintain this file by hand.
 *
 * This list is the only source of which companies belong to a theme.
 * Do not generate it from a model, and do not fill it at runtime.
 *
 * How to update a theme:
 * 1. Add or remove a US-listed ticker on the leaf it clearly belongs to.
 * 2. Keep about 8–15 liquid names on each leaf.
 * 3. Check the symbol with an FMP profile or symbol search before committing.
 *    Drop anything that is delisted, halted, or no longer trading.
 * 4. Tickers must be unique within a leaf. The same ticker may sit on two
 *    different leaves when the business really belongs to both.
 * 5. Do not put market caps, prices, or ratings in this file. At request
 *    time the app ranks these symbols by market cap from the cached FMP
 *    quote layer and shows the top 5. A symbol with no cached market cap
 *    is skipped.
 *
 * Checked against FMP quotes on 11 Dec 2026. Stale or inactive symbols
 * (ABB, CYBR, the old SQ and FI quotes, IRBT, BITF, DBRG, SATS) were left out.
 */

export type DiscoverThemeLeaf = {
  id: string;
  label: string;
  tickers: readonly string[];
};

export type DiscoverCategory = {
  id: string;
  label: string;
  /** One level of sub-themes. Omit when this category is itself the theme. */
  themes?: readonly DiscoverThemeLeaf[];
  /** Candidates when this category has no sub-themes. */
  tickers?: readonly string[];
};

export const DISCOVER_CATEGORIES: readonly DiscoverCategory[] = [
  {
    id: "ai",
    label: "AI",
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
        tickers: [
          "CSCO",
          "ANET",
          "GLW",
          "HPE",
          "KEYS",
          "COHR",
          "LITE",
          "NOK",
          "ERIC",
          "CIEN",
          "FFIV",
          "CRDO",
          "AKAM",
          "FN",
        ],
      },
      {
        id: "ai-data-centres",
        label: "Data Centres",
        tickers: [
          "DELL",
          "ETN",
          "EQIX",
          "TT",
          "JCI",
          "VRT",
          "DLR",
          "IRM",
          "NVT",
          "SMCI",
          "MOD",
          "APLD",
        ],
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
          "SAP",
          "SNOW",
          "ADBE",
          "NOW",
          "DDOG",
          "CRM",
          "MDB",
          "ESTC",
        ],
      },
    ],
  },
  {
    id: "power-grid",
    label: "Power & Grid",
    themes: [
      {
        id: "power-utilities",
        label: "Utilities & Generation",
        tickers: [
          "NEE",
          "SO",
          "DUK",
          "AEP",
          "D",
          "SRE",
          "XEL",
          "EXC",
          "ED",
          "WEC",
          "PCG",
          "PEG",
          "AEE",
          "ES",
          "CMS",
        ],
      },
      {
        id: "power-equipment",
        label: "Grid Equipment",
        tickers: [
          "GEV",
          "APH",
          "ETN",
          "PWR",
          "EMR",
          "TEL",
          "HUBB",
          "NVT",
          "WCC",
          "GNRC",
          "MTZ",
          "MYRG",
          "POWL",
          "PRIM",
        ],
      },
      {
        id: "power-nuclear",
        label: "Nuclear",
        tickers: [
          "CEG",
          "VST",
          "CCJ",
          "BWXT",
          "NXE",
          "OKLO",
          "UEC",
          "LEU",
          "UUUU",
          "SMR",
        ],
      },
    ],
  },
  {
    id: "robotics",
    label: "Robotics & Automation",
    tickers: [
      "ISRG",
      "HON",
      "AME",
      "ROK",
      "TER",
      "SYM",
      "ZBRA",
      "TRMB",
      "CGNX",
      "PATH",
      "NOVT",
      "PRCT",
    ],
  },
  {
    id: "space",
    label: "Space",
    tickers: [
      "RKLB",
      "GSAT",
      "ASTS",
      "VSAT",
      "IRDM",
      "PL",
      "LUNR",
      "RDW",
    ],
  },
  {
    id: "crypto",
    label: "Crypto",
    themes: [
      {
        id: "crypto-miners",
        label: "Miners",
        tickers: [
          "HUT",
          "RIOT",
          "IREN",
          "WULF",
          "CORZ",
          "CIFR",
          "MARA",
          "CLSK",
        ],
      },
      {
        // COIN, HOOD, CRCL, BLSH, GLXY, and ETOR operate venues or
        // stablecoin rails. XYZ is Block. MSTR is the listed bitcoin treasury.
        id: "crypto-exchanges",
        label: "Exchanges & Infrastructure",
        tickers: [
          "HOOD",
          "XYZ",
          "COIN",
          "MSTR",
          "CRCL",
          "GLXY",
          "BLSH",
          "ETOR",
        ],
      },
    ],
  },
  {
    id: "cybersecurity",
    label: "Cybersecurity",
    tickers: [
      "PANW",
      "CRWD",
      "FTNT",
      "NET",
      "ZS",
      "OKTA",
      "RBRK",
      "GEN",
      "CHKP",
      "S",
      "QLYS",
      "TENB",
    ],
  },
  {
    id: "evs-batteries",
    label: "EVs & Batteries",
    tickers: [
      "TSLA",
      "GM",
      "F",
      "ON",
      "RIVN",
      "SQM",
      "LI",
      "STLA",
      "ALB",
      "XPEV",
      "MP",
      "NIO",
      "QS",
      "LCID",
    ],
  },
  {
    id: "healthcare-innovation",
    label: "Healthcare Innovation",
    tickers: [
      "LLY",
      "AMGN",
      "TMO",
      "GILD",
      "NVO",
      "DHR",
      "ISRG",
      "VRTX",
      "SYK",
      "REGN",
      "MRNA",
      "BSX",
      "GEHC",
      "DXCM",
      "ILMN",
    ],
  },
  {
    id: "fintech-payments",
    label: "Fintech & Payments",
    tickers: [
      "V",
      "MA",
      "SHOP",
      "AXP",
      "INTU",
      "NU",
      "PYPL",
      "XYZ",
      "FISV",
      "CPAY",
      "GPN",
      "AFRM",
      "TOST",
      "SOFI",
      "FIS",
    ],
  },
];
