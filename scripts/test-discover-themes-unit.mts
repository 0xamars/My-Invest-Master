/**
 * Theme membership and cached-market-cap ranking.
 *   npx tsx --tsconfig tsconfig.json scripts/test-discover-themes-unit.mts
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { DISCOVER_CATEGORIES } from "../src/data/discover-themes.ts";
import { discoverThemePath } from "../src/lib/chrome/nav.ts";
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
import {
  cycleTypeaheadIndex,
  DISCOVER_SEARCH_DEBOUNCE_MS,
} from "../src/lib/invest/discover-typeahead.ts";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

const TICKER = /^[A-Z][A-Z0-9.]{0,9}$/;
const themes = listDiscoverThemes();

assert(themes.length >= 9, "the starting taxonomy has a theme for each category");
assert(
  DISCOVER_CATEGORIES.some((category) => (category.themes?.length ?? 0) > 1),
  "at least one category has a single level of sub-themes",
);

const ids = new Set<string>();
for (const category of DISCOVER_CATEGORIES) {
  assert(category.id && category.label, "every category has an id and a label");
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
  assert(theme.tickers.length >= 5, `${theme.label} has at least 5 candidates`);
  assert(theme.tickers.length <= 15, `${theme.label} stays within about 15 candidates`);
  const seen = new Set<string>();
  for (const ticker of theme.tickers) {
    assert(TICKER.test(ticker), `${theme.label} ticker ${ticker} is a symbol`);
    assert(!seen.has(ticker), `${ticker} is duplicated in ${theme.label}`);
    seen.add(ticker);
  }
}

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
const ai = menu.find((group) => group.id === "ai");
assert(ai?.themeId === null, "AI is a group");
assert(
  ai?.options.map((option) => option.label).join(",") ===
    "Chips,Networking,Data Centres,Software",
  "AI sub-themes stay one level",
);
assert(
  menu.find((group) => group.id === "space")?.themeId === "space",
  "Space is selectable on its own",
);
assert(discoverThemePath("ai-chips") === "/invest/discover?theme=ai-chips", "theme url");
assert(discoverThemePath("  ") === "/invest/discover", "blank theme stays on Discover");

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
  DISCOVER_SEARCH_DEBOUNCE_MS >= 200 && DISCOVER_SEARCH_DEBOUNCE_MS <= 300,
  "search debounce stays around 200–300 ms",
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
const stocks = source("src/components/invest/discover-stock-search.tsx");
const landing = source("src/components/invest/discover-landing.tsx");
const page = source("src/app/invest/discover/page.tsx");
const loader = source("src/lib/invest/discover-leaders-load.ts");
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
assert(category.includes("investDiscoverPath"), "a row opens the rating page");
assert(category.includes("DiscoverWatchlistButton"), "a row can be added to the watchlist");
assert(button.includes("Add to Watchlist"), "the add control uses the watchlist label");
assert(button.includes("On watchlist"), "a saved ticker reads On watchlist");
assert(button.includes("addTicker"), "add uses the existing watchlist path");
assert(button.includes("Sign in"), "adding needs sign-in");
assert(stocks.includes("ArrowDown") && stocks.includes("ArrowUp"), "typeahead handles arrows");
assert(stocks.includes("Enter") && stocks.includes("Escape"), "typeahead handles Enter and Escape");
assert(stocks.includes("searchAssetsFromApi"), "typeahead uses the existing search endpoint");
assert(stocks.includes("DISCOVER_SEARCH_DEBOUNCE_MS"), "typeahead uses the shared debounce");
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
].join("\n");
assert(!/freedom|leftover|ynab|simply wall/i.test(copy), "Discover theme copy stays plain");

console.log("discover theme unit tests passed");
