/**
 * Home overview totals, below-high, and holding target gap.
 *   npx tsx --tsconfig tsconfig.json scripts/test-home-overview-unit.mts
 */
import { normalizeBudgetPlan } from "../src/lib/budget/migrate-plan.ts";
import { budgetPurposeTotals } from "../src/lib/budget/group-purpose.ts";
import { homeRetireOverview } from "../src/lib/journey/signed-in-home.ts";
import {
  HOME_OVERVIEW_BUTTON,
  HOME_OVERVIEW_DISCLAIMER,
  INVEST_EMPTY_HUB,
  homeBudgetOverviewCard,
  homeInvestOverviewCard,
  homeOverviewFigureRows,
  homeRetireOverviewCard,
} from "../src/lib/journey/home-overview-cards.ts";
import { investHubTiles } from "../src/lib/invest/hub.ts";
import { INVEST_PATH, investPortfolioPath } from "../src/lib/chrome/nav.ts";
import { formatBudgetMoney } from "../src/lib/budget/format.ts";
import type { HomeInvestFigures } from "../src/lib/journey/signed-in-home.ts";
import type { HomeOverviewCardModel } from "../src/lib/journey/home-overview-cards.ts";
import {
  belowHighColumnLabel,
  belowHighPercent,
  highestCloseFromBars,
  historyCoversFullLife,
} from "../src/lib/portfolio/below-high.ts";
import {
  formatGapPoints,
  gapToTarget,
  normalizeTargetPercent,
  sumHoldingTargets,
  withHoldingTarget,
} from "../src/lib/portfolio/holding-targets.ts";
import { createEmptyPlan } from "../src/types/retirement.ts";
import type { BudgetPlan, BudgetTransaction } from "../src/types/budget.ts";

function assert(condition: unknown, message: string) {
  if (!condition) throw new Error(message);
}

function tx(
  partial: Pick<BudgetTransaction, "id" | "date" | "amount" | "type"> &
    Partial<BudgetTransaction>,
): BudgetTransaction {
  return {
    payee: "Payee",
    accountId: "acct-1",
    categoryId: null,
    cleared: "cleared",
    ...partial,
  };
}

function plan(overrides: Partial<BudgetPlan>): BudgetPlan {
  return normalizeBudgetPlan({
    id: "plan-1",
    name: "Home",
    accounts: [
      {
        id: "acct-1",
        name: "Checking",
        type: "chequing",
        sortOrder: 0,
        onBudget: true,
      },
      {
        id: "card-1",
        name: "Card",
        type: "credit-card",
        sortOrder: 1,
        onBudget: true,
      },
    ],
    categoryGroups: [],
    categories: [],
    transactions: [],
    scheduledTransactions: [],
    monthBudgets: {},
    goals: [],
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-02T00:00:00.000Z",
    ...overrides,
  });
}

const tagged = plan({
  categoryGroups: [
    { id: "bills", name: "Bills", sortOrder: 0, purpose: "bills" },
    { id: "save", name: "Savings", sortOrder: 1, purpose: "savings" },
    { id: "invest", name: "Invest", sortOrder: 2, purpose: "invest" },
    { id: "fun", name: "Fun", sortOrder: 3 },
    {
      id: "cards",
      name: "Credit Card Payments",
      sortOrder: 4,
      kind: "credit-card-payments",
    },
  ],
  categories: [
    { id: "rent", groupId: "bills", name: "Rent", sortOrder: 0 },
    { id: "emergency", groupId: "save", name: "Emergency", sortOrder: 0 },
    { id: "broker", groupId: "invest", name: "Broker", sortOrder: 0 },
    { id: "dining", groupId: "fun", name: "Dining", sortOrder: 0 },
  ],
  transactions: [
    tx({ id: "in", date: "2026-01-02", amount: 2000, type: "inflow" }),
  ],
  monthBudgets: {
    "2026-01": {
      assignments: { rent: 500, emergency: 200, broker: 100, dining: 50 },
    },
  },
});

const taggedTotals = budgetPurposeTotals(tagged, "2026-01");
assert(taggedTotals.status === "ready", "tagged groups produce the three totals");
assert(taggedTotals.bills === 500, "bills total is available in the bills group");
assert(taggedTotals.savings === 200, "savings total is available in the savings group");
assert(taggedTotals.invest === 100, "invest total is available in the invest group");
assert(
  taggedTotals.bills! + taggedTotals.savings! + taggedTotals.invest! === 800,
  "untagged group money is not added to a bucket",
);
assert(taggedTotals.readyToAssign === 1150, "Ready to Assign is income minus assignments");
assert(
  taggedTotals.untaggedGroupCount === 1,
  "the untagged user group is counted and the payment group is not",
);

const untagged = plan({
  categoryGroups: [{ id: "living", name: "Living", sortOrder: 0 }],
  categories: [{ id: "rent", groupId: "living", name: "Rent", sortOrder: 0 }],
  transactions: [tx({ id: "in", date: "2026-01-02", amount: 400, type: "inflow" })],
  monthBudgets: { "2026-01": { assignments: { rent: 100 } } },
});
const untaggedTotals = budgetPurposeTotals(untagged, "2026-01");
assert(untaggedTotals.status === "untagged", "no purpose tags means the totals stay hidden");
assert(untaggedTotals.bills === null, "untagged bills are not invented as zero");
assert(untaggedTotals.savings === null, "untagged savings are not invented as zero");
assert(untaggedTotals.invest === null, "untagged invest is not invented as zero");
assert(untaggedTotals.readyToAssign === 300, "Ready to Assign still comes from the plan");

const legacy = plan({
  categoryGroups: [{ id: "g1", name: "Living", sortOrder: 0 }],
  categories: [{ id: "rent", groupId: "g1", name: "Rent", sortOrder: 0 }],
});
assert(
  legacy.categoryGroups.find((group) => group.id === "g1")?.purpose === undefined,
  "an old plan loads with the purpose tag missing",
);
assert(
  budgetPurposeTotals(legacy, "2026-01").status === "untagged",
  "an old plan without tags does not invent bucket totals",
);

const junk = plan({
  categoryGroups: [
    {
      id: "g1",
      name: "Living",
      sortOrder: 0,
      purpose: "nope" as unknown as "bills",
    },
  ],
});
assert(
  junk.categoryGroups.find((group) => group.id === "g1")?.purpose === undefined,
  "an unknown purpose tag is dropped on load",
);

assert(
  budgetPurposeTotals(null, "2026-01").status === "missing",
  "no budget plan is a missing overview",
);

const windowStart = "2020-12-01";
const bars = [
  { time: Date.parse("2024-06-01T00:00:00.000Z"), close: 80 },
  { time: Date.parse("2024-06-02T00:00:00.000Z"), close: 100 },
  { time: Date.parse("2024-06-03T00:00:00.000Z"), close: 90 },
];
const high = highestCloseFromBars(bars);
assert(high?.highestClose === 100, "below high uses the highest close, not the high of the day");
assert(
  historyCoversFullLife(high!.earliestTime, windowStart),
  "a series that starts years after the window is the name's whole history",
);
assert(
  !historyCoversFullLife(Date.parse("2020-12-02T00:00:00.000Z"), windowStart),
  "a series that starts on the window edge is only about six years",
);
function near(actual: number | null, expected: number): boolean {
  return actual != null && Math.abs(actual - expected) < 1e-9;
}

assert(
  near(belowHighPercent({ assetType: "stock", price: 80, highestClose: 100 }), -20),
  "below high is price / highest close - 1, as a percent",
);
assert(
  belowHighPercent({ assetType: "stock", price: 100, highestClose: 100 }) === 0,
  "a price at the highest close is zero, which is a real result",
);
assert(
  belowHighPercent({ assetType: "crypto", price: 80, highestClose: 100 }) === null,
  "crypto below high is missing, not zero",
);
assert(
  belowHighPercent({ assetType: "cash", price: 1, highestClose: 1 }) === null,
  "cash below high is missing, not zero",
);
assert(
  belowHighPercent({ assetType: "stock", price: null, highestClose: 100 }) === null,
  "a missing price is a dash, not zero",
);
assert(
  belowHighPercent({ assetType: "stock", price: 80, highestClose: null }) === null,
  "missing history is a dash, not zero",
);
assert(
  belowHighPercent({ assetType: "custom", price: 80, highestClose: 100 }) === null,
  "a custom holding without exchange history is a dash",
);
assert(highestCloseFromBars([]) === null, "no bars means no high");

assert(
  belowHighColumnLabel([
    { percent: -20, fullHistory: false },
    { percent: -5, fullHistory: true },
  ]) === "Below 6-year high",
  "a mixed history window stays labelled as six years",
);
assert(
  belowHighColumnLabel([
    { percent: -20, fullHistory: true },
    { percent: null, fullHistory: false },
  ]) === "Below all-time high",
  "when every priced name has its whole history, the column says all-time",
);
assert(
  belowHighColumnLabel([{ percent: null, fullHistory: false }]) === "Below 6-year high",
  "with no usable history the column stays the six-year label",
);

assert(gapToTarget(20, 15) === 5, "gap is share minus target, in percentage points");
assert(gapToTarget(8, 15) === -7, "a share under target is a negative gap");
assert(gapToTarget(20, null) === null, "no target means no gap");
assert(gapToTarget(20, undefined) === null, "an old holding without a target has no gap");
assert(gapToTarget(null, 15) === null, "a missing share means no gap");
assert(formatGapPoints(5) === "+5.00 pp", "a positive gap shows percentage points");
assert(formatGapPoints(-2.5) === "-2.50 pp", "a negative gap keeps its sign");

const short = sumHoldingTargets([60, 32, undefined]);
assert(short.sum === 92, "target sum adds only entered targets");
assert(
  short.warning === "Targets add up to 92%, not 100%",
  "a sum that is not 100% gets a plain warning",
);
const whole = sumHoldingTargets([60, 40]);
assert(whole.sum === 100 && whole.warning === null, "a 100% sum has no warning");
const none = sumHoldingTargets([undefined, null]);
assert(none.sum === null && none.warning === null, "no targets means no sum and no warning");
assert(
  sumHoldingTargets([100.02]).warning === null,
  "a sum within a rounding hair of 100% is not a warning",
);

assert(normalizeTargetPercent(undefined) === undefined, "a missing target stays missing");
assert(normalizeTargetPercent(-1) === undefined, "a negative target is dropped");
assert(normalizeTargetPercent(25) === 25, "a saved target is kept");
const oldHolding = withHoldingTarget({ id: "h1", symbol: "AAA" });
assert(
  !("targetPercent" in oldHolding),
  "an older holding without a target still loads",
);
const kept = withHoldingTarget({ id: "h2", symbol: "BBB", targetPercent: 12 });
assert(kept.targetPercent === 12, "a stored target survives normalize");

const emptyRetire = homeRetireOverview(createEmptyPlan("Retire"), 2026);
assert(
  emptyRetire.prompt === "Add your age and yearly spending to see this",
  "a Retire plan with missing inputs names what to add",
);
assert(emptyRetire.percent === null && emptyRetire.date === null, "missing inputs do not invent a percent");
assert(
  !JSON.stringify(emptyRetire).includes("Unknown"),
  "missing Retire inputs are not labelled Unknown",
);
assert(
  homeRetireOverview(null, 2026).prompt === "Add a Retire plan to see this",
  "no Retire plan asks for a plan",
);

function cardText(card: HomeOverviewCardModel): string {
  return JSON.stringify(card);
}

function assertOverviewCopy(card: HomeOverviewCardModel) {
  const text = cardText(card);
  assert(!/freedom/i.test(text), `${card.id} copy says Retire`);
  assert(!/leftover/i.test(text), `${card.id} copy says Ready to Assign`);
  assert(!/ynab/i.test(text), `${card.id} does not name a budget app`);
  assert(!/simply wall/i.test(text), `${card.id} does not name a data vendor`);
  assert(card.secondary.length <= 2, `${card.id} has at most two secondary figures`);
  assert(card.button.label.startsWith("Open "), `${card.id} has an Open button`);
  if (card.empty) {
    assert(card.primary === null, `${card.id} empty state has no primary figure`);
    assert(card.secondary.length === 0, `${card.id} empty state has no secondary figures`);
    assert(!/\d/.test(card.empty.message), `${card.id} empty copy has no number`);
    assert(
      card.empty.action.label !== card.button.label,
      `${card.id} next step is separate from the Open button`,
    );
  }
  if (card.pending) {
    assert(card.primary === null && card.empty === null, `${card.id} pending has no figures`);
  }
}

const cardKeys = (card: HomeOverviewCardModel) => Object.keys(card).sort().join(",");

const untaggedCard = homeBudgetOverviewCard(untaggedTotals);
assertOverviewCopy(untaggedCard);
assert(untaggedCard.empty != null, "untagged budget is an empty state");
assert(
  untaggedCard.empty!.message.includes("Bills") &&
    untaggedCard.empty!.message.includes("Savings") &&
    untaggedCard.empty!.message.includes("Ready to Assign"),
  "untagged budget says what the card will show",
);
assert(untaggedCard.empty!.action.label === "Tag budget groups", "untagged budget asks to tag groups");
assert(
  untaggedCard.empty!.action.href.includes("#budget-groups"),
  "tag groups lands on the envelope list",
);
assert(untaggedCard.button.label === HOME_OVERVIEW_BUTTON.budget, "budget button says Open Budget");
assert(
  !cardText(untaggedCard).includes(
    formatBudgetMoney(untaggedTotals.readyToAssign ?? 0, untaggedTotals.currency),
  ) && !cardText(untaggedCard).includes("0.00"),
  "untagged budget does not show Ready to Assign as money",
);

const missingCard = homeBudgetOverviewCard(budgetPurposeTotals(null, "2026-01"));
assertOverviewCopy(missingCard);
assert(missingCard.empty?.action.label === "Create a budget", "a missing budget asks to create one");
assert(!cardText(missingCard).includes("0.00"), "a missing budget does not show zero");

const readyCard = homeBudgetOverviewCard(taggedTotals);
assertOverviewCopy(readyCard);
assert(readyCard.primary?.label === "Ready to Assign", "Ready to Assign is the primary figure");
assert(
  readyCard.primary?.value === formatBudgetMoney(taggedTotals.readyToAssign ?? 0, taggedTotals.currency),
  "Ready to Assign uses the plan total",
);
assert(
  readyCard.secondary.map((item) => item.label).join(",") === "Bills,Savings",
  "Bills and Savings are the two secondary figures",
);
assert(readyCard.note != null, "a plan with an untagged group keeps a tag note");
assert(readyCard.button.href === taggedTotals.href, "Open Budget opens the budget plan");
const readyRows = homeOverviewFigureRows(readyCard);
assert(readyRows[0]?.role === "primary", "figure rows start with the primary");
assert(
  readyRows.slice(1).every((row) => row.role === "secondary"),
  "later figure rows are secondary, in one list",
);

const zeroReady = homeBudgetOverviewCard({
  ...taggedTotals,
  readyToAssign: 0,
  bills: 0,
  savings: 0,
  untaggedGroupCount: 0,
});
assert(
  zeroReady.primary?.value === formatBudgetMoney(0, taggedTotals.currency),
  "a real zero after tagging is shown",
);

const investEmptyFigures: HomeInvestFigures = {
  status: "empty",
  worth: null,
  worthCaption: "Worth today",
  change: null,
  biggest: null,
  biggestCaption: "Biggest holding",
};
const investEmpty = homeInvestOverviewCard(
  investEmptyFigures,
  () => {
    throw new Error("empty invest must not format a number");
  },
  "/invest/portfolio/example",
);
assertOverviewCopy(investEmpty);
assert(investEmpty.button.label === HOME_OVERVIEW_BUTTON.invest, "invest button says Open Invest");
assert(investEmpty.button.href === INVEST_PATH, "Open Invest goes to the Invest hub");
assert(investEmpty.empty?.action.label === "Add a holding", "empty invest asks for a holding");
assert(!cardText(investEmpty).includes("0.00"), "empty invest does not show zero");

const investLoading = homeInvestOverviewCard(
  { ...investEmptyFigures, status: "loading" },
  () => {
    throw new Error("loading invest must not format a number");
  },
  "/invest/portfolio/example",
);
assertOverviewCopy(investLoading);
assert(investLoading.pending === "Updating prices…", "prices still loading stay unlabeled");

const investReady = homeInvestOverviewCard(
  {
    status: "market",
    worth: 8000,
    worthCaption: "Worth today",
    change: { change: 40, changePercent: 0.5 },
    biggest: "EXAMPLE",
    biggestCaption: "Biggest holding",
  },
  (value) => `$${value.toFixed(2)}`,
  "/invest/portfolio/example",
);
assertOverviewCopy(investReady);
assert(investReady.primary?.label === "Worth today", "worth today is the primary figure");
assert(investReady.primary?.value === "$8000.00", "worth uses the cached total");
assert(investReady.secondary[0]?.label === "Today's change", "today's change is the first secondary");
assert(investReady.secondary[0]?.value === "+$40.00 (+0.50%)", "today's change uses the cached move");
assert(investReady.secondary[1]?.value === "EXAMPLE", "biggest holding is the second secondary");
assert(homeOverviewFigureRows(investReady).length === 3, "invest figures are one stack of three");

const retireEmpty = homeRetireOverviewCard(emptyRetire);
assertOverviewCopy(retireEmpty);
assert(retireEmpty.button.label === HOME_OVERVIEW_BUTTON.retire, "retire button says Open Retire");
assert(retireEmpty.disclaimer === HOME_OVERVIEW_DISCLAIMER, "retire keeps the educational line");
assert(retireEmpty.empty?.action.label === "Add age and spending", "retire names the missing inputs");
assert(retireEmpty.primary === null && retireEmpty.secondary.length === 0, "missing retire inputs stay blank");

const retireReady = homeRetireOverviewCard({
  percent: "40%",
  date: "2050",
  prompt: null,
});
assertOverviewCopy(retireReady);
assert(retireReady.primary?.label === "Of your target", "target share is the primary figure");
assert(retireReady.secondary.length === 1, "projected date is the only secondary");
assert(retireReady.secondary[0]?.label === "Projected date", "projected date stays a secondary figure");
assert(retireReady.disclaimer === HOME_OVERVIEW_DISCLAIMER, "a filled retire card stays educational");
assert(
  homeOverviewFigureRows(retireReady).map((row) => row.role).join(",") === "primary,secondary",
  "retire uses the same stacked figure order",
);

assert(
  cardKeys(untaggedCard) === cardKeys(investEmpty) &&
    cardKeys(investEmpty) === cardKeys(retireEmpty) &&
    cardKeys(readyCard) === cardKeys(investReady) &&
    cardKeys(investReady) === cardKeys(retireReady),
  "every card has the same fields",
);

const tiles = investHubTiles();
assert(
  tiles.map((tile) => tile.title).join(",") === "Portfolio,Watchlist,Options,Discover",
  "the hub keeps Portfolio, Watchlist, Options, and Discover",
);
assert(tiles.some((tile) => tile.title === "Portfolio"), "the hub links to Portfolio");
assert(tiles.some((tile) => tile.title === "Watchlist"), "the hub links to Watchlist");
for (const tile of tiles) {
  assert(!tile.description.includes("\n"), `${tile.title} description is one line`);
  assert(tile.description.length > 0 && tile.description.length < 90, `${tile.title} description stays short`);
  const text = `${tile.title} ${tile.description}`;
  assert(!/freedom|leftover|ynab|simply wall/i.test(text), `${tile.title} copy stays plain`);
}
assert(
  investHubTiles("example-book").find((tile) => tile.title === "Portfolio")?.href ===
    investPortfolioPath("example-book"),
  "a portfolio tile opens that book",
);
assert(!/\d/.test(INVEST_EMPTY_HUB), "the hub empty line has no number");

console.log("home overview unit tests passed");
