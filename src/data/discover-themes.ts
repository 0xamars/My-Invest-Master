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
 * Checked against FMP quotes on 24 Dec 2026. Primary NYSE and Nasdaq
 * listings only. Groups are Sectors, Industries, Themes, Income, Funds,
 * and Regions & Styles.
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
  { id: "regions-styles", label: "Regions & Styles" },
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
    tickers: ["PLD", "WELL", "EQIX", "AMT", "SPG", "PSA", "O", "DLR", "VICI", "MAA", "SBAC", "EXR"],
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
    tickers: ["FCX", "NEM", "SCCO", "STLD", "NUE", "MP", "ALB", "B", "TECK", "RIO", "BHP", "AA"],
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
    tickers: ["TSLA", "GM", "F", "RIVN", "APTV", "LCID", "CVNA", "STLA", "NIO", "XPEV", "TM", "HOG"],
  },
  {
    id: "retail",
    label: "Retail",
    group: "industries",
    tickers: ["AMZN", "WMT", "COST", "HD", "LOW", "TGT", "TJX", "ORLY", "ROST", "DG", "DLTR", "BBY"],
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
    tickers: ["LLY", "JNJ", "ABBV", "MRK", "PFE", "AMGN", "NVO", "BMY", "AZN", "NVS", "SNY", "GSK"],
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
    tickers: ["TMO", "DHR", "ISRG", "SYK", "BSX", "MDT", "ABT", "EW", "ZBH", "BDX", "DXCM", "ALGN"],
  },
  {
    id: "banks",
    label: "Banks",
    group: "industries",
    tickers: ["JPM", "BAC", "WFC", "C", "GS", "MS", "SCHW", "USB", "PNC", "TFC", "COF", "FITB"],
  },
  {
    id: "insurance",
    label: "Insurance",
    group: "industries",
    tickers: ["BRK.B", "PGR", "CB", "MRSH", "AON", "MET", "AFL", "ALL", "TRV", "AJG", "AIG", "PRU"],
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
    tickers: ["AAPL", "DELL", "CSCO", "ANET", "HPE", "SMCI", "GLW", "KEYS", "HPQ", "P", "NTAP", "WDC"],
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
    tickers: ["NFLX", "DIS", "CMCSA", "LYV", "GOOGL", "META", "CHTR", "SPOT", "RBLX", "TTWO", "RDDT"],
  },
  {
    id: "chemicals-specialty",
    label: "Chemicals & Specialty Materials",
    group: "industries",
    tickers: ["LIN", "SHW", "APD", "ECL", "DD", "DOW", "PPG", "LYB", "EMN", "IFF", "RPM", "CE"],
  },
  {
    id: "gold-precious-metals",
    label: "Gold & Precious Metals",
    group: "industries",
    tickers: ["NEM", "AEM", "B", "WPM", "FNV", "RGLD", "KGC", "AU", "GFI", "AGI", "HL", "CDE"],
  },
  {
    id: "copper-critical-minerals",
    label: "Copper & Critical Minerals",
    group: "industries",
    tickers: ["FCX", "SCCO", "TECK", "BHP", "RIO", "HBM", "MP", "ALB", "AA", "SQM", "VALE"],
  },
  {
    id: "steel-aluminum",
    label: "Steel & Aluminum",
    group: "industries",
    tickers: ["NUE", "STLD", "CLF", "RS", "CMC", "ATI", "CRS", "AA", "WOR", "CENX", "TX"],
  },
  {
    id: "construction-engineering",
    label: "Construction & Engineering",
    group: "industries",
    tickers: ["PWR", "MTZ", "ACM", "J", "FLR", "EME", "FIX", "DY", "STRL", "TPC", "PRIM", "MYRG"],
  },
  {
    id: "homebuilders-building",
    label: "Homebuilders & Building Products",
    group: "industries",
    tickers: ["DHI", "LEN", "PHM", "NVR", "TOL", "KBH", "HD", "LOW", "BLDR", "MAS", "OC", "SHW"],
  },
  {
    id: "airlines-travel",
    label: "Airlines & Travel",
    group: "industries",
    tickers: ["DAL", "UAL", "LUV", "AAL", "ALK", "BKNG", "ABNB", "EXPE", "MAR", "HLT", "H", "RCL"],
  },
  {
    id: "apparel-luxury",
    label: "Apparel & Luxury",
    group: "industries",
    tickers: ["NKE", "LULU", "TJX", "ROST", "DECK", "ONON", "TPR", "RL", "VFC", "CROX", "BIRK", "RACE"],
  },
  {
    id: "food-beverage-agribusiness",
    label: "Food Beverage & Agribusiness",
    group: "industries",
    tickers: ["KO", "PEP", "MDLZ", "GIS", "KHC", "HSY", "CAG", "TSN", "ADM", "BG", "CTVA", "DE"],
  },
  {
    id: "ecommerce-marketplaces",
    label: "E-Commerce & Marketplaces",
    group: "industries",
    tickers: ["AMZN", "SHOP", "EBAY", "ETSY", "MELI", "SE", "CPNG", "CHWY", "W", "DASH", "CART", "BABA"],
  },
  {
    id: "managed-care",
    label: "Managed Care & Health Services",
    group: "industries",
    tickers: ["UNH", "ELV", "CVS", "CI", "HUM", "CNC", "MOH", "OSCR", "LH", "DGX", "HQY", "HCA"],
  },
  {
    id: "life-sciences-diagnostics",
    label: "Life Sciences & Diagnostics",
    group: "industries",
    tickers: ["TMO", "DHR", "A", "IQV", "ILMN", "MTD", "WAT", "RVTY", "CRL", "LH", "DGX", "NTRA"],
  },
  {
    id: "asset-management-exchanges",
    label: "Asset Management & Exchanges",
    group: "industries",
    tickers: ["BLK", "BX", "KKR", "APO", "ARES", "TROW", "CME", "ICE", "NDAQ", "CBOE", "MSCI", "SPGI"],
  },
  {
    id: "capital-markets-brokerages",
    label: "Capital Markets & Brokerages",
    group: "industries",
    tickers: ["GS", "MS", "SCHW", "HOOD", "IBKR", "RJF", "LPLA", "EVR", "VIRT", "JPM", "C", "BAC"],
  },
  {
    id: "gaming-streaming-social",
    label: "Gaming Streaming & Social",
    group: "industries",
    tickers: ["NFLX", "DIS", "RBLX", "TTWO", "SPOT", "SNAP", "PINS", "RDDT", "U", "META", "GOOGL", "DKNG"],
  },
  {
    id: "advertising-adtech",
    label: "Advertising & AdTech",
    group: "industries",
    tickers: ["APP", "TTD", "OMC", "MGNI", "PUBM", "META", "GOOGL", "PINS", "SNAP", "RDDT", "AMZN", "U"],
  },
  {
    id: "oilfield-services-refining",
    label: "Oilfield Services & Refining",
    group: "industries",
    tickers: ["SLB", "HAL", "BKR", "NOV", "FTI", "WFRD", "HP", "RIG", "NE", "MPC", "VLO", "PSX"],
  },
  {
    id: "pipelines-midstream",
    label: "Pipelines & Midstream",
    group: "industries",
    tickers: ["WMB", "OKE", "KMI", "EPD", "MPLX", "PAA", "TRGP", "LNG", "WES", "AM", "HESM", "ENB"],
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
      {
        id: "ai-memory-storage",
        label: "Memory & Storage",
        tickers: ["MU", "WDC", "STX", "P", "NTAP", "SMCI", "DELL", "NTNX", "HPQ", "SNDK", "ANET", "CLS"],
      },
      {
        id: "ai-edge",
        label: "Edge & On-Device",
        tickers: ["QCOM", "ARM", "AMBA", "NXPI", "MCHP", "ADI", "TXN", "LSCC", "SWKS", "ON", "AAPL", "SMTC"],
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
      {
        id: "power-solar",
        label: "Solar & Clean Energy",
        tickers: ["FSLR", "ENPH", "SEDG", "RUN", "NXT", "ARRY", "CSIQ", "SHLS", "NEE", "BE", "NRG", "PCG"],
      },
      {
        id: "power-storage",
        label: "Energy Storage",
        tickers: ["FLNC", "BE", "TSLA", "ALB", "QS", "ENPH", "GNRC", "GEV", "EOSE", "PLUG", "NRG", "NEE"],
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
    tickers: ["TSLA", "GOOGL", "GM", "MBLY", "AUR", "AEVA", "HSAI", "OUST", "APTV", "AMBA", "F"],
  },
  {
    id: "space",
    label: "Space",
    group: "themes",
    tickers: ["SPCX", "RKLB", "ASTS", "PL", "LUNR", "RDW", "GSAT", "VSAT", "SPIR", "BKSY"],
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
        tickers: ["IBIT", "FBTC", "BITO", "ETHA", "BITQ", "WGMI", "GBTC", "BITB", "ETHE"],
      },
    ],
  },
  {
    id: "glp1",
    label: "GLP-1 & Obesity",
    group: "themes",
    tickers: ["LLY", "NVO", "AMGN", "VKTX", "HIMS", "PFE", "GPCR", "MDGL", "RYTM", "ALT"],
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
    id: "drones-defense",
    label: "Drones & Autonomous Defense",
    group: "themes",
    tickers: ["AVAV", "KTOS", "AXON", "LHX", "RCAT", "ONDS", "LMT", "NOC", "RTX", "TXT", "HEI", "TDG"],
  },
  {
    id: "evtol-air-mobility",
    label: "eVTOL & Air Mobility",
    group: "themes",
    tickers: ["JOBY", "ACHR", "EH", "BA", "HON", "GE", "RTX", "LMT", "SPCX", "TXT", "HEI"],
  },
  {
    id: "digital-health",
    label: "Digital Health & Telemedicine",
    group: "themes",
    tickers: ["TDOC", "DOCS", "HIMS", "VEEV", "HQY", "OSCR", "AMWL", "UNH", "CVS", "ISRG", "DXCM"],
  },
  {
    id: "gene-editing-oncology",
    label: "Gene Editing & Precision Oncology",
    group: "themes",
    tickers: ["CRSP", "NTLA", "BEAM", "EDIT", "RXRX", "ILMN", "VRTX", "REGN", "NTRA", "GH", "MRNA", "BNTX"],
  },
  {
    id: "medtech-surgical-robotics",
    label: "MedTech & Surgical Robotics",
    group: "themes",
    tickers: ["ISRG", "SYK", "MDT", "BSX", "PRCT", "ALGN", "DXCM", "PODD", "EW", "ZBH", "BDX", "ABT"],
  },
  {
    id: "water-waste",
    label: "Water & Waste Infrastructure",
    group: "themes",
    tickers: ["AWK", "XYL", "ECL", "PNR", "IEX", "WTS", "VLTO", "WM", "RSG", "WCN", "AWR", "TTEK"],
  },
  {
    id: "reshoring-infrastructure",
    label: "Reshoring & US Infrastructure",
    group: "themes",
    tickers: ["CAT", "DE", "URI", "VMC", "MLM", "PWR", "FIX", "STRL", "NUE", "EMR", "ETN", "GEV"],
  },
  {
    id: "supply-chain-logistics",
    label: "Supply Chain & Logistics",
    group: "themes",
    tickers: ["UPS", "FDX", "UNP", "CSX", "ODFL", "EXPD", "CHRW", "XPO", "JBHT", "GXO", "NSC", "UBER"],
  },
  {
    id: "enterprise-saas",
    label: "Enterprise SaaS & DevTools",
    group: "themes",
    tickers: ["CRM", "NOW", "ADBE", "INTU", "WDAY", "TEAM", "DDOG", "SNOW", "HUBS", "MDB", "GTLB", "PATH"],
  },
  {
    id: "gig-economy",
    label: "Gig Economy & Digital Commerce",
    group: "themes",
    tickers: ["UBER", "LYFT", "DASH", "ABNB", "CART", "ETSY", "SHOP", "AMZN", "EBAY", "CHWY", "SE", "MELI"],
  },
  {
    id: "sports-betting-gaming",
    label: "Sports Betting & Gaming",
    group: "themes",
    tickers: ["DKNG", "FLUT", "PENN", "CZR", "MGM", "WYNN", "LVS", "RSI", "GENI", "RBLX", "TTWO", "LYV"],
  },
  {
    id: "travel-experience",
    label: "Travel & Experience Economy",
    group: "themes",
    tickers: ["BKNG", "ABNB", "MAR", "HLT", "EXPE", "RCL", "CCL", "NCLH", "LYV", "DAL", "UAL", "H"],
  },
  {
    id: "agtech-food-security",
    label: "AgTech & Food Security",
    group: "themes",
    tickers: ["DE", "CTVA", "ADM", "BG", "MOS", "CF", "NTR", "AGCO", "TTC", "FMC", "SMG", "TSN"],
  },
  {
    id: "private-credit",
    label: "Private Credit & Alternatives",
    group: "themes",
    tickers: ["ARES", "BX", "KKR", "APO", "OWL", "MAIN", "ARCC", "OBDC", "HTGC", "FSK", "BXSL", "BAM"],
  },
  {
    id: "inflation-hedges",
    label: "Inflation & Commodity Hedges",
    group: "themes",
    tickers: ["GLD", "SLV", "GDX", "XLE", "DBC", "PDBC", "TIP", "VTIP", "USO", "IAU", "XOP", "GDXJ"],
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
    tickers: ["PLD", "WELL", "EQIX", "AMT", "SPG", "PSA", "O", "DLR", "VICI", "MAA", "SBAC", "EXR"],
  },
  {
    id: "dividend-aristocrats",
    label: "Dividend Aristocrats",
    group: "income",
    tickers: ["KO", "PG", "JNJ", "PEP", "ABBV", "MCD", "WMT", "CL", "ADP", "ITW", "GPC", "EMR", "AFL", "LOW"],
  },
  {
    id: "high-yield-mlps",
    label: "High-Yield & MLPs",
    group: "income",
    tickers: ["EPD", "MPLX", "PAA", "WES", "HESM", "AM", "MO", "VZ", "OKE", "WMB", "KMI", "ENB"],
  },
  {
    id: "bdcs-preferred",
    label: "BDCs & Preferred Income",
    group: "income",
    tickers: ["ARCC", "MAIN", "OBDC", "HTGC", "FSK", "BXSL", "TSLX", "CSWC", "GBDC", "PFF", "PGX", "PFFD"],
  },
  {
    id: "data-center-tower-reits",
    label: "Data Center & Tower REITs",
    group: "income",
    tickers: ["EQIX", "DLR", "AMT", "CCI", "SBAC", "IRM", "UNIT", "WELL", "PLD", "EXR"],
  },
  {
    id: "industrial-retail-reits",
    label: "Industrial & Retail REITs",
    group: "income",
    tickers: ["PLD", "REXR", "EGP", "FR", "STAG", "SPG", "KIM", "REG", "FRT", "BRX", "O", "EXR"],
  },
  {
    id: "broad-etfs",
    label: "Broad Market",
    group: "funds",
    tickers: ["SPY", "VOO", "IVV", "QQQ", "VTI", "IWM", "DIA", "TLT", "RSP", "IJH", "VO", "VB"],
  },
  {
    id: "sector-etfs",
    label: "Sector & Theme",
    group: "funds",
    tickers: ["XLK", "XLF", "XLE", "XLV", "XLY", "SMH", "VNQ", "CIBR", "BOTZ", "LIT", "IBB", "GLD"],
  },
  {
    id: "factor-style-etfs",
    label: "Factor & Style ETFs",
    group: "funds",
    tickers: ["QUAL", "MTUM", "VLUE", "USMV", "SPHQ", "IWF", "IWD", "VUG", "VTV", "SPLV", "SCHG", "SCHV"],
  },
  {
    id: "dividend-income-etfs",
    label: "Dividend & Income ETFs",
    group: "funds",
    tickers: ["SCHD", "VYM", "HDV", "DVY", "DGRO", "NOBL", "VIG", "JEPI", "SPYD", "SDY", "JEPQ", "DIVO"],
  },
  {
    id: "bond-treasury-etfs",
    label: "Bond & Treasury ETFs",
    group: "funds",
    tickers: ["TLT", "IEF", "SHY", "BND", "AGG", "LQD", "HYG", "TIP", "SGOV", "BIL", "GOVT", "VCIT"],
  },
  {
    id: "international-em-etfs",
    label: "International & EM ETFs",
    group: "funds",
    tickers: ["VXUS", "IXUS", "EFA", "VEA", "IEFA", "EEM", "VWO", "IEMG", "ACWX", "SCHF", "EWJ", "INDA"],
  },
  {
    id: "commodity-gold-etfs",
    label: "Commodity & Gold ETFs",
    group: "funds",
    tickers: ["GLD", "IAU", "SLV", "GDX", "GDXJ", "DBC", "PDBC", "USO", "UNG", "COPX", "LIT", "XLE"],
  },
  {
    id: "tech-ai-etfs",
    label: "Tech & AI ETFs",
    group: "funds",
    tickers: ["XLK", "VGT", "SMH", "SOXX", "IGV", "BOTZ", "AIQ", "ARKK", "CIBR", "QTUM", "QQQ", "CHAT"],
  },
  {
    id: "canada-us-listed",
    label: "Canada US-Listed",
    group: "regions-styles",
    tickers: ["SHOP", "RY", "TD", "BNS", "BMO", "CM", "CNQ", "SU", "CNI", "CP", "ENB", "TRP", "MFC", "NTR"],
  },
  {
    id: "europe-us-listed",
    label: "Europe US-Listed",
    group: "regions-styles",
    tickers: ["ASML", "NVO", "SAP", "AZN", "NVS", "UL", "SNY", "GSK", "SHEL", "TTE", "HSBC", "BUD", "RACE", "SPOT"],
  },
  {
    id: "asia-em-us-listed",
    label: "Asia & Emerging Markets US-Listed",
    group: "regions-styles",
    tickers: ["TSM", "BABA", "PDD", "JD", "BIDU", "SONY", "TM", "INFY", "IBN", "HDB", "MELI", "SE", "NU", "VALE"],
  },
  {
    id: "mega-cap-leaders",
    label: "Mega-Cap Leaders",
    group: "regions-styles",
    tickers: ["AAPL", "MSFT", "NVDA", "AMZN", "GOOGL", "META", "AVGO", "TSLA", "BRK.B", "LLY", "JPM", "V", "SPCX", "ANT"],
  },
  {
    id: "wide-moat-quality",
    label: "Wide-Moat Quality",
    group: "regions-styles",
    tickers: ["AAPL", "MSFT", "GOOGL", "V", "MA", "COST", "JNJ", "PG", "KO", "HD", "CAT", "LIN", "SPGI", "MCO"],
  },
  {
    id: "high-growth-leaders",
    label: "High-Growth Leaders",
    group: "regions-styles",
    tickers: ["NVDA", "AVGO", "AMD", "PLTR", "CRWD", "NET", "SHOP", "MELI", "NU", "APP", "ANET", "VRT"],
  },
  {
    id: "deep-value-turnarounds",
    label: "Deep Value & Turnarounds",
    group: "regions-styles",
    tickers: ["INTC", "PFE", "BMY", "CVS", "VZ", "T", "C", "WFC", "F", "GM", "PYPL", "BA"],
  },
];
