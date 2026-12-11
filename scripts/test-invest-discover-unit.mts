/**
 * Discover placeholders, removed Invest redirects, and the server hub branch.
 *   npx tsx --tsconfig tsconfig.json scripts/test-invest-discover-unit.mts
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { investLandingKind } from "../src/lib/invest/landing.ts";
import { investHubTiles } from "../src/lib/invest/hub.ts";
import {
  INVEST_LEGACY_REDIRECTS,
  destinationForLegacyInvestPath,
} from "../src/lib/invest/legacy-redirects.ts";
import {
  DISCOVER_PLACEHOLDER,
  discoverSectionIsPlaceholder,
  discoverSections,
  isDiscoverAiEnabled,
} from "../src/lib/invest/discover-sections.ts";
import { discoverRatingView } from "../src/lib/invest/discover-rating.ts";
import type { InvestSalsaRating } from "../src/lib/analysis/rating/types.ts";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function redirectDestination(source: string): string | null {
  const hit = INVEST_LEGACY_REDIRECTS.find((entry) => entry.source === source);
  return hit ? hit.destination : null;
}

assert(investLandingKind(true) === "hub", "flag on selects the hub before paint");
assert(investLandingKind(false) === "book", "flag off keeps the book");

const investPage = readFileSync(
  join(process.cwd(), "src/app/invest/page.tsx"),
  "utf8",
);
assert(
  investPage.includes('isFeatureEnabled("home_overview_v2"'),
  "the Invest page resolves the flag on the server",
);
assert(
  !investPage.includes("useFeatureFlag"),
  "the Invest page does not wait on a client flag",
);

const home = readFileSync(
  join(process.cwd(), "src/components/invest/invest-home-content.tsx"),
  "utf8",
);
assert(!home.includes("useFeatureFlag"), "Invest home does not read the flag in the browser");
assert(!home.includes("16-step framework"), "the 16-step card is gone");
assert(!home.includes("Early Opp"), "Early Opp is not linked from Invest home");
assert(!home.includes("/invest/assess"), "Assess is not linked from Invest home");
assert(!home.includes("/invest/checkup"), "Checkup is not linked from Invest home");
assert(!home.includes("/invest/early-opp"), "Early Opp path is not linked from Invest home");

const hub = readFileSync(
  join(process.cwd(), "src/components/invest/invest-hub.tsx"),
  "utf8",
);
assert(hub.includes('data-invest-hub="true"'), "the hub marks itself for the first paint");
assert(
  !hub.includes("<PageLoading"),
  "the hub does not paint a different page while holdings load",
);

const tiles = investHubTiles();
assert(
  tiles.map((tile) => tile.title).join(",") === "Portfolio,Watchlist,Options,Discover",
  "hub tiles are Portfolio, Watchlist, Options, and Discover",
);
assert(
  tiles.every((tile) => !/assess|early opp|checkup/i.test(tile.title)),
  "removed tools have no hub tile",
);

for (const source of [
  "/invest/checkup",
  "/invest/assess",
  "/invest/assess/:path*",
  "/invest/early-opp",
  "/invest/early-opp/:path*",
]) {
  assert(redirectDestination(source) === "/invest", `${source} redirects to /invest`);
  assert(
    INVEST_LEGACY_REDIRECTS.find((entry) => entry.source === source)?.permanent === false,
    `${source} is a temporary redirect`,
  );
}
assert(destinationForLegacyInvestPath("/invest/checkup") === "/invest", "checkup path helper");
assert(destinationForLegacyInvestPath("/invest/assess") === "/invest", "assess path helper");
assert(
  destinationForLegacyInvestPath("/invest/assess/EXMPL") === "/invest",
  "assess symbol path helper",
);
assert(destinationForLegacyInvestPath("/invest/early-opp") === "/invest", "early opp path helper");
assert(
  destinationForLegacyInvestPath("/invest/early-opp/EXMPL") === "/invest",
  "early opp symbol path helper",
);

assert(isDiscoverAiEnabled({}) === false, "Discover AI is off when unset");
assert(isDiscoverAiEnabled({ DISCOVER_AI_ENABLED: "0" }) === false, "0 keeps Discover AI off");
assert(isDiscoverAiEnabled({ DISCOVER_AI_ENABLED: "false" }) === false, "false keeps Discover AI off");
assert(isDiscoverAiEnabled({ DISCOVER_AI_ENABLED: "1" }) === true, "1 turns Discover AI on");
assert(isDiscoverAiEnabled({ DISCOVER_AI_ENABLED: "true" }) === true, "true turns Discover AI on");

const off = discoverSections({
  enabled: false,
  narrative: {
    source: "ai",
    overview: "Should not show",
    opportunity: "Should not show",
    risk: "Should not show",
  },
});
assert(off.placeholder === true, "switch off is the placeholder state");
assert(off.overview === DISCOVER_PLACEHOLDER.overview, "overview placeholder");
assert(off.opportunity === DISCOVER_PLACEHOLDER.opportunity, "opportunity placeholder");
assert(off.risk === DISCOVER_PLACEHOLDER.risk, "risk placeholder");
assert(off.overview === "AI overview coming soon", "overview copy");
assert(discoverSectionIsPlaceholder("overview", off.overview), "overview is marked a placeholder");

const fallback = discoverSections({
  enabled: true,
  narrative: {
    source: "fallback",
    overview: "Draft that did not come from the model",
    opportunity: "Draft",
    risk: "Draft",
  },
});
assert(fallback.placeholder === true, "a fallback draft stays behind the placeholder");

const live = discoverSections({
  enabled: true,
  narrative: {
    source: "cache",
    overview: "Margins are high and the balance sheet is strong.",
    opportunity: "Named product line can grow.",
    risk: "The price already assumes that growth.",
  },
});
assert(live.placeholder === false, "cached narrative is shown");
assert(
  live.overview === "Margins are high and the balance sheet is strong.",
  "overview uses the cached text",
);
assert(live.opportunity === "Named product line can grow.", "opportunity uses the cached text");
assert(live.risk === "The price already assumes that growth.", "risk uses the cached text");

const missing = discoverRatingView(null);
assert(missing.available === false && missing.score10 === null, "a missing rating has no number");

const partial = {
  score: null,
  label: null,
  radar: [{ key: "growth", label: "Growth", value: 80 }],
} as unknown as InvestSalsaRating;
assert(
  discoverRatingView(partial).available === false,
  "a null overall score is not shown as a rating",
);

const ready = {
  score: 72,
  label: "Favorable",
  radar: [
    { key: "growth", label: "Growth", value: 80 },
    { key: "valuation", label: "Valuation", value: null },
  ],
} as unknown as InvestSalsaRating;
const view = discoverRatingView(ready);
assert(view.available && view.score10 === "7.2", "72 on the engine scale displays as 7.2");
assert(view.label === "Favorable", "the engine label is kept");
assert(view.pillars[1]?.score10 === "—", "a missing pillar stays blank");

const company = readFileSync(
  join(process.cwd(), "src/components/invest/discover-company.tsx"),
  "utf8",
);
assert(company.includes("Educational, not advice."), "Discover carries the educational note");
assert(
  company.includes("Not a buy or sell signal."),
  "the rating is framed as a summary, not a signal",
);
assert(!/freedom|leftover|ynab|simply wall/i.test(company), "Discover copy stays plain");

const loader = readFileSync(
  join(process.cwd(), "src/lib/invest/discover-load.ts"),
  "utf8",
);
const gateAt = loader.indexOf("if (!isDiscoverAiEnabled())");
const callAt = loader.indexOf("await getNarrativeBundle");
assert(gateAt !== -1 && callAt !== -1 && gateAt < callAt, "OpenRouter stays behind the switch");
assert(loader.includes("getAnalysisPackage"), "the rating reads the FMP cache layer");

const removed = [
  "src/app/invest/checkup/page.tsx",
  "src/app/invest/assess/page.tsx",
  "src/app/invest/early-opp/page.tsx",
  "src/app/api/invest/assess/route.ts",
  "src/app/api/invest/early-opp/route.ts",
];
for (const file of removed) {
  let exists = true;
  try {
    readFileSync(join(process.cwd(), file));
  } catch {
    exists = false;
  }
  assert(!exists, `${file} is removed`);
}

console.log("invest discover unit tests passed");
