/**
 * Journey rails: Money Profile, Learn/Do tabs, derived working flags, soft locks.
 *   npx tsx --tsconfig tsconfig.json scripts/test-journey-unit.mts
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  EXAMPLE_COUPLE,
  EXAMPLE_COUPLE_COMPARISON,
} from "../src/lib/retirement/example-couple.ts";
import { leftoverPresenceFromBudgetPlan } from "../src/lib/invest/leftover.ts";
import {
  budgetPlanSwitchPath,
  lastOpenedBudgetPlanStorageKey,
  readLastOpenedBudgetPlanId,
  selectHomeBudgetPlan,
  writeLastOpenedBudgetPlanId,
} from "../src/lib/budget/plan-navigation.ts";
import { destinationForLegacyInvestPath } from "../src/lib/invest/legacy-redirects.ts";
import { PRIMARY_NAV_TITLES } from "../src/lib/chrome/nav.ts";
import { emptyArtText } from "../src/lib/journey/empty-art.ts";
import {
  BUDGET_EMPTY,
  FREEDOM_EMPTY,
  INVEST_EMPTY_BOOK,
  INVEST_EMPTY_NO_BOOK,
  JOURNEY_EDUCATIONAL_FOOTER,
  JOURNEY_HOME_EMPTY,
  emptyStateCopyText,
} from "../src/lib/journey/empty-states.ts";
import {
  HOME_CHECKLIST_NOTE,
  HOME_CHECKLIST_TITLE,
  buildHomeChecklist,
} from "../src/lib/journey/home-checklist.ts";
import {
  MIDDLEWARE_HARD_BLOCKS_INVEST_DO,
  isBypassedJourneyPath,
  isMissingMoneyProfileTable,
  middlewareShouldHardBlockInvestDo,
  moneyProfilePresenceFromQuery,
  shouldRedirectSignedInFromMarketing,
  shouldRedirectToMoneyProfile,
  signedInAuthRedirectPath,
  signedInLandingPath,
} from "../src/lib/journey/landing.ts";
import {
  allChecksAnswered,
  knowledgeFromChecks,
} from "../src/lib/journey/checks.ts";
import {
  FREEDOM_DATE_NEEDS_INPUTS,
  journeyFreedomDate,
} from "../src/lib/journey/freedom-date.ts";
import {
  GOAL_LABELS,
  JOURNEY_HOME_STATUS_LABELS,
  profileSummaryLine,
} from "../src/lib/journey/labels.ts";
import {
  LEARN_CATALOG,
  LEARN_DISCLAIMER,
  LESSON_IDS,
  isLessonId,
  lessonsForPillar,
} from "../src/lib/journey/lessons.ts";
import {
  INVEST_DO_SKIP_WARNING,
  confirmBudgetElsewhere,
  confirmOptionsUse,
  investDoIsLocked,
  optionsIsGated,
} from "../src/lib/journey/locks.ts";
import {
  computeTrack,
  defaultMoneyProfileDraft,
  effectiveKnowledge,
  finalizeMoneyProfile,
  isLessonComplete,
  markLessonComplete,
  normalizeMoneyProfile,
} from "../src/lib/journey/profile.ts";
import { tickerStartsCollapsed } from "../src/lib/journey/density.ts";
import {
  ADD_HOLDING_FIELD_HELP,
  applyBudgetFirstRunKit,
  applyFirstBookIfMissing,
  FIRST_BOOK_FREEDOM_LINE,
  firstBookWizardCopy,
  firstRunKitEnvelopeNames,
  shouldOfferBudgetFirstRunKit,
  shouldOfferFirstBookWizard,
  SHOW_THE_DETAILS_LABEL,
  STARTER_ENVELOPE_NAMES,
  STARTER_SPENDING_ACCOUNT_NAME,
} from "../src/lib/journey/first-run.ts";
import {
  type CommandCenterLive,
  bookMetricLabel,
  commandCenterNextAction,
  leftoverMetricLabel,
  monthCloseIsReadyNextStep,
  nextLessonFromProgress,
  stationCardHref,
  JOURNEY_HOME_METRIC_EMPTY,
} from "../src/lib/journey/command-center.ts";
import {
  HOME_EMPTY,
  bookTopWeight,
  buildSignedInHomeCards,
  formatHomeShare,
} from "../src/lib/journey/signed-in-home.ts";
import { APP_HOME_PATH } from "../src/lib/routes.ts";
import { journeyStations, primaryNextAction } from "../src/lib/journey/stations.ts";
import {
  defaultPillarTab,
  learnIsCollapsed,
  pillarTabHref,
  resolvePillarTab,
} from "../src/lib/journey/tabs.ts";
import {
  deriveWorkingFlags,
  leftoverAssignedFromBudgetPlans,
  monthClosedFromBudgetPlans,
} from "../src/lib/journey/working.ts";
import { bookPresenceFromPortfolio } from "../src/lib/retirement/freedom-path.ts";
import { createEmptyBudgetPlan } from "../src/types/budget.ts";
import type { BudgetPlan, BudgetTransaction } from "../src/types/budget.ts";
import type { MoneyProfile } from "../src/types/money-profile.ts";
import type { PortfolioHolding } from "../src/types/portfolio.ts";
import { createEmptyPortfolio } from "../src/types/portfolio.ts";
import { createEmptyPlan } from "../src/types/retirement.ts";

let failed = 0;
function assert(cond: boolean, msg: string) {
  if (!cond) {
    failed += 1;
    console.error(`FAIL ${msg}`);
  } else {
    console.log(`ok ${msg}`);
  }
}

const draft = defaultMoneyProfileDraft();
assert(draft.country === "CA", "default country is CA");
assert(draft.currency === "CAD", "default currency is CAD");
assert(draft.incomeAmount === null, "income is not invented");
assert(draft.working.budget === false, "working budget starts false");
assert(draft.track === "beginner", "default track is beginner");
assert(
  Object.keys(draft.completedLessons).length === 0,
  "completed lessons start empty",
);

assert(
  knowledgeFromChecks("budget", {}) === "beginner",
  "unanswered checks are beginner",
);
assert(
  knowledgeFromChecks("budget", {
    budget_leftover: "unassigned",
  }) === "intermediate",
  "one correct budget check is intermediate",
);
assert(
  knowledgeFromChecks("budget", {
    budget_leftover: "unassigned",
    budget_month_close: "carry",
  }) === "confident",
  "two correct budget checks are confident",
);

const conservative = effectiveKnowledge(
  { budget: "confident", invest: "confident", freedom: "confident" },
  {
    budget_leftover: "spend",
    budget_month_close: "zero",
    invest_avg_cost: "today",
    invest_book: "rating",
    freedom_date_source: "guess",
    freedom_missing: "invent",
  },
);
assert(conservative.budget === "beginner", "self-confident loses to failed checks");
assert(conservative.invest === "beginner", "invest effective is conservative");
assert(conservative.freedom === "beginner", "freedom effective is conservative");

const confidentChecks = {
  budget_leftover: "unassigned",
  budget_month_close: "carry",
  invest_avg_cost: "paid",
  invest_book: "qty",
  freedom_date_source: "leftover_book",
  freedom_missing: "unknown",
};
assert(allChecksAnswered(confidentChecks), "six answers complete the checks");

const fast = normalizeMoneyProfile({
  country: "CA",
  currency: "CAD",
  knowledge: { budget: "confident", invest: "comfortable", freedom: "confident" },
  knowledgeChecks: confidentChecks,
  riskBand: "growth",
  primaryGoal: "start_investing",
});
assert(fast.knowledge.invest === "confident", "comfortable aliases confident");
assert(fast.track === "fast", "all-confident effective knowledge is Fast Track");

const tools = normalizeMoneyProfile({
  ...fast,
  flags: {
    toolsOnly: true,
    budgetElsewhere: false,
    investNoHoldingsYet: false,
    optionsConfirmed: false,
  },
});
assert(tools.track === "tools", "toolsOnly wins the track");

const beginner = normalizeMoneyProfile({
  knowledge: { budget: "intermediate", invest: "beginner", freedom: "confident" },
  knowledgeChecks: confidentChecks,
});
assert(
  beginner.track === "beginner",
  "Beginner Track when any effective pillar is not confident",
);

assert(
  computeTrack(
    { budget: "confident", invest: "confident", freedom: "confident" },
    {
      budgetElsewhere: false,
      investNoHoldingsYet: false,
      toolsOnly: false,
      optionsConfirmed: false,
    },
  ) === "fast",
  "computeTrack fast",
);

const finalized = finalizeMoneyProfile({
  ...draft,
  knowledge: { budget: "confident", invest: "confident", freedom: "confident" },
  knowledgeChecks: confidentChecks,
  primaryGoal: "cushion",
  riskBand: "preserve",
});
assert(finalized.track === "fast", "finalize recomputes Fast Track");
assert(finalized.working.invest === false, "working is not inferred from leftover");

const stations = journeyStations(finalized);
assert(stations.length === 3, "three stations");
assert(stations[0].learnHref === "/budget", "Budget Learn deep-links");
assert(stations[0].doHref === "/budget", "Budget Do deep-links");
assert(stations[1].learnHref === "/invest", "Invest Learn deep-links");
assert(stations[1].doHref === "/invest", "Invest Do deep-links");
assert(stations[2].learnHref === "/retire", "Freedom Learn deep-links");
assert(stations[2].doHref === "/retire", "Freedom Do deep-links");
assert(stations[0].href === "/budget", "Budget station hub is /budget");
assert(stations[1].href === "/invest", "Invest station hub is /invest");
assert(stations[2].href === "/retire", "Retire station hub is /retire");
assert(stations[0].status === "in_progress", "Fast Track Budget is in progress");
assert(stations[1].status === "in_progress", "Fast Track Invest is in progress");
assert(
  stations.every((station) => station.status !== "locked"),
  "Fast Track does not soft-lock stations",
);

const beginnerStations = journeyStations(draft);
assert(beginnerStations[0].status === "learn", "Beginner Budget starts as Learn");
assert(
  beginnerStations[1].status === "learn",
  "Beginner Invest is not locked",
);
assert(
  beginnerStations[2].status === "learn",
  "Freedom Learn stays available on Beginner Track",
);

const nextBeginner = primaryNextAction(draft);
assert(nextBeginner.href === "/budget", "Beginner next action is Budget Learn");
assert(nextBeginner.label === "Open Budget", "Beginner next label is Learn Budget");

const workingBudget: MoneyProfile = {
  ...finalized,
  working: { budget: true, invest: false, freedom: false },
};
assert(
  primaryNextAction(workingBudget).href === "/invest",
  "after Budget working, next is Invest Do",
);

assert(defaultPillarTab(draft, "budget") === "do", "beginner Budget opens the tool");
assert(defaultPillarTab(finalized, "budget") === "do", "Fast Track defaults to Do");
assert(defaultPillarTab(tools, "invest") === "do", "toolsOnly defaults to Do");
assert(learnIsCollapsed(finalized) === true, "Fast Track collapses Learn");
assert(learnIsCollapsed(tools) === true, "toolsOnly collapses Learn");
assert(learnIsCollapsed(draft) === false, "Beginner Track shows full Learn");
assert(
  defaultPillarTab(beginner, "invest") === "do",
  "Beginner Track + beginner Invest knowledge opens the tool",
);
assert(
  defaultPillarTab(beginner, "freedom") === "do",
  "Beginner Track + confident Freedom knowledge defaults to Do",
);
assert(resolvePillarTab("learn", finalized, "budget") === "learn", "explicit Learn wins");
assert(resolvePillarTab("do", draft, "budget") === "do", "explicit Do wins on beginner");
assert(pillarTabHref("invest", "learn", "invest-the-book") === "/invest", "lesson query is unused");

const marked = markLessonComplete(draft, "budget-envelopes-leftover");
assert(isLessonComplete(marked, "budget-envelopes-leftover"), "complete flag persists");
assert(
  !isLessonComplete(marked, "budget-close-month"),
  "other lessons stay incomplete",
);
const normalizedFlags = normalizeMoneyProfile({
  ...marked,
  completedLessons: {
    "budget-envelopes-leftover": true,
    "not-a-lesson": true,
    "budget-close-month": false,
  },
});
assert(
  normalizedFlags.completedLessons["budget-envelopes-leftover"] === true,
  "known complete flag is kept",
);
assert(
  normalizedFlags.completedLessons["not-a-lesson"] === undefined,
  "unknown lesson ids are dropped",
);
assert(
  normalizedFlags.completedLessons["budget-close-month"] === undefined,
  "false complete flags are dropped",
);
assert(
  markLessonComplete(draft, "not-a-lesson").completedLessons["not-a-lesson"] ===
    undefined,
  "marking an unknown id is a no-op",
);

assert(lessonsForPillar("budget").length === 5, "Budget has five lessons");
assert(lessonsForPillar("invest").length === 6, "Invest has six lessons");
assert(lessonsForPillar("freedom").length === 4, "Freedom has four lessons");
assert(LESSON_IDS.length === 15, "fifteen V1 lessons");
assert(isLessonId("invest-company-page"), "company page lesson exists");
assert(
  LEARN_DISCLAIMER ===
    "Educational. Not financial advice. You can lose money.",
  "learn footer is the required disclaimer",
);

const forbidden = [
  "YNAB",
  "Simply Wall St",
  "Snowflake",
  "Apple",
  "iOS",
];
const catalogText = JSON.stringify(LEARN_CATALOG);
for (const word of forbidden) {
  assert(!catalogText.includes(word), `lesson copy does not name ${word}`);
}

const requiredCtaPrefix = ["/budget", "/invest", "/freedom", "/retire"];
for (const pillar of ["budget", "invest", "freedom"] as const) {
  for (const lesson of lessonsForPillar(pillar)) {
    assert(lesson.paragraphs.length === 3, `${lesson.id} has three paragraphs`);
    assert(lesson.cta.href.length > 0, `${lesson.id} has a CTA route`);
    assert(
      requiredCtaPrefix.some((prefix) => lesson.cta.href.startsWith(prefix.split("?")[0])),
      `${lesson.id} CTA stays on a real pillar route`,
    );
    assert(!lesson.cta.href.includes("/analysis/"), `${lesson.id} does not fake a ticker`);
    assert((lesson.checks?.length ?? 0) <= 2, `${lesson.id} has at most two checks`);
  }
}

assert(
  profileSummaryLine(finalized) === "Build a cushion · Fast Track · Preserve",
  "one-line profile uses goal, track, and risk",
);
assert(
  profileSummaryLine({
    primaryGoal: "retire_year",
    track: "fast",
    riskBand: "growth",
  }) === "Retire · Fast Track · Growth",
  "retire goal label says Retire",
);
assert(
  !Object.values(GOAL_LABELS).some((label) =>
    label.toLowerCase().includes("freedom"),
  ),
  "goal labels do not say freedom",
);

const emptyBudget = leftoverPresenceFromBudgetPlan(null);
const emptyBook = bookPresenceFromPortfolio(null);
assert(
  journeyFreedomDate({ leftover: emptyBudget, book: emptyBook }).label ===
    FREEDOM_DATE_NEEDS_INPUTS,
  "missing leftover and book is labeled, not dated",
);

const plan = createEmptyBudgetPlan("Budget");
const noneLeftover = leftoverPresenceFromBudgetPlan(plan);
assert(noneLeftover.status === "none" || noneLeftover.status === "missing-budget", "empty budget has no leftover");
const bookOnly = bookPresenceFromPortfolio({
  id: "p1",
  name: "Book",
  holdings: [
    {
      id: "h1",
      symbol: "VOO",
      name: "Vanguard S&P 500",
      type: "stock",
      sector: "Index",
      category: "Index",
      subCategory: "US",
      costPrice: 400,
      quantity: 10,
      addedAt: "2026-01-01T00:00:00.000Z",
      transactions: [],
    } satisfies PortfolioHolding,
  ],
});
assert(bookOnly.status === "present", "holdings count as a book");
assert(
  journeyFreedomDate({ leftover: noneLeftover, book: bookOnly }).label ===
    FREEDOM_DATE_NEEDS_INPUTS,
  "book without leftover is not a date",
);

const leftoverPresent = {
  status: "present" as const,
  amount: 2_000,
  currency: "CAD" as const,
  budgetPlanId: plan.id,
};
assert(
  journeyFreedomDate({ leftover: leftoverPresent, book: emptyBook }).label ===
    FREEDOM_DATE_NEEDS_INPUTS,
  "leftover without a book is not a date",
);

const assumptions = createEmptyPlan("Retire");
assumptions.currentAge = 42;
assumptions.retirementAge = 65;
assumptions.retirementYear = 2026 + (65 - 42);
assumptions.annualLifestyleSpending = 40_000;
assumptions.annualContribution = 99_999;
const dated = journeyFreedomDate({
  leftover: leftoverPresent,
  book: bookOnly,
  assumptions,
  currentYear: 2026,
});
assert(dated.status === "ready", "leftover + book may show a date");
assert(
  assumptions.annualContribution === 99_999,
  "widget does not mutate the stored plan contribution",
);

const inventedIncome = normalizeMoneyProfile({
  incomeAmount: "skip",
  age: "unknown",
});
assert(inventedIncome.incomeAmount === null, "junk income stays unknown");
assert(inventedIncome.age === null, "junk age stays unknown");

function inflowOn(plan: BudgetPlan, amount: number): BudgetTransaction {
  return {
    id: "in-1",
    date: "2026-08-02",
    payee: "Pay",
    accountId: plan.accounts[0]!.id,
    categoryId: null,
    amount,
    type: "inflow",
    cleared: "cleared",
  };
}

const emptyDerived = deriveWorkingFlags({
  flags: draft.flags,
  completedLessons: {},
  budgetPlans: [],
  primaryBook: null,
  freedomPlans: [],
});
assert(emptyDerived.budget === false, "no leftover is not budget.working");
assert(emptyDerived.invest === false, "no book is not invest.working");
assert(emptyDerived.freedom === false, "no saved plan is not freedom.working");

const leftoverPlan = createEmptyBudgetPlan("Leftover");
leftoverPlan.transactions = [inflowOn(leftoverPlan, 750)];
assert(
  leftoverAssignedFromBudgetPlans([leftoverPlan]),
  "present leftover counts as leftover assigned",
);
assert(
  deriveWorkingFlags({
    flags: draft.flags,
    completedLessons: {},
    budgetPlans: [leftoverPlan],
    primaryBook: null,
    freedomPlans: [],
  }).budget,
  "real leftover sets budget.working",
);

const assignedPlan = createEmptyBudgetPlan("Assigned");
assignedPlan.monthBudgets = {
  "2026-08": { assignments: { [assignedPlan.categories[0]!.id]: 120 } },
};
assert(
  leftoverAssignedFromBudgetPlans([assignedPlan]),
  "envelope assignment counts as leftover assigned",
);
assert(
  leftoverPresenceFromBudgetPlan(assignedPlan).status !== "present",
  "assignment-only plan does not invent leftover",
);

const closedPlan = createEmptyBudgetPlan("Closed");
closedPlan.closedThrough = "2026-07";
assert(monthClosedFromBudgetPlans([closedPlan]), "closedThrough is a closed month");
assert(
  deriveWorkingFlags({
    flags: draft.flags,
    completedLessons: {},
    budgetPlans: [closedPlan],
    primaryBook: null,
    freedomPlans: [],
  }).budget,
  "month close sets budget.working",
);

const closedAtPlan = createEmptyBudgetPlan("Closed at");
closedAtPlan.monthBudgets = {
  "2026-07": { assignments: {}, closedAt: "2026-08-01T00:00:00.000Z" },
};
assert(
  monthClosedFromBudgetPlans([closedAtPlan]),
  "closedAt marks a month closed",
);

assert(
  deriveWorkingFlags({
    flags: { ...draft.flags, budgetElsewhere: true },
    completedLessons: {},
    budgetPlans: [],
    primaryBook: null,
    freedomPlans: [],
  }).budget,
  "budgetElsewhere sets budget.working",
);

assert(
  deriveWorkingFlags({
    flags: draft.flags,
    completedLessons: {},
    budgetPlans: [],
    primaryBook: { id: "p1", name: "Book", holdings: bookOnly.holdings },
    freedomPlans: [],
  }).invest,
  "a holding on the primary book sets invest.working",
);

const emptyQtyHolding: PortfolioHolding = {
  ...bookOnly.holdings[0]!,
  quantity: 0,
};
assert(
  deriveWorkingFlags({
    flags: draft.flags,
    completedLessons: {},
    budgetPlans: [],
    primaryBook: { id: "p1", name: "Book", holdings: [emptyQtyHolding] },
    freedomPlans: [],
  }).invest === false,
  "zero-quantity holding is not a book",
);

assert(
  deriveWorkingFlags({
    flags: { ...draft.flags, investNoHoldingsYet: true },
    completedLessons: {},
    budgetPlans: [],
    primaryBook: null,
    freedomPlans: [],
  }).invest === false,
  "investNoHoldingsYet alone is not invest.working",
);
assert(
  deriveWorkingFlags({
    flags: { ...draft.flags, investNoHoldingsYet: true },
    completedLessons: { "invest-the-book": true },
    budgetPlans: [],
    primaryBook: null,
    freedomPlans: [],
  }).invest,
  "investNoHoldingsYet plus invest-the-book is invest.working",
);

assert(
  deriveWorkingFlags({
    flags: draft.flags,
    completedLessons: {},
    budgetPlans: [],
    primaryBook: null,
    freedomPlans: [createEmptyPlan("Retire")],
  }).freedom,
  "a saved Freedom plan sets freedom.working",
);

assert(!investDoIsLocked({ profile: draft, hasBook: false }), "Beginner Invest is unlocked");
assert(
  !investDoIsLocked({ profile: finalized, hasBook: false }),
  "Fast Track Invest Do is unlocked",
);
assert(
  !investDoIsLocked({ profile: tools, hasBook: false }),
  "toolsOnly Invest Do is unlocked",
);
assert(
  !investDoIsLocked({
    profile: { ...draft, working: { ...draft.working, budget: true } },
    hasBook: false,
  }),
  "budget.working unlocks Invest Do",
);
assert(
  !investDoIsLocked({ profile: draft, hasBook: true }),
  "an existing book unlocks Invest Do",
);
assert(
  !investDoIsLocked({
    profile: confirmBudgetElsewhere(draft),
    hasBook: false,
  }),
  "I budget elsewhere unlocks Invest Do",
);
assert(
  confirmBudgetElsewhere(draft).flags.budgetElsewhere,
  "skip sets budgetElsewhere",
);
assert(
  INVEST_DO_SKIP_WARNING.includes("drift apart"),
  "skip warning says budget and investments can drift apart",
);

const skipped = confirmBudgetElsewhere(draft);
const skippedWorking = deriveWorkingFlags({
  flags: skipped.flags,
  completedLessons: {},
  budgetPlans: [],
  primaryBook: null,
  freedomPlans: [],
});
assert(skippedWorking.budget, "skip derives budget.working");
assert(
  journeyStations({ ...skipped, working: skippedWorking })[1].status !== "locked",
  "after skip, Invest station is not locked",
);
assert(
  journeyStations(draft, { hasBook: true })[1].status !== "locked",
  "existing book is not hidden behind Locked",
);
assert(
  journeyStations(markLessonComplete(draft, "budget-envelopes-leftover"))[0]
    .status === "in_progress",
  "a completed Budget lesson is In progress",
);

const emptyKitOffer = applyBudgetFirstRunKit([]);
assert(shouldOfferBudgetFirstRunKit([]), "empty Budget offers the first-run kit");
assert(emptyKitOffer.length === 1, "empty Budget creates one starter plan");
assert(
  firstRunKitEnvelopeNames(emptyKitOffer[0]!).join(",") ===
    STARTER_ENVELOPE_NAMES.join(","),
  "empty Budget offers Housing, Food, Transport, Debt, Fun, Buffer",
);
assert(
  emptyKitOffer[0]!.accounts.length === 1 &&
    emptyKitOffer[0]!.accounts[0]!.name === STARTER_SPENDING_ACCOUNT_NAME,
  "empty Budget offers one Spending account",
);
assert(
  emptyKitOffer[0]!.transactions.length === 0 &&
    Object.keys(emptyKitOffer[0]!.monthBudgets).length === 0 &&
    emptyKitOffer[0]!.closedThrough === null,
  "starter kit does not invent leftover or a closed month",
);

const existingPlan = createEmptyBudgetPlan("Mine");
existingPlan.transactions = [inflowOn(existingPlan, 400)];
const keptPlans = applyBudgetFirstRunKit([existingPlan]);
assert(!shouldOfferBudgetFirstRunKit(keptPlans), "existing plan is not offered a kit");
assert(keptPlans.length === 1, "existing plan is not wiped");
assert(keptPlans[0]!.id === existingPlan.id, "existing plan id stays");
assert(
  keptPlans[0]!.transactions[0]!.amount === 400,
  "existing leftover stays honest",
);
assert(
  firstRunKitEnvelopeNames(keptPlans[0]!).join(",") !==
    STARTER_ENVELOPE_NAMES.join(","),
  "existing plan envelopes are left alone",
);

assert(
  firstBookWizardCopy().freedomLine === FIRST_BOOK_FREEDOM_LINE,
  "first book copy includes the Freedom line",
);
assert(
  FIRST_BOOK_FREEDOM_LINE === "This portfolio is what Retire will use.",
  "Retire line names the portfolio",
);
assert(shouldOfferFirstBookWizard([]), "no book offers the first-book wizard");
const existingBook = createEmptyPortfolio("Keep me", { isPrimary: true });
existingBook.id = "p-keep";
existingBook.holdings = bookOnly.holdings;
const keptBooks = applyFirstBookIfMissing(
  [existingBook],
  "Should not replace",
);
assert(!shouldOfferFirstBookWizard(keptBooks), "existing book is not hidden");
assert(keptBooks.length === 1, "existing book is not deleted");
assert(keptBooks[0]!.id === "p-keep", "existing book id stays");
assert(keptBooks[0]!.name === "Keep me", "existing book name stays");
assert(keptBooks[0]!.holdings.length === 1, "existing holdings stay");
const newBook = applyFirstBookIfMissing([], "My book");
assert(newBook.length === 1, "missing book creates one empty book");
assert(newBook[0]!.holdings.length === 0, "first book does not invent holdings");
assert(newBook[0]!.name === "My book", "first book uses the given name");

assert(!tickerStartsCollapsed(draft), "beginner ticker stays full");
assert(
  SHOW_THE_DETAILS_LABEL === "Show the details",
  "ticker details control is labeled Show the details",
);
assert(!tickerStartsCollapsed(finalized), "Fast Track ticker stays full density");
assert(!tickerStartsCollapsed(tools), "toolsOnly ticker stays full density");
assert(!tickerStartsCollapsed(null), "no profile does not collapse the ticker");
assert(
  !tickerStartsCollapsed(beginner),
  "Beginner Track does not collapse the ticker",
);

assert(!optionsIsGated(draft), "beginner Options is not gated");
assert(!optionsIsGated(finalized), "Fast Track skips the Options gate");
assert(!optionsIsGated(tools), "toolsOnly skips the Options gate");
assert(!optionsIsGated(null), "no profile does not gate Options");
assert(
  confirmOptionsUse(draft).flags.optionsConfirmed,
  "confirm sets optionsConfirmed",
);
assert(
  !optionsIsGated(confirmOptionsUse(draft)),
  "after confirm, beginner Options is open",
);
assert(
  ADD_HOLDING_FIELD_HELP.quantity.includes("Do not invent"),
  "beginner add-holding explains quantity honestly",
);

const sliceDCopy = [
  FIRST_BOOK_FREEDOM_LINE,
  SHOW_THE_DETAILS_LABEL,
  STARTER_ENVELOPE_NAMES.join(" "),
  STARTER_SPENDING_ACCOUNT_NAME,
  ADD_HOLDING_FIELD_HELP.type,
  ADD_HOLDING_FIELD_HELP.asset,
  ADD_HOLDING_FIELD_HELP.sector,
  ADD_HOLDING_FIELD_HELP.quantity,
  ADD_HOLDING_FIELD_HELP.price,
  ADD_HOLDING_FIELD_HELP.date,
].join(" ");
for (const word of forbidden) {
  assert(!sliceDCopy.includes(word), `Slice D copy does not name ${word}`);
}

assert(!investDoIsLocked({ profile: draft, hasBook: false }), "Slice C lock is off: Beginner Invest is unlocked");
assert(
  !investDoIsLocked({ profile: finalized, hasBook: false }),
  "Slice C lock stays: Fast Track Invest Do is unlocked",
);
assert(
  !investDoIsLocked({ profile: tools, hasBook: false }),
  "Slice C lock stays: toolsOnly Invest Do is unlocked",
);

assert(!isBypassedJourneyPath("/home"), "signed-in Home is not a leftover bypass");
assert(isBypassedJourneyPath("/money-profile"), "Money Profile still folds away");
assert(signedInLandingPath(true) === "/home", "signed-in landing with a profile is Home");
assert(
  signedInLandingPath(false) === "/home",
  "signed-in landing with no profile is Home",
);
assert(
  signedInAuthRedirectPath(true) === "/home",
  "returning signed-in login bounce is Home",
);
assert(
  signedInAuthRedirectPath(false) === "/home",
  "first-login bounce is Home",
);

assert(
  !shouldRedirectToMoneyProfile({
    signedIn: false,
    hasProfile: false,
    pathname: "/",
  }),
  "signed-out public marketing is not redirected",
);
assert(
  !shouldRedirectToMoneyProfile({
    signedIn: true,
    hasProfile: false,
    pathname: "/",
  }),
  "money-profile middleware does not treat marketing as a protected gate",
);
assert(
  shouldRedirectSignedInFromMarketing({
    signedIn: true,
    pathname: "/",
  }),
  "signed-in `/` leaves marketing for Home",
);
assert(
  !shouldRedirectSignedInFromMarketing({
    signedIn: false,
    pathname: "/",
  }),
  "signed-out `/` stays marketing",
);
assert(
  !shouldRedirectToMoneyProfile({
    signedIn: true,
    hasProfile: false,
    pathname: "/money-profile",
  }),
  "the wizard itself is not redirected",
);
assert(
  !shouldRedirectToMoneyProfile({
    signedIn: true,
    hasProfile: false,
    pathname: "/home",
  }),
  "Money Profile quiz is unshipped",
);
assert(
  !shouldRedirectToMoneyProfile({
    signedIn: true,
    hasProfile: false,
    pathname: "/budget",
  }),
  "no-profile Budget is not sent to a quiz",
);
assert(
  !shouldRedirectToMoneyProfile({
    signedIn: true,
    hasProfile: false,
    pathname: "/invest",
  }),
  "no-profile Invest is not sent to a quiz",
);
assert(
  !shouldRedirectToMoneyProfile({
    signedIn: true,
    hasProfile: true,
    pathname: "/home",
  }),
  "a profile lands on Journey Home",
);
assert(
  !shouldRedirectToMoneyProfile({
    signedIn: true,
    hasProfile: true,
    pathname: "/invest",
  }),
  "a profile may open Invest Do — middleware does not soft-lock",
);

assert(
  moneyProfilePresenceFromQuery({ data: null, error: null }) === false,
  "no row is no profile",
);
assert(
  moneyProfilePresenceFromQuery({
    data: { user_id: "user-1" },
    error: null,
  }) === true,
  "a real row is a profile",
);
assert(
  moneyProfilePresenceFromQuery({
    data: null,
    error: { message: "relation user_money_profiles does not exist", code: "42P01" },
  }) === false,
  "a missing table is no profile",
);
assert(
  isMissingMoneyProfileTable({
    message: "Could not find the table 'public.user_money_profiles'",
    code: "PGRST205",
  }),
  "PGRST205 is a missing table",
);
assert(
  moneyProfilePresenceFromQuery({
    data: { user_id: "user-1" },
    error: { message: "user_money_profiles schema cache", code: "PGRST205" },
  }) === false,
  "do not invent a profile when the table is missing",
);

assert(
  MIDDLEWARE_HARD_BLOCKS_INVEST_DO === false,
  "middleware does not hard-block Invest Do",
);
assert(
  middlewareShouldHardBlockInvestDo({
    pathname: "/invest",
    search: "?tab=do",
    hasBook: true,
    budgetElsewhere: true,
    budgetWorking: false,
  }) === false,
  "a book or budgetElsewhere is not a middleware Invest Do gate",
);
assert(
  middlewareShouldHardBlockInvestDo({
    pathname: "/invest",
    search: "?tab=do",
    hasBook: false,
    budgetElsewhere: false,
    budgetWorking: false,
  }) === false,
  "Beginner Invest Do stays a client soft lock",
);

assert(
  PRIMARY_NAV_TITLES.join("|") === "Budget|Invest|Retire",
  "chrome stays Budget | Invest | Retire",
);
assert(
  destinationForLegacyInvestPath("/chat") === "/invest",
  "chat stays unshipped",
);
assert(
  destinationForLegacyInvestPath("/assistant") === "/invest",
  "assistant stays unshipped",
);

assert(
  JOURNEY_EDUCATIONAL_FOOTER === LEARN_DISCLAIMER,
  "Journey footer stays educational",
);
assert(
  JOURNEY_HOME_EMPTY.freedomLabel === "Not set up" &&
    JOURNEY_HOME_EMPTY.leftoverMetric === "Not set up" &&
    JOURNEY_HOME_EMPTY.bookMetric === "Not set up" &&
    JOURNEY_HOME_EMPTY.leftoverLabel === "Assign money left to assign" &&
    JOURNEY_HOME_EMPTY.bookLabel === "Open your investments",
  "Journey Home empty metrics are labeled, not guessed",
);
assert(
  BUDGET_EMPTY.learnHref === "/budget",
  "empty Budget points to Learn",
);
assert(
  BUDGET_EMPTY.description.includes("Ready to Assign") &&
    BUDGET_EMPTY.description.includes("empty"),
  "empty Budget does not invent Ready to Assign",
);
assert(
  INVEST_EMPTY_NO_BOOK.description.includes(FIRST_BOOK_FREEDOM_LINE),
  "empty Invest with no book points at the first-book wizard",
);
assert(
  INVEST_EMPTY_BOOK.description.includes("Add a public stock") &&
    !INVEST_EMPTY_BOOK.description.includes("Missing cache") &&
    INVEST_EMPTY_BOOK.learnHref === "/invest",
  "empty portfolio points to Invest and does not invent holdings",
);
assert(
  FREEDOM_EMPTY.leftoverHref === "/budget" &&
    FREEDOM_EMPTY.bookHref === "/invest" &&
    FREEDOM_EMPTY.learnHref === "/retire",
  "empty Freedom points to leftover, the book, and Learn",
);
assert(
  JOURNEY_HOME_EMPTY.leftoverHref === "/budget" &&
    JOURNEY_HOME_EMPTY.bookHref === "/invest",
  "Journey Home empty date points to leftover and the book",
);

function commandLive(
  partial: Partial<CommandCenterLive> = {},
): CommandCenterLive {
  return {
    hasBudgetPlan: false,
    leftover: { status: "missing-budget" },
    monthCloseReady: false,
    hasHoldings: false,
    hasFreedomPlan: false,
    budgetWorking: false,
    budgetPlanId: null,
    ...partial,
  };
}

const noPlanNext = commandCenterNextAction(draft, commandLive());
assert(noPlanNext.label === "Create a budget", "no budget plan next is Create a budget");
assert(noPlanNext.href === "/budget", "no budget plan opens Budget Do");
assert(!noPlanNext.label.toLowerCase().includes("continue"), "next action is not Continue");

const leftoverNext = commandCenterNextAction(
  workingBudget,
  commandLive({
    hasBudgetPlan: true,
    leftover: leftoverPresent,
    budgetPlanId: leftoverPresent.budgetPlanId,
    budgetWorking: true,
  }),
);
assert(
  leftoverNext.label === "Assign money left to assign",
  "leftover > 0 next assigns money left to assign",
);
assert(
  leftoverNext.href === `/budget/plans/${leftoverPresent.budgetPlanId}`,
  "assign leftover opens the live plan",
);

const closeMonthPlan = createEmptyBudgetPlan("Close ready");
closeMonthPlan.transactions = [inflowOn(closeMonthPlan, 750)];
const closeMonthKey = "2026-08";
const closeToday = new Date("2026-08-29T12:00:00.000Z");
closeMonthPlan.monthBudgets = {
  [closeMonthKey]: {
    assignments: { [closeMonthPlan.categories[0]!.id]: 750 },
  },
};
const closeLeftover = leftoverPresenceFromBudgetPlan(closeMonthPlan, closeMonthKey);
assert(closeLeftover.status === "none", "fully assigned leftover is not present");
assert(
  monthCloseIsReadyNextStep({
    plan: closeMonthPlan,
    leftover: closeLeftover,
    monthKey: closeMonthKey,
    today: closeToday,
  }),
  "assigned leftover and an open month is close-ready",
);
assert(
  !monthCloseIsReadyNextStep({
    plan: leftoverPlan,
    leftover: leftoverPresenceFromBudgetPlan(leftoverPlan, closeMonthKey),
    monthKey: closeMonthKey,
    today: closeToday,
  }),
  "unassigned leftover is not close-ready",
);
assert(
  !monthCloseIsReadyNextStep({
    plan: createEmptyBudgetPlan("Empty"),
    leftover: leftoverPresenceFromBudgetPlan(createEmptyBudgetPlan("Empty"), closeMonthKey),
    monthKey: closeMonthKey,
    today: closeToday,
  }),
  "an unused empty plan is not close-ready",
);

const closeNext = commandCenterNextAction(
  workingBudget,
  commandLive({
    hasBudgetPlan: true,
    leftover: closeLeftover,
    monthCloseReady: true,
    budgetWorking: true,
    budgetPlanId: closeMonthPlan.id,
  }),
);
assert(closeNext.label === "Close month", "close-ready next is Close month");

const firstHoldingNext = commandCenterNextAction(
  workingBudget,
  commandLive({
    hasBudgetPlan: true,
    leftover: { status: "none", budgetPlanId: plan.id, currency: "USD" },
    budgetWorking: true,
    hasHoldings: false,
  }),
);
assert(
  firstHoldingNext.label === "Add a holding",
  "working budget with no holdings next is Add a holding",
);
assert(firstHoldingNext.href === "/invest", "first holding opens Invest Do");

const freedomNext = commandCenterNextAction(
  {
    ...workingBudget,
    working: { budget: true, invest: true, freedom: false },
  },
  commandLive({
    hasBudgetPlan: true,
    leftover: { status: "none", budgetPlanId: plan.id, currency: "USD" },
    budgetWorking: true,
    hasHoldings: true,
    hasFreedomPlan: false,
  }),
);
assert(
  freedomNext.label === "Open Retire",
  "book without a Freedom plan next is Open Freedom",
);
assert(freedomNext.href === "/retire", "Retire opens Retire");

assert(
  leftoverMetricLabel({ status: "missing-budget" }) ===
    JOURNEY_HOME_METRIC_EMPTY.leftover,
  "missing leftover metric is No budget yet",
);
assert(
  bookMetricLabel({ status: "missing" }) === JOURNEY_HOME_METRIC_EMPTY.book,
  "missing book metric is No holdings",
);
assert(
  bookMetricLabel(bookOnly).includes("4,000") ||
    bookMetricLabel(bookOnly).includes("4000"),
  "book metric is cost basis of real holdings",
);

assert(nextLessonFromProgress(draft) === null, "no learn progress omits next lesson");
const nextLesson = nextLessonFromProgress(marked);
assert(
  nextLesson?.title === "Money in vs money out" ||
    nextLesson?.title === "Close the month",
  "learn progress names a real next lesson",
);
assert(Boolean(nextLesson?.href.includes("/budget")), "next lesson opens Budget");

const beginnerBudgetCard = journeyStations(draft)[0]!;
assert(
  stationCardHref(beginnerBudgetCard) === beginnerBudgetCard.learnHref,
  "unstarted Budget station opens Learn",
);
assert(
  JOURNEY_HOME_STATUS_LABELS.learn === "Not started" &&
    JOURNEY_HOME_STATUS_LABELS.locked === "Not started" &&
    JOURNEY_HOME_STATUS_LABELS.in_progress === "In progress" &&
    JOURNEY_HOME_STATUS_LABELS.working === "Working",
  "Journey Home stations use Not started / In progress / Working",
);

const emptyCopy = emptyStateCopyText();
for (const word of forbidden) {
  assert(!emptyCopy.includes(word), `empty-state copy does not name ${word}`);
}

assert(APP_HOME_PATH === "/home", "signed-in app home is /home");
assert(formatHomeShare(0.42) === "42%", "home share is a whole percent");
assert(bookTopWeight({ status: "missing" }) === null, "missing book has no top weight");
assert(
  bookTopWeight(bookOnly)?.weight === 1,
  "a single holding is 100% top weight",
);

const emptyHomeCards = buildSignedInHomeCards({
  leftover: { status: "missing-budget" },
  book: { status: "missing" },
});
assert(
  emptyHomeCards.map((card) => card.title).join("|") === "Budget|Invest|Retire",
  "signed-in Home cards are Budget, Invest, Retire",
);
assert(
  emptyHomeCards.every(
    (card) => card.empty && card.spark === null && card.metric !== card.caption,
  ) &&
    emptyHomeCards[0]?.metric === HOME_EMPTY.metric &&
    emptyHomeCards[0]?.caption === HOME_EMPTY.budget &&
    emptyHomeCards[1]?.metric === HOME_EMPTY.metric &&
    emptyHomeCards[1]?.caption === HOME_EMPTY.invest &&
    emptyHomeCards[2]?.metric === HOME_EMPTY.metric &&
    emptyHomeCards[2]?.caption === HOME_EMPTY.retireInvestments,
  "signed-in Home empty cards stay labeled with no spark",
);
assert(
  !emptyHomeCards.some((card) => /freedom/i.test(`${card.title} ${card.metric} ${card.caption}`)),
  "signed-in Home does not say Freedom",
);

const liveHomeCards = buildSignedInHomeCards({
  leftover: leftoverPresent,
  book: bookOnly,
  assigned: 0,
  assumptions,
  currentYear: 2026,
});
assert(
  liveHomeCards[0]?.metric.includes("2,000") ||
    liveHomeCards[0]?.metric.includes("2000"),
  "signed-in Home leftover is the real to-assign",
);
assert(liveHomeCards[0]?.caption === "To assign", "Budget block is to-assign");
assert(liveHomeCards[0]?.spark === 1, "all leftover and no assigned fills the Budget spark");
assert(liveHomeCards[1]?.metric === "100%", "Invest block is top weight, not a quote");
assert(
  liveHomeCards[1]?.caption.includes("VOO"),
  "Invest spark names the real top holding",
);
assert(
  liveHomeCards[2]?.empty === false &&
    liveHomeCards[2]?.caption === "Path to target" &&
    liveHomeCards[2]?.spark != null,
  "signed-in Home Retire is path progress from leftover + book",
);
assert(
  liveHomeCards[0]?.href === `/budget/plans/${plan.id}`,
  "Budget card opens the selected plan",
);

const rememberedHome = buildSignedInHomeCards({
  leftover: leftoverPresent,
  book: bookOnly,
  budgetPlanId: "remembered-plan",
  assumptions,
  currentYear: 2026,
});
assert(
  rememberedHome[0]?.href === "/budget/plans/remembered-plan",
  "Budget card uses the last-opened plan id",
);

const assignedHome = buildSignedInHomeCards({
  leftover: { status: "none", budgetPlanId: plan.id, currency: "USD" },
  book: bookOnly,
  assigned: 400,
  assumptions,
  currentYear: 2026,
});
assert(
  assignedHome[0]?.empty === false && assignedHome[0]?.caption === "To assign",
  "Ready to Assign of zero still shows the Budget number",
);
assert(
  assignedHome[2]?.empty === false &&
    assignedHome[2]?.caption === "Path to target" &&
    assignedHome[2]?.metric !== assignedHome[2]?.caption,
  "Ready to Assign of zero is not missing Retire setup",
);

const holdingsOnlyHome = buildSignedInHomeCards({
  leftover: { status: "missing-budget" },
  book: bookOnly,
});
assert(
  holdingsOnlyHome[2]?.metric === HOME_EMPTY.metric &&
    holdingsOnlyHome[2]?.caption === HOME_EMPTY.retirePlan &&
    holdingsOnlyHome[2]?.metric !== holdingsOnlyHome[2]?.caption,
  "holdings without a budget or Retire plan ask you to start a plan",
);

const savedRetire = createEmptyPlan("Saved");
savedRetire.currentAge = 40;
savedRetire.retirementAge = 65;
savedRetire.retirementYear = 2026 + 25;
savedRetire.annualLifestyleSpending = 40_000;
savedRetire.assets = [
  {
    id: "cash-1",
    symbol: "CASH",
    name: "Cash",
    type: "cash",
    unitPrice: 1,
    quantity: 2_000_000,
    expectedCagr: 0,
    accountKind: "cash",
    owner: "person1",
    annualContribution: 0,
  },
];
const preferredHome = buildSignedInHomeCards({
  leftover: { status: "none", budgetPlanId: plan.id, currency: "USD" },
  book: { status: "missing" },
  assumptions: savedRetire,
  currentYear: 2026,
});
assert(
  preferredHome[2]?.empty === false &&
    preferredHome[2]?.metric !== HOME_EMPTY.metric &&
    preferredHome[2]?.metric !== liveHomeCards[2]?.metric,
  "a saved Retire plan is preferred and does not invent a setup gap",
);

const olderPlan = {
  id: "old",
  createdAt: "2020-01-01T00:00:00.000Z",
  updatedAt: "2020-06-01T00:00:00.000Z",
};
const newerPlan = {
  id: "new",
  createdAt: "2024-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};
const rememberedPlans = [olderPlan, newerPlan];
assert(
  selectHomeBudgetPlan(rememberedPlans, "old")?.id === "old",
  "last opened plan wins when it still exists",
);
assert(
  selectHomeBudgetPlan(rememberedPlans, "gone")?.id === "new",
  "a missing last opened plan falls back to the latest plan",
);
assert(
  selectHomeBudgetPlan(rememberedPlans, null)?.id === "new",
  "no remembered plan falls back to the latest plan",
);
assert(
  selectHomeBudgetPlan(rememberedPlans, "new", (id) => id === "old")?.id === "old",
  "a plan the tier cannot open falls back to an openable plan",
);
assert(selectHomeBudgetPlan([], "old") === null, "no plans leave the Budget list");

const memory = new Map<string, string>();
const planStorage = {
  getItem: (key: string) => memory.get(key) ?? null,
  setItem: (key: string, value: string) => {
    memory.set(key, value);
  },
};
writeLastOpenedBudgetPlanId(planStorage, "user-a", "plan-a");
writeLastOpenedBudgetPlanId(planStorage, "user-b", "plan-b");
assert(
  readLastOpenedBudgetPlanId(planStorage, "user-a") === "plan-a",
  "last opened plan is stored per user",
);
assert(
  readLastOpenedBudgetPlanId(planStorage, "user-b") === "plan-b",
  "another user keeps a different last opened plan",
);
assert(
  lastOpenedBudgetPlanStorageKey("user-a") !==
    lastOpenedBudgetPlanStorageKey("user-b"),
  "storage keys include the user id",
);
assert(
  lastOpenedBudgetPlanStorageKey(null) !==
    lastOpenedBudgetPlanStorageKey("user-a"),
  "a missing user id does not share a signed-in key",
);
assert(
  budgetPlanSwitchPath("/budget/plans/a/transactions", "a", "b") ===
    "/budget/plans/b/transactions",
  "plan switch keeps Transactions",
);
assert(
  budgetPlanSwitchPath("/budget/plans/a/accounts", "a", "b") ===
    "/budget/plans/b/accounts",
  "plan switch keeps Accounts",
);
assert(
  budgetPlanSwitchPath("/budget/plans/a/payee-rules", "a", "b") ===
    "/budget/plans/b/payee-rules",
  "plan switch keeps Payee rules",
);
assert(
  budgetPlanSwitchPath("/budget/plans/a/reports", "a", "b") ===
    "/budget/plans/b/reports",
  "plan switch keeps Reports",
);
assert(
  budgetPlanSwitchPath("/budget/plans/a", "a", "b") === "/budget/plans/b",
  "the plan overview stays the overview",
);
assert(
  budgetPlanSwitchPath("/budget/plans/a/not-a-section", "a", "b") ===
    "/budget/plans/b",
  "an unknown section opens the plan root",
);

const marketingSrc = readFileSync(
  join(process.cwd(), "src/components/home/marketing-home.tsx"),
  "utf8",
);
assert(
  /<h1[^>]*>\s*Freedom, Engineered\.\s*<\/h1>/.test(marketingSrc),
  "marketing hero is exactly Freedom, Engineered.",
);
assert(
  (marketingSrc.match(/Freedom/g) ?? []).length === 1,
  "Freedom appears only in the homepage H1",
);
assert(
  marketingSrc.includes("Budget · Invest · Retire"),
  "marketing eyebrow names Budget, Invest, and Retire",
);
assert(
  marketingSrc.includes(
    "See money you can still assign, follow what you own, and know when you can stop working.",
  ),
  "marketing benefit line is the whole-app outcome",
);
assert(
  !/leftover/i.test(marketingSrc),
  "marketing homepage does not say leftover",
);
assert(
  marketingSrc.includes("Money left after the bills you enter.") &&
    marketingSrc.includes("Follow the holdings you already own.") &&
    marketingSrc.includes(
      "See when you can stop working, with every assumption visible.",
    ),
  "marketing feature cards are one sentence each",
);
assert(
  !/canad|\bCAD\b|RRSP|TFSA|RRIF|non-registered|clawback|meltdown|gross-up|the two of you|draw from first/i.test(
    marketingSrc,
  ),
  "marketing homepage has no Canada-only claim, account types, or order advice",
);
assert(
  marketingSrc.includes(
    'alt="Illustration of a clear path toward the horizon"',
  ) &&
    marketingSrc.includes("/brand/marketing/hero-freedom.png") &&
    marketingSrc.includes("unoptimized") &&
    marketingSrc.includes("surface-card") &&
    !marketingSrc.includes("function ProductMock") &&
    !marketingSrc.includes("function HeroProduct") &&
    !marketingSrc.includes("/brand/marketing/hero-product.png") &&
    !marketingSrc.includes("<svg") &&
    !marketingSrc.includes('name: "RRSP"') &&
    !marketingSrc.includes('name: "TFSA"') &&
    !marketingSrc.includes('name: "Cash"'),
  "marketing hero shows the freedom illustration, not a product screenshot",
);
assert(
  existsSync(join(process.cwd(), "public/brand/marketing/hero-freedom.png")),
  "marketing hero freedom illustration is a static file",
);
assert(
  !existsSync(join(process.cwd(), "public/brand/marketing/hero-product.png")),
  "marketing hero product screenshot is gone",
);
assert(
  !marketingSrc.includes("<img") &&
    !marketingSrc.includes(".svg") &&
    !/maple|Canadian Retire/i.test(marketingSrc),
  "marketing hero uses next/image, not a raw image tag, a maple, or an invented wordmark",
);
assert(
  !marketingSrc.includes("Budget → Invest → Retire"),
  "marketing drops the Budget arrow subline",
);
assert(
  /title: "Budget"/.test(marketingSrc) &&
    /title: "Invest"/.test(marketingSrc) &&
    /title: "Retire"/.test(marketingSrc),
  "marketing still names Budget, Invest, and Retire",
);
assert(
  (marketingSrc.match(/Create account/g) ?? []).length === 2 &&
    (marketingSrc.match(/Create your Retire plan/g) ?? []).length === 0 &&
    !marketingSrc.includes("Sign in"),
  "hero and close CTAs are Create account; hero has no Sign in",
);
assert(
  marketingSrc.includes("Educational, not advice."),
  "marketing notes that it is educational, not advice",
);
assert(
  (marketingSrc.match(/Educational, not advice\./g) ?? []).length >= 2,
  "marketing trust line is Educational, not advice, in the hero and the close",
);
assert(
  !marketingSrc.includes("Built for Canadians") &&
    !marketingSrc.includes("Amounts in CAD") &&
    !/\$\d/.test(marketingSrc) &&
    !marketingSrc.includes("Same savings") &&
    !marketingSrc.includes("lifetime tax") &&
    !marketingSrc.includes("example-couple") &&
    !marketingSrc.includes("example-withdrawal-comparison"),
  "marketing has no example proof, Canada line, or made-up figures",
);
assert(
  !marketingSrc.includes("use client"),
  "marketing hero stays server-rendered",
);
assert(
  !marketingSrc.includes("Login") && !marketingSrc.includes("Sign up"),
  "marketing drops Login and Sign up",
);
assert(
  !existsSync(
    join(process.cwd(), "src/components/home/example-withdrawal-comparison.tsx"),
  ),
  "homepage example comparison is gone",
);
const homepageFiles = [
  "src/app/page.tsx",
  "src/components/home/signed-in-home-redirect.tsx",
  "src/lib/retirement/example-couple.ts",
  "src/lib/brand/assets.ts",
];
for (const file of homepageFiles) {
  const src = readFileSync(join(process.cwd(), file), "utf8");
  assert(!src.includes("Freedom"), `${file} does not say Freedom`);
  assert(!/YNAB|Simply Wall St/i.test(src), `${file} does not name competitors`);
}
assert(
  readFileSync(join(process.cwd(), "src/app/page.tsx"), "utf8").includes(
    "MarketingHomePage",
  ) &&
    !readFileSync(join(process.cwd(), "src/app/page.tsx"), "utf8").includes(
      "RefreshCw",
    ),
  "homepage renders the hero without a client spinner",
);
assert(
  !readFileSync(join(process.cwd(), "src/components/layout/app-shell.tsx"), "utf8").includes(
    "animate-spin",
  ),
  "public chrome does not hide pages behind an auth spinner",
);
assert(
  EXAMPLE_COUPLE.names.person1 === "Sam" && EXAMPLE_COUPLE.names.person2 === "Riley",
  "example couple names are Sam and Riley",
);
assert(
  EXAMPLE_COUPLE_COMPARISON.status === "ready" &&
    EXAMPLE_COUPLE_COMPARISON.orders.length === 4,
  "example plan runs the four withdrawal orders",
);
const brandSrc = readFileSync(join(process.cwd(), "src/lib/brand/assets.ts"), "utf8");
assert(
  !/Ready to Assign|\bthe book\b/i.test(brandSrc),
  "site description avoids Ready to Assign and the book",
);
assert(
  brandSrc.includes(
    "See money you can still assign, follow what you own, and know when you can stop working.",
  ) &&
    !/leftover/i.test(brandSrc) &&
    brandSrc.includes("Educational, not advice.") &&
    !/canad|\bCAD\b|RRSP|TFSA|RRIF|clawback|meltdown|draw from first|lifetime tax/i.test(
      brandSrc,
    ),
  "site description is the Budget, Invest, and Retire outcome",
);
assert(!/YNAB|Simply Wall St/i.test(marketingSrc), "marketing does not name competitors");
assert(!marketingSrc.includes("Open Home"), "marketing has no Open Home CTA");
assert(
  !marketingSrc.includes("Learn/Do") &&
    !/testimonial|gallery/i.test(marketingSrc),
  "marketing has no Learn/Do or gallery chrome",
);

const leftoverUi = [
  "src/components/journey/journey-home-content.tsx",
  "src/components/journey/pillar-learn-do.tsx",
  "src/components/journey/learn-panel.tsx",
  "src/components/journey/money-profile-wizard.tsx",
  "src/components/settings/money-profile-settings-card.tsx",
  "src/components/layout/app-sidebar.tsx",
  "src/components/assistant/assistant-chat.tsx",
  "src/components/brand/launch-still.tsx",
  "src/components/brand/brand-still.tsx",
];
for (const file of leftoverUi) {
  assert(
    !existsSync(join(process.cwd(), file)),
    `leftover UI is gone: ${file}`,
  );
}

const firstRunChecklist = buildHomeChecklist({
  hasBudget: false,
  hasBook: false,
  hasRetirePlan: false,
});
assert(firstRunChecklist?.length === 3, "first-run Home checklist has three steps");
assert(
  firstRunChecklist?.every((item) => item.done === false) === true,
  "first-run checklist starts undone",
);
assert(
  firstRunChecklist?.map((item) => item.href).join(",") === "/budget,/invest,/retire",
  "checklist uses Budget, Invest, and Retire routes",
);
assert(
  buildHomeChecklist({
    hasBudget: true,
    hasBook: false,
    hasRetirePlan: false,
  })?.[0]?.done === true,
  "a saved budget marks Create a budget done",
);
assert(
  buildHomeChecklist({
    hasBudget: true,
    hasBook: true,
    hasRetirePlan: true,
  }) === null,
  "checklist hides once budget, book, and Retire exist",
);
const checklistCopy = `${HOME_CHECKLIST_TITLE} ${HOME_CHECKLIST_NOTE} ${firstRunChecklist
  ?.map((item) => item.label)
  .join(" ")}`;
assert(!/YNAB|Freedom/i.test(checklistCopy), "checklist does not name YNAB or Freedom");
assert(!/video|trailer/i.test(checklistCopy), "checklist has no trailer");

const artCopy = emptyArtText();
assert(artCopy.includes("/brand/empties/empty-budget.png"), "budget empty art path");
assert(artCopy.includes("/brand/empties/empty-home.png"), "home empty art path");
assert(artCopy.includes("/brand/empties/empty-invest.png"), "invest empty art path");
assert(artCopy.includes("/brand/empties/empty-retire.png"), "retire empty art path");
assert(
  artCopy.includes("/brand/empties/empty-transactions.png"),
  "transactions empty art path",
);
assert(!/YNAB|Freedom/i.test(artCopy), "empty art alt text stays on-brand");
for (const file of [
  "empty-budget.png",
  "empty-home.png",
  "empty-invest.png",
  "empty-retire.png",
  "empty-transactions.png",
]) {
  assert(
    existsSync(join(process.cwd(), "public/brand/empties", file)),
    `empty art file exists: ${file}`,
  );
}

const homeSrc = readFileSync(
  join(process.cwd(), "src/components/home/signed-in-home-content.tsx"),
  "utf8",
);
assert(homeSrc.includes('kind="home"'), "Home empty shows the home illustration");
assert(homeSrc.includes("HomeChecklist"), "Home renders the first-run checklist");
assert(
  readFileSync(
    join(process.cwd(), "src/components/budget/budget-plans-list-content.tsx"),
    "utf8",
  ).includes('kind="budget"'),
  "Budget empty shows the budget illustration",
);
assert(
  readFileSync(
    join(process.cwd(), "src/components/invest/invest-home-content.tsx"),
    "utf8",
  ).includes('kind="invest"'),
  "Invest empty shows the invest illustration",
);
assert(
  readFileSync(
    join(process.cwd(), "src/components/retire/retire-home-content.tsx"),
    "utf8",
  ).includes('kind="retire"'),
  "Retire empty shows the retire illustration",
);
assert(
  readFileSync(
    join(process.cwd(), "src/components/budget/budget-transactions-content.tsx"),
    "utf8",
  ).includes('kind="transactions"'),
  "Transactions empty shows the list illustration",
);
assert(
  !readFileSync(
    join(process.cwd(), "src/components/home/marketing-home.tsx"),
    "utf8",
  ).includes("empty-art"),
  "marketing homepage does not take the empty art",
);
assert(
  readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8").includes(
    "prefers-reduced-motion",
  ),
  "motion respects prefers-reduced-motion",
);
const imagineSlots = readFileSync(
  join(process.cwd(), "src/lib/brand/imagine-slots.ts"),
  "utf8",
);
for (const file of [
  "hero-budget.png",
  "hero-invest.png",
  "hero-retire.png",
  "first-run-welcome.png",
  "accent-checklist.png",
  "accent-spark.png",
]) {
  assert(
    existsSync(join(process.cwd(), "public/images/imagine", file)),
    `Imagine file ${file} is in place`,
  );
  assert(imagineSlots.includes(`/images/imagine/${file}`), `${file} is slotted`);
}
assert(!/YNAB|Freedom/i.test(imagineSlots), "Imagine slots do not name brands");
const checklistSrc = readFileSync(
  join(process.cwd(), "src/components/home/home-checklist.tsx"),
  "utf8",
);
assert(
  checklistSrc.includes('kind="home"') &&
    checklistSrc.includes("empty-stack") &&
    !checklistSrc.includes('slot="first-run-welcome"'),
  "first-run checklist centers the home empty illustration",
);
assert(
  !checklistSrc.includes("accent-checklist") && !checklistSrc.includes("accent-spark"),
  "first-run checklist does not bolt on accent badges",
);
const budgetHeroSrc = readFileSync(
  join(process.cwd(), "src/components/budget/budget-summary-stats.tsx"),
  "utf8",
);
assert(
  budgetHeroSrc.includes("money-hero") && !budgetHeroSrc.includes("hero-budget"),
  "Budget leftover is a clean number with no art behind it",
);
const investSrc = readFileSync(
  join(process.cwd(), "src/components/invest/invest-home-content.tsx"),
  "utf8",
);
assert(
  investSrc.includes('kind="invest"') &&
    !investSrc.includes("hero-invest") &&
    !investSrc.includes("accent-spark") &&
    !investSrc.includes("ArtWash") &&
    readFileSync(
      join(process.cwd(), "src/components/retirement/retire-ui.tsx"),
      "utf8",
    ).includes("empty-stack"),
  "Invest empty uses the stack and the total has no ribbon",
);
assert(
  !readFileSync(
    join(process.cwd(), "src/components/home/signed-in-home-content.tsx"),
    "utf8",
  ).includes("accent-spark"),
  "Home cards do not carry a spark badge",
);
const retireDateSrc = readFileSync(
  join(process.cwd(), "src/components/retirement/retirement-verdict-hero.tsx"),
  "utf8",
);
assert(
  retireDateSrc.includes("hero-lead") &&
    !retireDateSrc.includes("hero-retire") &&
    !retireDateSrc.includes("ArtWash"),
  "Retire date sits on a clean surface",
);
const css = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");
assert(css.includes(".empty-stack"), "empty states use a centered stack");
assert(css.includes(".empty-stack-art"), "empty art sits in the stack");
assert(!css.includes(".art-wash"), "product chrome has no art wash");
assert(
  css.includes("backdrop-filter: none") && !/backdrop-filter:\s*blur/.test(css),
  "product chrome has no frost or glass wallpaper",
);
const emptyArtUi = readFileSync(
  join(process.cwd(), "src/components/journey/empty-art.tsx"),
  "utf8",
);
assert(
  emptyArtUi.includes("next/image") &&
    emptyArtUi.includes("unoptimized") &&
    emptyArtUi.includes("empty-stack-art") &&
    !emptyArtUi.includes("DeskEmptyMark") &&
    !emptyArtUi.includes("ArtWash"),
  "empty stack paints the card-matched illustration without a wash",
);
assert(css.includes(".desk-stack"), "pages use a 24px section stack");
assert(css.includes(".money-hero"), "monumental money class exists");
assert(css.includes(".nav-active-green"), "active nav uses the green treatment");
assert(css.includes("chart-draw"), "charts draw with CSS motion");
assert(
  readFileSync(
    join(process.cwd(), "src/components/budget/budget-category-list.tsx"),
    "utf8",
  ).includes("groupEnvelopeRollup"),
  "Budget groups roll up Available",
);
assert(
  readFileSync(
    join(process.cwd(), "src/components/home/home-checklist.tsx"),
    "utf8",
  ).includes('kind="home"'),
  "first-run checklist carries the home illustration",
);

if (failed > 0) {
  console.error(`\n${failed} journey assertion(s) failed`);
  process.exit(1);
}
console.log("\nall journey assertions passed");
