import { formatBudgetMoney, formatBudgetMoneySigned } from "@/lib/budget/format";
import {
  BUDGET_GROUPS_ANCHOR,
  type BudgetPurposeTotals,
} from "@/lib/budget/group-purpose";
import {
  BUDGET_PATH,
  INVEST_PATH,
  RETIRE_PATH,
} from "@/lib/chrome/nav";
import type { HomeInvestFigures, HomeRetireOverview } from "@/lib/journey/signed-in-home";
import { formatPercent } from "@/lib/portfolio/format";
import type { BudgetCurrency } from "@/types/budget";

export const HOME_OVERVIEW_DISCLAIMER = "Educational, not advice.";

export const HOME_OVERVIEW_BUTTON = {
  budget: "Open Budget",
  invest: "Open Invest",
  retire: "Open Retire",
} as const;

const BUDGET_EMPTY_UNTAGGED =
  "This card shows Bills, Savings, and Ready to Assign once groups are tagged.";
const BUDGET_EMPTY_MISSING =
  "This card shows Bills, Savings, and Ready to Assign once you have a budget and tag your groups.";
const INVEST_EMPTY_CARD =
  "This card shows worth today, today's change, and your biggest holding.";
export const INVEST_EMPTY_HUB =
  "Worth today, today's change, and your biggest holding show here after you add a holding.";
const RETIRE_EMPTY =
  "This card shows how much of your target you have, and a projected date.";

const RETIRE_ACTION_LABELS: Record<string, string> = {
  "Add a Retire plan to see this": "Add a Retire plan",
  "Add your age and yearly spending to see this": "Add age and spending",
  "Add your age to see this": "Add your age",
  "Add yearly spending to see this": "Add yearly spending",
  "Add investments to see this": "Add investments",
};

export type HomeOverviewAction = {
  label: string;
  href: string;
};

export type HomeOverviewFigure = {
  label: string;
  value: string;
};

export type HomeOverviewNote = {
  text: string;
  actionLabel: string;
  href: string;
};

/**
 * Every home card uses this shape.
 * Figures are a primary plus up to two secondaries, always in that order.
 * An empty card has no figures, so a missing input is never shown as zero.
 */
export type HomeOverviewCardModel = {
  id: "budget" | "invest" | "retire";
  title: "Budget" | "Invest" | "Retire";
  primary: HomeOverviewFigure | null;
  secondary: HomeOverviewFigure[];
  empty: { message: string; action: HomeOverviewAction } | null;
  pending: string | null;
  note: HomeOverviewNote | null;
  disclaimer: string | null;
  button: HomeOverviewAction;
};

export type HomeOverviewFigureRow = HomeOverviewFigure & {
  role: "primary" | "secondary";
};

/** One stacked list. Callers render every row the same way. */
export function homeOverviewFigureRows(
  card: HomeOverviewCardModel,
): HomeOverviewFigureRow[] {
  if (!card.primary) return [];
  return [
    { role: "primary", label: card.primary.label, value: card.primary.value },
    ...card.secondary.map((item) => ({
      role: "secondary" as const,
      label: item.label,
      value: item.value,
    })),
  ];
}

function budgetGroupsHref(planHref: string): string {
  if (!planHref.startsWith(`${BUDGET_PATH}/plans/`)) return planHref;
  return `${planHref}#${BUDGET_GROUPS_ANCHOR}`;
}

function budgetMoney(value: number, currency: BudgetCurrency): string {
  if (value < 0) return formatBudgetMoneySigned(value, currency);
  return formatBudgetMoney(value, currency);
}

function moneyFigure(
  label: string,
  value: number | null,
  currency: BudgetCurrency,
): HomeOverviewFigure | null {
  if (value == null || !Number.isFinite(value)) return null;
  return { label, value: budgetMoney(value, currency) };
}

function emptyCard(
  partial: Pick<HomeOverviewCardModel, "id" | "title" | "button"> & {
    message: string;
    action: HomeOverviewAction;
    disclaimer?: string | null;
  },
): HomeOverviewCardModel {
  return {
    id: partial.id,
    title: partial.title,
    primary: null,
    secondary: [],
    empty: { message: partial.message, action: partial.action },
    pending: null,
    note: null,
    disclaimer: partial.disclaimer ?? null,
    button: partial.button,
  };
}

export function homeBudgetOverviewCard(
  purpose: BudgetPurposeTotals,
): HomeOverviewCardModel {
  const button = { label: HOME_OVERVIEW_BUTTON.budget, href: purpose.href };
  if (purpose.status === "missing") {
    return emptyCard({
      id: "budget",
      title: "Budget",
      button,
      message: BUDGET_EMPTY_MISSING,
      action: { label: "Create a budget", href: purpose.href },
    });
  }
  if (purpose.status === "untagged") {
    const primary = moneyFigure(
      "Ready to Assign",
      purpose.readyToAssign,
      purpose.currency,
    );
    if (!primary) {
      return emptyCard({
        id: "budget",
        title: "Budget",
        button,
        message: BUDGET_EMPTY_UNTAGGED,
        action: {
          label: "Tag budget groups",
          href: budgetGroupsHref(purpose.href),
        },
      });
    }
    return {
      id: "budget",
      title: "Budget",
      primary,
      secondary: purpose.topEnvelopes
        .map((row) => moneyFigure(row.name, row.available, purpose.currency))
        .filter((item): item is HomeOverviewFigure => item != null)
        .slice(0, 2),
      empty: null,
      pending: null,
      note: {
        text: "Groups are not tagged yet, so Bills and Savings are not split out.",
        actionLabel: "Tag budget groups",
        href: budgetGroupsHref(purpose.href),
      },
      disclaimer: null,
      button,
    };
  }

  const primary = moneyFigure(
    "Ready to Assign",
    purpose.readyToAssign,
    purpose.currency,
  );
  if (!primary) {
    return emptyCard({
      id: "budget",
      title: "Budget",
      button,
      message: BUDGET_EMPTY_MISSING,
      action: { label: "Create a budget", href: purpose.href },
    });
  }

  const secondary = [
    moneyFigure("Bills", purpose.bills, purpose.currency),
    moneyFigure("Savings", purpose.savings, purpose.currency),
  ].filter((item): item is HomeOverviewFigure => item != null);

  return {
    id: "budget",
    title: "Budget",
    primary,
    secondary: secondary.slice(0, 2),
    empty: null,
    pending: null,
    note:
      purpose.untaggedGroupCount > 0
        ? {
            text: "Some groups have no tag, so they are not in these totals.",
            actionLabel: "Tag budget groups",
            href: budgetGroupsHref(purpose.href),
          }
        : null,
    disclaimer: null,
    button,
  };
}

export function formatHomeDayChange(
  change: { change: number; changePercent: number } | null,
  formatWorth: (value: number) => string,
): string {
  if (
    !change ||
    !Number.isFinite(change.change) ||
    !Number.isFinite(change.changePercent)
  ) {
    return "Not in yet";
  }
  const sign = change.change >= 0 ? "+" : "−";
  return `${sign}${formatWorth(Math.abs(change.change))} (${formatPercent(change.changePercent)})`;
}

export function homeInvestOverviewCard(
  invest: HomeInvestFigures,
  formatWorth: (value: number) => string,
  addHref: string,
): HomeOverviewCardModel {
  const button = { label: HOME_OVERVIEW_BUTTON.invest, href: INVEST_PATH };
  if (invest.status === "loading") {
    return {
      id: "invest",
      title: "Invest",
      primary: null,
      secondary: [],
      empty: null,
      pending: "Updating prices…",
      note: null,
      disclaimer: null,
      button,
    };
  }
  if (invest.status === "empty" || invest.worth == null) {
    return emptyCard({
      id: "invest",
      title: "Invest",
      button,
      message: INVEST_EMPTY_CARD,
      action: { label: "Add a holding", href: addHref },
    });
  }

  return {
    id: "invest",
    title: "Invest",
    primary: {
      label: invest.worthCaption,
      value: formatWorth(invest.worth),
    },
    secondary: [
      {
        label: "Today's change",
        value: formatHomeDayChange(invest.change, formatWorth),
      },
      {
        label: invest.biggestCaption,
        value: invest.biggest ?? "—",
      },
    ],
    empty: null,
    pending: null,
    note: null,
    disclaimer: null,
    button,
  };
}

function retireActionLabel(prompt: string): string {
  const known = RETIRE_ACTION_LABELS[prompt];
  if (known) return known;
  const stripped = prompt.replace(/ to see this$/, "").trim();
  return stripped || "Add a Retire plan";
}

export function homeRetireOverviewCard(
  retire: HomeRetireOverview,
): HomeOverviewCardModel {
  const button = { label: HOME_OVERVIEW_BUTTON.retire, href: RETIRE_PATH };
  if (retire.prompt || retire.percent == null || retire.date == null) {
    return emptyCard({
      id: "retire",
      title: "Retire",
      button,
      message: RETIRE_EMPTY,
      action: {
        label: retireActionLabel(
          retire.prompt ?? "Add a Retire plan to see this",
        ),
        href: RETIRE_PATH,
      },
      disclaimer: HOME_OVERVIEW_DISCLAIMER,
    });
  }

  return {
    id: "retire",
    title: "Retire",
    primary: { label: "Of your target", value: retire.percent },
    secondary: [{ label: "Projected date", value: retire.date }],
    empty: null,
    pending: null,
    note: null,
    disclaimer: HOME_OVERVIEW_DISCLAIMER,
    button,
  };
}
