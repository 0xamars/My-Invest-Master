/**
 * Theme membership and cached-market-cap ranking.
 *   npx tsx --tsconfig tsconfig.json scripts/test-discover-themes-unit.mts
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { DISCOVER_CATEGORIES, DISCOVER_GROUPS } from "../src/data/discover-themes.ts";
import { discoverGroupPath, discoverThemePath } from "../src/lib/chrome/nav.ts";
import {
  DISCOVER_LEADER_LIMIT,
  DISCOVER_LEADERS_LABEL,
  DISCOVER_NOT_A_RECOMMENDATION,
  rankDiscoverLeaders,
  type DiscoverCandidateQuote,
} from "../src/lib/invest/discover-leaders.ts";
import {
  discoverThemeHeading,
  discoverThemeMenu,
  findDiscoverTheme,
  listDiscoverThemes,
} from "../src/lib/invest/discover-themes.ts";
import type { DiscoverCategory } from "../src/data/discover-themes.ts";
import {
  cycleTypeaheadIndex,
  DISCOVER_SEARCH_DEBOUNCE_MS,
} from "../src/lib/invest/discover-typeahead.ts";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

const TICKER = /^[A-Z][A-Z0-9.]{0,9}$/;
const themes = listDiscoverThemes();

assert(themes.length === 111, "Discover keeps 111 selectable categories");
assert(themes.length >= 90, "Discover covers sectors, industries, themes, income, funds, and regions");
assert(
  DISCOVER_GROUPS.map((group) => group.id).join(",") ===
    "sectors,industries,themes,income,funds,regions-styles",
  "groups stay in display order",
);
assert(DISCOVER_GROUPS.length === 6, "Discover has six category groups");
assert(
  DISCOVER_GROUPS.map((group) => group.label).join(",") ===
    "Sectors,Industries,Themes,Income,Funds,Regions & Styles",
  "group labels stay readable",
);
assert(
  DISCOVER_CATEGORIES.some((category) => (category.themes?.length ?? 0) > 1),
  "at least one category has a single level of sub-themes",
);

const ids = new Set<string>();
for (const category of DISCOVER_CATEGORIES) {
  assert(category.id && category.label && category.group, "every category has an id, a label, and a group");
  assert(
    DISCOVER_GROUPS.some((group) => group.id === category.group),
    `${category.label} belongs to a known group`,
  );
  assert(!ids.has(category.id), `duplicate category id ${category.id}`);
  ids.add(category.id);
  const hasThemes = (category.themes?.length ?? 0) > 0;
  const hasTickers = (category.tickers?.length ?? 0) > 0;
  assert(
    hasThemes !== hasTickers,
    `${category.label} is either a theme or a group of sub-themes`,
  );
  assert(
    !category.themes?.some((theme) => "themes" in theme),
    `${category.label} has only one level of sub-themes`,
  );
}

for (const theme of themes) {
  assert(!ids.has(theme.id) || theme.id === theme.categoryId, `duplicate theme id ${theme.id}`);
  if (theme.id !== theme.categoryId) ids.add(theme.id);
  assert(theme.tickers.length > 0, `${theme.label} resolves to zero tickers`);
  assert(theme.tickers.length >= 6, `${theme.label} has at least 6 candidates`);
  assert(theme.tickers.length >= 8, `${theme.label} has at least 8 candidates`);
  assert(theme.tickers.length >= 5, `${theme.label} has at least 5 unique valid tickers`);
  assert(theme.tickers.length <= 15, `${theme.label} stays within about 15 candidates`);
  const seen = new Set<string>();
  for (const ticker of theme.tickers) {
    assert(TICKER.test(ticker), `${theme.label} ticker ${ticker} is a symbol`);
    assert(!seen.has(ticker), `${ticker} is duplicated in ${theme.label}`);
    seen.add(ticker);
  }
}

const tickerPools = new Map<string, string>();
for (const theme of themes) {
  const pool = [...theme.tickers].map((ticker) => ticker.toUpperCase()).sort().join(",");
  const prior = tickerPools.get(pool);
  assert(!prior, `${theme.id} shares its ticker pool with ${prior}`);
  tickerPools.set(pool, theme.id);
}

function themeTickers(id: string): readonly string[] {
  const theme = findDiscoverTheme(id);
  assert(theme, `${id} is a selectable theme`);
  return theme.tickers;
}

function assertExcludes(id: string, banned: readonly string[]): void {
  const tickers = new Set(themeTickers(id));
  for (const ticker of banned) {
    assert(!tickers.has(ticker), `${id} excludes ${ticker}`);
  }
}

function assertIncludes(id: string, required: readonly string[]): void {
  const tickers = new Set(themeTickers(id));
  for (const ticker of required) {
    assert(tickers.has(ticker), `${id} includes ${ticker}`);
  }
}

assertExcludes("drones-defense", ["RTX", "LMT", "NOC", "BA", "GE", "TDG", "LHX"]);
assertIncludes("drones-defense", ["AVAV", "KTOS", "DRS", "TDY", "ESLT"]);
assertExcludes("evtol-air-mobility", ["BA", "GE", "RTX", "LMT", "SPCX", "HON"]);
assertIncludes("evtol-air-mobility", ["JOBY", "ACHR", "EH", "EVEX", "EVTL"]);
assertExcludes("data-center-tower-reits", ["WELL", "PLD", "SPG", "O"]);
assertIncludes("data-center-tower-reits", ["EQIX", "DLR", "AMT", "CCI", "SBAC"]);
assertIncludes("airlines-travel", ["DAL", "UAL", "LUV", "AAL", "RYAAY"]);
assertExcludes("airlines-travel", ["BKNG", "ABNB", "MAR", "HLT"]);
assertIncludes("travel-experience", ["BKNG", "ABNB", "MAR", "HLT", "LYV"]);
assertExcludes("travel-experience", ["DAL", "UAL", "LUV", "AAL", "RCL", "CCL"]);
assertExcludes("gaming-streaming-social", ["GOOGL", "DIS", "META"]);
assertIncludes("gaming-streaming-social", ["NFLX", "SPOT", "RBLX", "TTWO", "RDDT"]);
assertExcludes("oil-gas", ["MPC", "VLO", "PSX", "SLB", "HAL"]);
assertIncludes("oil-gas", ["XOM", "CVX", "COP", "EOG", "CNQ"]);
assertExcludes("materials-commodities", ["LIN", "ECL", "SHW", "APD"]);
assertIncludes("materials-commodities", ["BHP", "RIO", "FCX", "SCCO", "NEM"]);
assertExcludes("power-utilities", ["NEE", "SO", "DUK", "AEP"]);
assertIncludes("power-utilities", ["CEG", "VST", "NRG", "TLN"]);
assertIncludes("utilities", ["NEE", "SO", "DUK", "AEP", "SRE"]);
assertExcludes("utilities", ["CEG", "VST"]);
assertExcludes("ai-chips", ["TSM", "MU", "ASML", "AMAT"]);
assertIncludes("ai-chips", ["NVDA", "AVGO", "AMD", "ARM", "MRVL"]);
assertIncludes("semiconductors", ["TSM", "NVDA", "AVGO"]);
assertExcludes("ai-memory-storage", ["ANET", "DELL", "SMCI", "HPQ"]);
assertIncludes("ai-memory-storage", ["MU", "STX", "WDC", "NTAP", "SNDK"]);
assertExcludes("ai-software", ["GOOGL", "MSFT", "AMZN", "META", "ORCL", "IBM"]);
assertIncludes("ai-software", ["ANT", "PLTR", "APP", "NOW", "CRM"]);
assertIncludes("cloud", ["AMZN", "MSFT", "GOOGL", "ORCL"]);
assertExcludes("power-solar", ["PCG", "NRG", "NEE"]);
assertIncludes("power-solar", ["FSLR", "ENPH", "NXT", "RUN", "SEDG"]);
assertExcludes("power-storage", ["GEV", "NEE", "NRG", "TSLA", "BE"]);
assertIncludes("power-storage", ["FLNC", "ENS", "ALB", "SQM", "QS"]);
assertExcludes("autonomy", ["GOOGL", "GM", "F"]);
assertIncludes("autonomy", ["TSLA", "MBLY", "AUR", "APTV"]);
assertExcludes("evs-batteries", ["GM", "F"]);
assertIncludes("evs-batteries", ["TSLA", "RIVN", "LI", "XPEV", "NIO"]);
assertIncludes("automobiles", ["GM", "F", "TSLA"]);
assertExcludes("digital-health", ["UNH", "CVS", "ISRG"]);
assertIncludes("digital-health", ["HIMS", "VEEV", "DOCS", "TDOC", "OSCR"]);
assertExcludes("capital-markets-brokerages", ["JPM", "BAC", "WFC", "C"]);
assertIncludes("capital-markets-brokerages", ["GS", "MS", "SCHW", "IBKR", "HOOD"]);
assertExcludes("advertising-adtech", ["GOOGL", "AMZN", "META"]);
assertIncludes("advertising-adtech", ["APP", "TTD", "OMC", "PINS"]);
assertExcludes("gig-economy", ["AMZN", "SHOP", "MELI"]);
assertIncludes("gig-economy", ["UBER", "DASH", "ABNB", "LYFT", "CART"]);
assertExcludes("consumer", ["AMZN", "WMT", "COST", "HD"]);
assertIncludes("consumer", ["NKE", "SBUX", "MCD", "CMG", "LULU"]);
assertExcludes("reshoring-infrastructure", ["CAT", "DE", "ETN", "GEV"]);
assertIncludes("reshoring-infrastructure", ["PWR", "URI", "VMC", "MLM"]);
assertExcludes("supply-chain-logistics", ["UNP", "CSX", "NSC"]);
assertIncludes("supply-chain-logistics", ["UPS", "FDX", "ODFL", "XPO"]);
assertIncludes("transportation", ["UNP", "CSX", "NSC"]);
assertExcludes("gene-editing-oncology", ["VRTX", "REGN", "MRNA"]);
assertIncludes("gene-editing-oncology", ["CRSP", "NTLA", "BEAM", "NTRA", "ILMN"]);
assertExcludes("medtech-surgical-robotics", ["ABT", "MDT", "TMO", "DHR"]);
assertIncludes("medtech-surgical-robotics", ["ISRG", "SYK", "BSX", "EW"]);
assertExcludes("inflation-hedges", ["GLD", "IAU", "GDX", "XLE"]);
assertIncludes("inflation-hedges", ["TIP", "VTIP", "STIP", "SCHP"]);
assertExcludes("pipelines-midstream", ["EPD", "MPLX", "PAA", "WES"]);
assertIncludes("pipelines-midstream", ["ENB", "WMB", "KMI", "TRGP", "OKE"]);
assertIncludes("high-yield-mlps", ["EPD", "MPLX", "PAA", "WES", "MO"]);
assertExcludes("copper-critical-minerals", ["BHP", "RIO", "VALE"]);
assertIncludes("copper-critical-minerals", ["FCX", "SCCO", "TECK", "MP", "ALB"]);
assertExcludes("wide-moat-quality", ["AAPL", "GOOGL", "MSFT", "NVDA", "AMZN"]);
assertIncludes("wide-moat-quality", ["BRK.B", "V", "MA", "COST", "SPGI"]);
assertExcludes("reits", ["WELL", "PLD", "EQIX", "AMT", "SPG"]);
assertIncludes("reits", ["O", "VICI", "PSA", "EXR"]);
assertIncludes("real-estate", ["WELL", "PLD", "EQIX", "AMT", "SPG"]);
assert(
  themeTickers("oil-gas").join(",") !== themeTickers("energy").join(","),
  "oil and gas is not the energy sector pool",
);
assert(
  [...themeTickers("media")].sort().join(",") !==
    [...themeTickers("gaming-streaming-social")].sort().join(","),
  "media and gaming keep distinct ticker pools",
);

assert(findDiscoverTheme("ai") === null, "a parent category is not a selectable theme");
assert(findDiscoverTheme("AI-CHIPS")?.id === "ai-chips", "theme ids are matched loosely");
assert(
  discoverThemeHeading(findDiscoverTheme("ai-chips")!) === "AI · Chips",
  "a sub-theme heading names the category",
);
assert(
  discoverThemeHeading(findDiscoverTheme("space")!) === "Space",
  "a top-level theme heading is its own name",
);

const menu = discoverThemeMenu();
assert(
  menu.map((group) => group.id).join(",") ===
    "sectors,industries,themes,income,funds,regions-styles",
  "the menu groups themes for the long list",
);
const themeGroup = menu.find((group) => group.id === "themes");
assert(
  themeGroup?.options.some((option) => option.id === "ai-chips" && option.label === "AI · Chips"),
  "AI chips stays one level under its category",
);
assert(
  themeGroup?.options.some((option) => option.label === "AI · Software"),
  "AI software is selectable",
);
assert(
  themeGroup?.options.some((option) => option.id === "ai-data-centres"),
  "data centres stay on the AI category",
);
assert(
  themeGroup?.options.some((option) => option.id === "power-nuclear" && option.label === "Power & Grid · Nuclear"),
  "nuclear stays selectable",
);
assert(
  themeGroup?.options.some((option) => option.id === "space" && option.label === "Space"),
  "Space is selectable on its own",
);
const quantum = findDiscoverTheme("quantum");
assert(
  quantum?.tickers.join(",") === "IONQ,RGTI,QBTS,QUBT,ARQQ,INFQ,IBM,HON",
  "Quantum is pure-plays plus IBM and Honeywell",
);
assert(
  !quantum?.tickers.some((ticker) =>
    ["MSFT", "GOOGL", "NVDA", "AMZN"].includes(ticker),
  ),
  "Quantum does not rank the mega-cap platforms",
);
assert(findDiscoverTheme("consumer")?.label === "Consumer", "Consumer is a theme");
assert(
  findDiscoverTheme("materials-commodities")?.label === "Materials & Commodities",
  "Materials and commodities is a theme",
);
for (const id of [
  "energy",
  "materials",
  "industrials",
  "consumer-discretionary",
  "consumer-staples",
  "health-care",
  "financials",
  "information-technology",
  "communication-services",
  "utilities",
  "real-estate",
  "biotechnology",
  "cybersecurity",
  "fintech-payments",
  "crypto-miners",
  "crypto-etfs",
  "glp1",
  "defense",
  "evs-batteries",
  "semiconductor-equipment",
  "cloud",
  "autonomy",
  "quantum",
  "consumer",
  "materials-commodities",
  "robotics",
  "dividend",
  "reits",
  "broad-etfs",
  "sector-etfs",
  "chemicals-specialty",
  "gold-precious-metals",
  "copper-critical-minerals",
  "steel-aluminum",
  "construction-engineering",
  "homebuilders-building",
  "airlines-travel",
  "apparel-luxury",
  "food-beverage-agribusiness",
  "ecommerce-marketplaces",
  "managed-care",
  "life-sciences-diagnostics",
  "asset-management-exchanges",
  "capital-markets-brokerages",
  "gaming-streaming-social",
  "advertising-adtech",
  "oilfield-services-refining",
  "pipelines-midstream",
  "ai-memory-storage",
  "ai-edge",
  "power-solar",
  "power-storage",
  "drones-defense",
  "evtol-air-mobility",
  "digital-health",
  "gene-editing-oncology",
  "medtech-surgical-robotics",
  "water-waste",
  "reshoring-infrastructure",
  "supply-chain-logistics",
  "enterprise-saas",
  "gig-economy",
  "sports-betting-gaming",
  "travel-experience",
  "agtech-food-security",
  "private-credit",
  "inflation-hedges",
  "dividend-aristocrats",
  "high-yield-mlps",
  "bdcs-preferred",
  "data-center-tower-reits",
  "industrial-retail-reits",
  "factor-style-etfs",
  "dividend-income-etfs",
  "bond-treasury-etfs",
  "international-em-etfs",
  "commodity-gold-etfs",
  "tech-ai-etfs",
  "canada-us-listed",
  "europe-us-listed",
  "asia-em-us-listed",
  "mega-cap-leaders",
  "wide-moat-quality",
  "high-growth-leaders",
  "deep-value-turnarounds",
]) {
  assert(themes.some((theme) => theme.id === id), `${id} is a selectable theme`);
}
assert(
  findDiscoverTheme("information-technology")?.tickers.includes("ANT"),
  "Anthropic stays on Information Technology",
);
assert(
  findDiscoverTheme("industrials")?.tickers.includes("SPCX"),
  "SpaceX stays on Industrials",
);
assert(
  findDiscoverTheme("space")?.tickers.includes("SPCX"),
  "SpaceX stays on Space",
);
assert(
  findDiscoverTheme("ai-software")?.tickers.includes("ANT"),
  "Anthropic stays on AI software",
);
assert(
  !findDiscoverTheme("quantum")?.tickers.includes("MSFT"),
  "Quantum stays off the mega-cap platforms",
);
const emptyMenu = discoverThemeMenu([
  { id: "empty", label: "Empty", group: "sectors", tickers: [] },
  {
    id: "kept",
    label: "Kept",
    group: "sectors",
    tickers: ["AAA", "BBB", "CCC", "DDD", "EEE"],
  },
] satisfies DiscoverCategory[]);
assert(
  emptyMenu.flatMap((group) => group.options).map((option) => option.id).join(",") === "kept",
  "an empty category is hidden",
);
assert(
  listDiscoverThemes([{ id: "empty", label: "Empty", group: "themes", tickers: [] }]).length === 0,
  "a category with no tickers is not shown",
);
assert(discoverThemePath("ai-chips") === "/invest/discover?theme=ai-chips", "theme url");
assert(discoverThemePath("  ") === "/invest/discover", "blank theme stays on Discover");
assert(discoverGroupPath("sectors") === "/invest/discover?group=sectors", "group url");

const quotes = new Map<string, DiscoverCandidateQuote | null>([
  ["AAA", { symbol: "AAA", name: "Alpha Co", marketCap: 50_000_000_000, score10: "7.2" }],
  ["BBB", { symbol: "BBB", name: "Beta Co", marketCap: 10_000_000_000, score10: "—" }],
  ["CCC", { symbol: "CCC", name: null, marketCap: 40_000_000_000 }],
  ["DDD", { symbol: "DDD", name: "Delta Co", marketCap: null }],
  ["EEE", { symbol: "EEE", name: "Echo Co", marketCap: 0 }],
  ["FFF", { symbol: "FFF", name: "Fox Co", marketCap: 30_000_000_000, score10: "  " }],
  ["GGG", { symbol: "GGG", name: "Golf Co", marketCap: 20_000_000_000 }],
  ["HHH", { symbol: "HHH", name: "Hotel Co", marketCap: 5_000_000_000 }],
  ["ZZZ", { symbol: "ZZZ", name: "Not a candidate", marketCap: 9_000_000_000_000 }],
]);

const leaders = rankDiscoverLeaders(
  ["AAA", "BBB", "CCC", "DDD", "EEE", "FFF", "aaa", "GGG", "HHH", "III"],
  quotes,
);
assert(leaders.length === DISCOVER_LEADER_LIMIT, "only the top 5 are shown");
assert(
  leaders.map((row) => row.symbol).join(",") === "AAA,CCC,FFF,GGG,BBB",
  "leaders are ranked by cached market cap",
);
assert(leaders[0]?.marketCapLabel === "$50.0B", "market cap uses the existing compact format");
assert(leaders[0]?.score10 === "7.2", "a cached rating is kept");
assert(leaders[1]?.name === "CCC", "a missing company name stays the ticker");
assert(leaders[1]?.score10 === null, "a missing rating is not filled in");
assert(leaders[2]?.score10 === null, "a blank rating is not shown");
assert(
  leaders.every((row) => row.symbol !== "DDD" && row.symbol !== "EEE" && row.symbol !== "III"),
  "missing, zero, and unknown quotes are skipped",
);
assert(leaders.every((row) => row.symbol !== "ZZZ"), "a quote outside the theme is ignored");
assert(leaders.filter((row) => row.symbol === "AAA").length === 1, "duplicate candidates collapse");
assert(
  rankDiscoverLeaders(["HHH"], quotes)[0]?.marketCap === 5_000_000_000,
  "the market cap is the cached figure, not a replacement",
);

assert(
  DISCOVER_SEARCH_DEBOUNCE_MS >= 180 && DISCOVER_SEARCH_DEBOUNCE_MS <= 250,
  "search debounce stays around 180–250 ms",
);
assert(cycleTypeaheadIndex(0, 3, "down") === 1, "down moves to the next result");
assert(cycleTypeaheadIndex(2, 3, "down") === 0, "down wraps");
assert(cycleTypeaheadIndex(0, 3, "up") === 2, "up wraps");
assert(cycleTypeaheadIndex(0, 0, "down") === 0, "an empty list stays put");

const root = process.cwd();
function source(path: string): string {
  return readFileSync(join(root, path), "utf8");
}

const category = source("src/components/invest/discover-category.tsx");
const browser = source("src/components/invest/discover-category-browser.tsx");
const table = source("src/components/invest/discover-leaders-table.tsx");
const stocks = source("src/components/invest/discover-stock-search.tsx");
const landing = source("src/components/invest/discover-landing.tsx");
const page = source("src/app/invest/discover/page.tsx");
const loader = source("src/lib/invest/discover-leaders-load.ts");
const discoverLoad = source("src/lib/invest/discover-load.ts");
const button = source("src/components/invest/discover-watchlist-button.tsx");
const sections = source("src/lib/invest/discover-sections.ts");

assert(
  DISCOVER_LEADERS_LABEL === "Largest companies in this theme by market cap",
  "the list is labeled by market cap",
);
assert(
  DISCOVER_NOT_A_RECOMMENDATION === "This is not a recommendation.",
  "the list is not a recommendation",
);
assert(category.includes("DISCOVER_LEADERS_LABEL"), "the category shows the market-cap label");
assert(
  category.includes("DISCOVER_NOT_A_RECOMMENDATION"),
  "the category shows that this is not a recommendation",
);
assert(category.includes("Educational, not advice."), "the category carries the educational note");
assert(category.includes("DiscoverCategoryBrowser"), "the category view uses the browser");
assert(browser.includes("data-discover-groups"), "categories are grouped in the list");
assert(browser.includes("data-discover-filter"), "the category browser can filter a long list");
assert(browser.includes("overflow-x-auto"), "group tabs stay horizontally scrollable");
assert(browser.includes("flex-wrap"), "category pills wrap on small screens");
assert(browser.includes('"use client"'), "the category browser is a client component");
assert(category.includes("DiscoverLeadersTable"), "leaders render from the client table");
assert(!category.includes("DataTable"), "the server category view does not render DataTable");
assert(!category.includes("getKey"), "the server category view does not pass getKey");
assert(table.includes('"use client"'), "the leaders table is a client component");
assert(table.includes("investTickerPath"), "a row opens the stock page");
assert(table.includes("getKey="), "getKey stays next to the client table");
assert(table.includes("<Link"), "a ticker row is a link");
assert(table.includes("DiscoverWatchlistButton"), "a row can be added to the watchlist");
assert(stocks.includes("investTickerPath"), "search opens the stock page");
assert(stocks.includes("TickerAutocomplete"), "Discover search uses the shared ticker autocomplete");
const autocomplete = source("src/components/ticker/ticker-autocomplete.tsx");
assert(autocomplete.includes('role="option"'), "a search result is an option");
assert(autocomplete.includes("onMouseDown"), "option presses stay pointer-safe");
assert(discoverLoad.includes("omitted: true"), "an AI failure drops the summary");
assert(source("src/app/invest/discover/error.tsx").includes('"use client"'), "Discover has an error boundary");
assert(source("src/app/error.tsx").includes('"use client"'), "the app has an error boundary");
assert(
  source("src/app/global-error.tsx").includes("<html") &&
    source("src/app/global-error.tsx").includes("<body"),
  "the root error boundary includes the document",
);
assert(button.includes("Add to Watchlist"), "the add control uses the watchlist label");
assert(button.includes("On watchlist"), "a saved ticker reads On watchlist");
assert(button.includes("addTicker"), "add uses the existing watchlist path");
assert(button.includes("Sign in"), "adding needs sign-in");
assert(autocomplete.includes("ArrowDown") && autocomplete.includes("ArrowUp"), "typeahead handles arrows");
assert(autocomplete.includes("Enter") && autocomplete.includes("Escape"), "typeahead handles Enter and Escape");
assert(
  source("src/hooks/use-asset-search.ts").includes("searchAssetsFromApi"),
  "typeahead uses the existing search endpoint",
);
assert(stocks.includes("DISCOVER_SEARCH_DEBOUNCE_MS"), "typeahead uses the shared debounce");
assert(
  autocomplete.includes("TICKER_AUTOCOMPLETE") ||
    source("src/hooks/use-asset-search.ts").includes("TICKER_AUTOCOMPLETE_DEBOUNCE_MS"),
  "shared autocomplete uses the live debounce",
);
assert(
  category.includes("Discover Category") &&
    source("src/components/invest/discover-stocks.tsx").includes("Discover Stocks"),
  "Discover splits into two sections",
);
assert(
  landing.includes("DiscoverCategorySection") && landing.includes("DiscoverStocksSection"),
  "the flagged landing renders both sections",
);
assert(landing.includes("overview ?"), "the two sections follow the home overview flag");
assert(landing.includes("DiscoverSearchPanel"), "the flag-off landing keeps the existing search");
assert(page.includes('isFeatureEnabled("home_overview_v2"'), "Discover still resolves the flag on the server");
assert(
  page.indexOf("if (!userId)") < page.indexOf("await loadDiscoverLeaders"),
  "leaders are loaded for a signed-in account",
);
assert(page.includes("overview ? findDiscoverTheme"), "theme ranking stays behind the flag");
assert(loader.includes("getCachedQuotes"), "ranking reads the existing quote cache");
assert(!loader.includes("buildInvestSalsaRating"), "the list does not build a rating per row");
assert(!loader.includes("getNarrativeBundle"), "the list does not call the narrative model");
assert(sections.includes("DISCOVER_AI_ENABLED"), "Discover AI still uses its own switch");

const copy = [
  category,
  stocks,
  landing,
  button,
  source("src/components/invest/discover-stocks.tsx"),
  source("src/lib/invest/discover-leaders.ts"),
  source("src/data/discover-themes.ts"),
  browser,
].join("\n");
assert(!/freedom|leftover|ynab|simply wall/i.test(copy), "Discover theme copy stays plain");

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx")) out.push(full);
  }
  return out;
}

const dataTableUsers = walk(join(root, "src")).filter((file) => {
  if (file.endsWith(`${join("components", "ui", "data-table.tsx")}`)) return false;
  return source(file.slice(root.length + 1)).includes("DataTable");
});
assert(dataTableUsers.length > 0, "DataTable still has a caller");
for (const file of dataTableUsers) {
  const text = source(file.slice(root.length + 1));
  assert(
    text.includes('"use client"') || text.includes("'use client'"),
    `${file} passes DataTable from a client component`,
  );
}

const counts = new Map<string, number>();
for (const theme of themes) {
  counts.set(theme.groupLabel, (counts.get(theme.groupLabel) ?? 0) + 1);
}
console.log(
  `discover themes: ${themes.length} leaves`,
  [...counts.entries()].map(([label, count]) => `${label} ${count}`).join(", "),
);
console.log("discover theme unit tests passed");
