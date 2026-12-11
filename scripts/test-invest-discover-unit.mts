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
import {
  decideNarrativeBudget,
  discoverAiMonthlyBudgetUsd,
  parseSpendSum,
  resolveGenerationCost,
  utcMonthBounds,
} from "../src/lib/invest/discover-budget.ts";
import { DISCOVER_EVAL_MODELS } from "../src/lib/ai/model-prices.ts";
import {
  DISCOVER_EVAL_MAX_TOKENS,
  DISCOVER_EVAL_SPEND_CAP_USD,
  DISCOVER_EVAL_TICKERS,
  discoverEvalSummaries,
  estimateDiscoverEvalCallUsd,
} from "../src/lib/invest/discover-model-eval.ts";
import { readAssistantText } from "../src/lib/ai/message-text.ts";
import { narrativeReasoningForModel } from "../src/lib/ai/narrative-request.ts";
import {
  DISCOVER_EVAL_BRANCH,
  redactDiscoverEvalText,
  shouldRunDiscoverModelEval,
} from "../scripts/discover-model-eval.mjs";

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

assert(
  discoverAiMonthlyBudgetUsd({}) === 10,
  "the monthly narrative budget defaults to 10 USD",
);
assert(
  discoverAiMonthlyBudgetUsd({ DISCOVER_AI_MONTHLY_BUDGET_USD: "25" }) === 25,
  "DISCOVER_AI_MONTHLY_BUDGET_USD overrides the default",
);
assert(
  discoverAiMonthlyBudgetUsd({ DISCOVER_AI_MONTHLY_BUDGET_USD: "0" }) === 0,
  "a zero budget is a real cap",
);
assert(
  discoverAiMonthlyBudgetUsd({ DISCOVER_AI_MONTHLY_BUDGET_USD: "nope" }) === 10,
  "a non-numeric budget keeps the default",
);
assert(
  discoverAiMonthlyBudgetUsd({ DISCOVER_AI_MONTHLY_BUDGET_USD: "-3" }) === 10,
  "a negative budget keeps the default",
);

const december = utcMonthBounds(new Date("2026-12-11T20:46:00.000Z"));
assert(december.start === "2026-12-01T00:00:00.000Z", "December starts on the UTC month");
assert(december.end === "2027-01-01T00:00:00.000Z", "December ends at the next UTC month");
const newYear = utcMonthBounds(new Date("2027-01-01T00:00:00.000Z"));
assert(newYear.start === "2027-01-01T00:00:00.000Z", "the UTC month rolls at midnight");
assert(newYear.end === "2027-02-01T00:00:00.000Z", "January ends at February UTC");

const under = decideNarrativeBudget({ spentUsd: 9.99, budgetUsd: 10 });
assert(under.allow === true && under.reason === "ok", "spend under the cap can generate");
const reached = decideNarrativeBudget({ spentUsd: 10, budgetUsd: 10 });
assert(
  reached.allow === false && reached.reason === "over_budget",
  "generation stops once spend reaches the budget",
);
const over = decideNarrativeBudget({ spentUsd: 10.01, budgetUsd: 10 });
assert(over.allow === false, "spend past the budget stays stopped");
const unreadable = decideNarrativeBudget({ spentUsd: null, budgetUsd: 10 });
assert(
  unreadable.allow === false && unreadable.reason === "unreadable",
  "an unreadable ledger stops new generations",
);

const paused = discoverSections({
  enabled: true,
  narrative: {
    source: "fallback",
    overview: "Narrative paused until next month. Scores above are unchanged.",
    opportunity: "Should not show",
    risk: "Should not show",
  },
});
assert(paused.placeholder === true, "an over-budget generation uses the placeholder");
assert(paused.overview === "AI overview coming soon", "over budget is not an error on Discover");
assert(
  paused.opportunity === "AI opportunity coming soon",
  "opportunity stays on the coming-soon line",
);
assert(paused.risk === "AI risk coming soon", "risk stays on the coming-soon line");

const stillCached = discoverSections({
  enabled: true,
  narrative: {
    source: "cache",
    overview: "Cached overview still shows.",
    opportunity: "Cached opportunity still shows.",
    risk: "Cached risk still shows.",
  },
});
assert(stillCached.placeholder === false, "cached text still serves when the cap is hit");
assert(
  stillCached.overview === "Cached overview still shows.",
  "the cached overview is unchanged by the budget",
);

assert(parseSpendSum([{ sum: "1.25" }]) === 1.25, "a string sum from the ledger parses");
assert(parseSpendSum([{ sum: null }]) === 0, "an empty month sums to zero");
assert(parseSpendSum("nope") === null, "a broken sum fails closed");

const fromProvider = resolveGenerationCost({
  model: "x-ai/grok-4.6",
  usageCost: 0.0123,
  promptTokens: 1000,
  completionTokens: 200,
  maxTokens: 3200,
});
assert(
  fromProvider.source === "openrouter" && fromProvider.costUsd === 0.0123,
  "OpenRouter usage.cost is the recorded price",
);
const fromTokens = resolveGenerationCost({
  model: "anthropic/claude-haiku-5.5",
  usageCost: null,
  promptTokens: 1000,
  completionTokens: 500,
  maxTokens: 700,
});
assert(fromTokens.source === "token_price", "missing usage.cost falls back to token prices");
assert(
  Math.abs(fromTokens.costUsd - (1000 * 0.0000001 + 500 * 0.0000005)) < 1e-12,
  "Haiku 5.5 is priced at the catalog per-token rates",
);
const unknown = resolveGenerationCost({
  model: "example/not-listed",
  usageCost: null,
  promptTokens: 1000,
  completionTokens: 100,
  maxTokens: 700,
});
assert(
  unknown.source === "token_price" &&
    unknown.costUsd === 1000 * 0.000002 + 100 * 0.00001,
  "an unknown model uses the dearest known token price",
);
const free = resolveGenerationCost({
  model: "x-ai/grok-4.6",
  usageCost: 0,
  promptTokens: 10,
  completionTokens: 10,
  maxTokens: 700,
});
assert(free.source === "openrouter" && free.costUsd === 0, "a reported zero cost is kept");

const generate = readFileSync(
  join(process.cwd(), "src/lib/analysis/narrative/generate.ts"),
  "utf8",
);
const cacheReadAt = generate.indexOf("await readNarrativeDb");
const budgetGateAt = generate.indexOf("const gate = await narrativeGenerationBudget");
const freshAt = generate.indexOf("await generateFresh");
assert(
  cacheReadAt !== -1 && budgetGateAt !== -1 && freshAt !== -1 &&
    cacheReadAt < budgetGateAt && budgetGateAt < freshAt,
  "the budget is checked after the cache read and before a new generation",
);
assert(
  generate.includes('reason: gate.reason === "over_budget" ? "monthly_budget"'),
  "hitting the budget is logged as a pause, not a request failure",
);

const provider = readFileSync(
  join(process.cwd(), "src/lib/ai/providers/openrouter.ts"),
  "utf8",
);
assert(provider.includes("usage: { include: true }"), "OpenRouter requests include usage cost");

const migration = readFileSync(
  join(process.cwd(), "supabase/migrations/023_discover_ai_spend.sql"),
  "utf8",
);
assert(migration.includes("enable row level security"), "the spend table enables row level security");
assert(
  migration.includes("grant select, insert on table public.discover_ai_spend to service_role"),
  "only the service role can read and insert spend",
);
assert(
  migration.includes("revoke all on table public.discover_ai_spend from public, anon, authenticated, service_role"),
  "anon and authenticated grants are revoked",
);

const hiddenKey = "sk-or-v1-eval-secret-value";
const redacted = redactDiscoverEvalText(`Authorization: Bearer ${hiddenKey} body ${hiddenKey}`, {
  OPENROUTER_API_KEY: hiddenKey,
});
assert(!redacted.includes(hiddenKey), "eval logs do not print the OpenRouter key");
assert(redacted.includes("[redacted]"), "a leaked key is replaced before the log is written");

assert(shouldRunDiscoverModelEval({}) === false, "the eval does not run outside Vercel preview");
assert(
  shouldRunDiscoverModelEval({
    VERCEL_ENV: "production",
    VERCEL_GIT_COMMIT_REF: DISCOVER_EVAL_BRANCH,
  }) === false,
  "production builds skip the eval",
);
assert(
  shouldRunDiscoverModelEval({
    VERCEL_ENV: "preview",
    VERCEL_GIT_COMMIT_REF: "some-other-branch",
  }) === false,
  "other preview branches skip the eval",
);
assert(
  shouldRunDiscoverModelEval({
    VERCEL_ENV: "preview",
    VERCEL_GIT_COMMIT_REF: DISCOVER_EVAL_BRANCH,
  }) === true,
  "this preview branch runs the eval",
);

let evalEstimate = 0;
for (const model of DISCOVER_EVAL_MODELS) {
  evalEstimate += estimateDiscoverEvalCallUsd(model, 80_000) * 3;
}
assert(evalEstimate < 1, `one eval pass stays under $1 (estimate ${evalEstimate})`);
assert(DISCOVER_EVAL_SPEND_CAP_USD < 1, "the eval cap itself is under $1");
assert(DISCOVER_EVAL_MAX_TOKENS === 1500, "the eval allows about 1500 tokens for the full JSON");
assert(
  DISCOVER_EVAL_TICKERS.join(",") === "NVDA,CRDO,IONQ",
  "the eval runs NVDA, CRDO, and IONQ",
);
assert(
  narrativeReasoningForModel("anthropic/claude-haiku-5.5").effort === "none",
  "Haiku 5.5 can turn reasoning off",
);
assert(
  narrativeReasoningForModel("openai/gpt-6-luna").effort === "none",
  "GPT-6 Luna can turn reasoning off",
);
assert(
  narrativeReasoningForModel("anthropic/claude-sonnet-5").effort === "none",
  "Sonnet 5 can turn reasoning off",
);
assert(
  narrativeReasoningForModel("x-ai/grok-4.6").effort === "low" &&
    narrativeReasoningForModel("google/gemini-3.8-flash").effort === "low",
  "mandatory reasoning models use the lowest accepted effort",
);
assert(
  narrativeReasoningForModel("example/unknown").effort === "low",
  "an unknown model does not send effort none",
);
const parts = readAssistantText([
  { type: "reasoning", text: "hidden" },
  { type: "text", text: "{\"ok\":true}" },
]);
assert(parts.text === "{\"ok\":true}" && parts.shape === "array", "text parts are the answer");
assert(readAssistantText("  hi ").text === "hi", "a string answer is trimmed");
assert(readAssistantText(null).shape === "empty", "a missing answer is empty");

const summaries = discoverEvalSummaries([
  {
    model: "x-ai/grok-4.6",
    ok: true,
    promptTokens: 100,
    completionTokens: 40,
    costUsd: 0.002,
    latencyMs: 1000,
    finishReason: "stop",
  },
  {
    model: "x-ai/grok-4.6",
    ok: true,
    promptTokens: 300,
    completionTokens: 60,
    costUsd: 0.004,
    latencyMs: 3000,
    finishReason: "length",
  },
  {
    model: "x-ai/grok-4.6",
    ok: false,
    promptTokens: null,
    completionTokens: null,
    costUsd: null,
    latencyMs: 500,
    finishReason: "timeout",
  },
]);
const grok = summaries.find((row) => row.model === "x-ai/grok-4.6");
assert(grok?.ok === 2 && grok.of === 3, "the summary counts successful write-ups out of 3");
assert(grok?.avg_prompt_tokens === 200, "average prompt tokens use the successful write-ups");
assert(grok?.avg_completion_tokens === 50, "average completion tokens use the successful write-ups");
assert(grok?.avg_cost === 0.003, "average cost is per successful write-up");
assert(grok?.avg_latency_ms === 2000, "average latency uses the successful write-ups");
assert(
  grok?.finish_reasons.join(",") === "length,timeout",
  "the summary lists finish reasons other than stop",
);

const aiClient = readFileSync(join(process.cwd(), "src/lib/ai/client.ts"), "utf8");
assert(
  aiClient.includes("narrativeOpenRouterOptions"),
  "narrative generation uses the same reasoning and JSON request as the eval",
);
assert(provider.includes("response_format"), "narrative requests can ask for a JSON object");
assert(
  DISCOVER_EVAL_MODELS.includes("google/gemini-3.8-flash"),
  "the eval uses the current Gemini Flash id",
);
assert(
  !DISCOVER_EVAL_MODELS.includes("google/gemini-3-flash"),
  "the missing gemini-3-flash id is not called",
);

const pkg = JSON.parse(
  readFileSync(join(process.cwd(), "package.json"), "utf8"),
) as { scripts: { build: string } };
assert(
  pkg.scripts.build.startsWith("node scripts/discover-model-eval.mjs"),
  "the eval runs at the start of the build",
);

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
