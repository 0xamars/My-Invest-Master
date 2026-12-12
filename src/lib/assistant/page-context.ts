export type AssistantPageId =
  | "home"
  | "invest"
  | "portfolio"
  | "options"
  | "market"
  | "retire"
  | "retire-plans"
  | "retire-plan"
  | "budget"
  | "budget-plan"
  | "budget-accounts"
  | "budget-transactions"
  | "budget-reports"
  | "settings"
  | "other";

export interface AssistantPageInfo {
  id: AssistantPageId;
  path: string;
  title: string;
  description: string;
}

export function resolveAssistantPage(pathname: string): AssistantPageInfo {
  const queryIndex = pathname.indexOf("?");
  const path = queryIndex === -1 ? pathname : pathname.slice(0, queryIndex);
  const tab =
    queryIndex === -1
      ? null
      : new URLSearchParams(pathname.slice(queryIndex + 1)).get("tab");

  if (pathname === "/") {
    return {
      id: "home",
      path: pathname,
      title: "Home",
      description: "Public marketing homepage for InvestSalsa.",
    };
  }
  if (pathname === "/home") {
    return {
      id: "budget",
      path: pathname,
      title: "Budget",
      description:
        "Signed-in landing redirects to Budget. Budget, Invest, and Retire are the product apps.",
    };
  }
  if (pathname === "/money-profile" || pathname.startsWith("/money-profile/")) {
    return {
      id: "budget",
      path: pathname,
      title: "Budget",
      description: "Money Profile is unshipped. This path redirects to Budget.",
    };
  }
  if (path === "/invest") {
    return {
      id: "invest",
      path: pathname,
      title: "Invest",
      description:
        "Invest hub: Portfolio, Watchlist, Discover, and search. Options is a tab on Portfolio. Educational, not advice.",
    };
  }
  if (
    tab === "options" &&
    (path === "/invest/portfolio" ||
      path.startsWith("/invest/portfolio/") ||
      path === "/portfolio" ||
      path.startsWith("/portfolio/"))
  ) {
    return {
      id: "options",
      path: pathname,
      title: "Options",
      description:
        "Calls and puts on the Portfolio Options tab. Educational, not advice.",
    };
  }
  if (
    path === "/invest/portfolio" ||
    path.startsWith("/invest/portfolio/") ||
    path === "/portfolio" ||
    path.startsWith("/portfolio/")
  ) {
    return {
      id: "portfolio",
      path: pathname,
      title: "Portfolio",
      description: "Track holdings, cost basis, and live portfolio value.",
    };
  }
  if (
    path === "/invest/discover" ||
    path.startsWith("/invest/discover/")
  ) {
    return {
      id: "invest",
      path: pathname,
      title: "Discover",
      description:
        "A company rating that summarizes loaded figures, plus Overview, Opportunity, and Risk. Educational, not advice.",
    };
  }
  if (
    path === "/invest/watchlist" ||
    path.startsWith("/invest/watchlist/")
  ) {
    return {
      id: "invest",
      path: pathname,
      title: "Watchlist",
      description: "Queue of names you are watching — not a second book.",
    };
  }
  if (
    path === "/invest/options" ||
    path.startsWith("/invest/options/") ||
    path === "/options" ||
    path.startsWith("/options/")
  ) {
    return {
      id: "options",
      path: pathname,
      title: "Options",
      description: "Track calls, puts, premiums, and option metrics.",
    };
  }
  if (
    pathname === "/market" ||
    pathname.startsWith("/market/") ||
    pathname === "/markets" ||
    pathname === "/analysis" ||
    pathname.startsWith("/analysis/")
  ) {
    return {
      id: "invest",
      path: pathname,
      title: "Invest",
      description:
        "Research routes fold into Invest — checkup, mix, Ready to Assign, and owned names.",
    };
  }
  if (
    (pathname.startsWith("/retire/plans/") ||
      pathname.startsWith("/retire/plans/")) &&
    pathname.split("/").length >= 4
  ) {
    return {
      id: "retire-plan",
      path: pathname,
      title: "Retire plan",
      description: "Edit a Retire model and view projections.",
    };
  }
  if (pathname === "/retire/plans" || pathname === "/retire/plans") {
    return {
      id: "retire-plans",
      path: pathname,
      title: "Retire plans",
      description: "List and create Retire plan scenarios.",
    };
  }
  if (pathname.startsWith("/freedom") || pathname.startsWith("/retire")) {
    return {
      id: "retire",
      path: pathname,
      title: "Retire",
      description: "Retire planning hub.",
    };
  }
  if (pathname.startsWith("/budget/plans/")) {
    if (pathname.endsWith("/accounts")) {
      return {
        id: "budget-accounts",
        path: pathname,
        title: "Budget Accounts",
        description: "Manage accounts and reconcile statement balances.",
      };
    }
    if (pathname.endsWith("/transactions")) {
      return {
        id: "budget-transactions",
        path: pathname,
        title: "Budget Transactions",
        description: "View and filter income and spending transactions.",
      };
    }
    if (pathname.endsWith("/reports")) {
      return {
        id: "budget-reports",
        path: pathname,
        title: "Budget Reports",
        description: "Spending and cash-flow reports for a budget plan.",
      };
    }
    return {
      id: "budget-plan",
      path: pathname,
      title: "Budget Plan",
      description: "Envelope budgeting for one plan — Ready to Assign that carries.",
    };
  }
  if (pathname === "/budget" || pathname.startsWith("/budget/")) {
    return {
      id: "budget",
      path: pathname,
      title: "Budget Plans",
      description: "Create and open budget plans.",
    };
  }
  if (pathname === "/settings") {
    return {
      id: "settings",
      path: pathname,
      title: "Settings",
      description: "Account and display preferences.",
    };
  }
  return {
    id: "other",
    path: pathname,
    title: "InvestSalsa",
    description: "General app page.",
  };
}

export function getStarterQuestions(pageId: AssistantPageId): string[] {
  // Kept for compatibility; prefer getDynamicSuggestedQuestions(context).
  switch (pageId) {
    case "home":
      return [
        "What can InvestSalsa help me with?",
        "How do I get started with my portfolio?",
        "What does the market heatmap show?",
      ];
    case "invest":
      return [
        "Summarize my Invest overview",
        "How do Portfolio and Options differ?",
        "What is asset allocation?",
      ];
    case "portfolio":
      return [
        "What is my current portfolio value?",
        "Which holding has the highest allocation?",
        "How do I add a new asset?",
      ];
    case "options":
      return [
        "How many active options do I have?",
        "What is a synthetic long?",
        "How do I add an options position?",
      ];
    case "market":
      return [
        "What are the popular themes right now?",
        "How are theme stocks selected?",
        "What does the Custom Theme Explorer do?",
      ];
    case "retire":
    case "retire-plans":
      return [
        "How does a Retire projection work?",
        "How do I create a plan from my portfolio?",
        "What is CAGR?",
      ];
    case "retire-plan":
      return [
        "When might this plan run out of money?",
        "Explain my projection assumptions",
        "How does inflation affect later spending?",
      ];
    case "budget":
      return [
        "How do Budget Plans work?",
        "How do I create a new budget plan?",
        "What is Available to Budget?",
      ];
    case "budget-plan":
      return [
        "How much is available to budget this month?",
        "How do I assign money to a category?",
        "What does Ready to Assign mean?",
      ];
    case "budget-accounts":
      return [
        "How do I reconcile an account?",
        "What does Cleared mean?",
        "How are account balances calculated?",
      ];
    case "budget-transactions":
      return [
        "How much did I spend on Groceries this month?",
        "How do I mark a transaction as cleared?",
        "How do I filter transactions by account?",
      ];
    case "budget-reports":
      return [
        "What do the budget reports show?",
        "How is spending by category calculated?",
        "Where can I see income vs expenses?",
      ];
    case "settings":
      return [
        "How do I change display currency?",
        "Is my data synced across devices?",
        "How does account sign-in work?",
      ];
    default:
      return [
        "What can you help me with?",
        "How do I navigate InvestSalsa?",
        "Explain asset allocation simply",
      ];
  }
}
