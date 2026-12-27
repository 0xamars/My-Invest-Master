import { expect, test, type Page } from "@playwright/test";
import { mkdir } from "node:fs/promises";

const E2E_COOKIE = "investsalsa_e2e";

function trackProblems(page: Page) {
  const problems: string[] = [];
  page.on("pageerror", (error) => {
    problems.push(`pageerror: ${error.message}`);
  });
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const text = message.text();
    if (/favicon|Download the React DevTools/i.test(text)) return;
    if (/status of 404/.test(text) && page.url().includes("NOTAREALTICKER")) return;
    problems.push(`console: ${text}`);
  });
  page.on("response", (response) => {
    if (response.status() < 500) return;
    problems.push(`${response.status()} ${response.url()}`);
  });
  return problems;
}

async function signedIn(page: Page) {
  await page.context().addCookies([
    {
      name: E2E_COOKIE,
      value: "1",
      url: "http://127.0.0.1:3000",
    },
  ]);
}

async function shot(page: Page, name: string) {
  const dir = process.env.SCREENSHOT_DIR;
  if (!dir) return;
  await mkdir(dir, { recursive: true });
  await page.screenshot({ path: `${dir}/${name}.png`, fullPage: true });
}

test.beforeEach(async ({ page }) => {
  const problems = trackProblems(page);
  page.on("close", () => undefined);
  (page as Page & { __problems?: string[] }).__problems = problems;
});

test.afterEach(async ({ page }) => {
  const problems = (page as Page & { __problems?: string[] }).__problems ?? [];
  expect(problems, problems.join("\n")).toEqual([]);
});

test("signed-out marketing, login, and signup render", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Freedom, Engineered." })).toBeVisible();
  await expect(page.getByText("Budget · Invest · Retire")).toBeVisible();
  await expect(page.getByText("Educational, not advice.").first()).toBeVisible();
  await expect(page.getByText(/YNAB|Simply Wall St/i)).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Create account" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Create account" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Sign up" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Get started" })).toHaveCount(0);
  await shot(page, "marketing-home");

  await page.goto("/signup");
  await expect(page.getByRole("heading", { name: "Signups are closed for now" })).toBeVisible();
  await expect(page.locator("form")).toHaveCount(0);
  await expect(page.getByLabel("Email")).toHaveCount(0);
  await expect(page.getByLabel("Password")).toHaveCount(0);
  await expect(page.getByText(/waitlist/i)).toHaveCount(0);
  const signIn = page.getByRole("link", { name: "Sign in" });
  await expect(signIn.first()).toBeVisible();
  await expect(signIn.first()).toHaveAttribute("href", "/login");
  await shot(page, "signup");

  await page.goto("/login");
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await expect(page.getByLabel("Email")).toBeVisible();
  await expect(page.getByRole("link", { name: "Create account" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Create account" })).toHaveCount(0);
  await shot(page, "login");

  await page.goto("/privacy");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.goto("/terms");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("signed-in nav, budget, retire, settings, and a stock page", async ({ page }, testInfo) => {
  await signedIn(page);
  await page.goto("/budget");
  await expect(page.getByRole("heading", { name: "Budget", exact: true })).toBeVisible();
  await expect(page.getByText("Start with starter envelopes")).toBeVisible();
  await shot(page, `budget-${testInfo.project.name}`);

  if (testInfo.project.name === "desktop") {
    await page.getByRole("button", { name: "Use these envelopes" }).click();
    await expect(page).toHaveURL(/\/budget\/plans\//);
    await expect(page.getByRole("navigation", { name: "Budget sections" })).toBeVisible();
    for (const tab of ["Accounts", "Transactions", "Payee rules", "Reports"]) {
      await page.getByRole("button", { name: tab, exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`/budget/plans/.+/${tab === "Payee rules" ? "payee-rules" : tab.toLowerCase()}`));
    }
    await shot(page, "budget-reports");
  }

  await page.getByRole("link", { name: "Invest", exact: true }).first().click();
  await expect(page).toHaveURL(/\/invest$/);
  await expect(page.getByRole("heading", { name: "Invest", exact: true })).toBeVisible();
  const investPages = page.getByRole("navigation", { name: "Invest pages" });
  await investPages.getByRole("link", { name: /Watchlist/ }).click();
  await expect(page).toHaveURL(/\/invest\/watchlist/);
  await page.goto("/invest/watchlist/00000000-0000-4000-8000-00000000e201");
  await expect(page.getByText("Compare companies on this list.")).toBeVisible();
  await expect(
    page.getByText("Colors rank each column across this list: green is better, red is weaker."),
  ).toBeVisible();
  await expect(page.getByText(/YNAB|Simply Wall St/i)).toHaveCount(0);
  if (testInfo.project.name === "desktop") {
    await expect(page.getByRole("button", { name: "Sales growth last year" })).toBeVisible();
    await expect(page.getByText("Sales 1Y", { exact: true })).toBeVisible();
    await expect(page.getByText("P/E", { exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "AAPL" })).toBeVisible();
  } else {
    await expect(page.getByText("Sales growth last year").first()).toBeVisible();
    await expect(page.getByText("AAPL").first()).toBeVisible();
  }
  await shot(page, `invest-watchlist-detail-${testInfo.project.name}`);
  await page.goto("/invest");
  await investPages.getByRole("link", { name: /Portfolio/ }).click();
  await expect(page).toHaveURL(/\/invest\/portfolio/);
  await page.getByRole("navigation", { name: "Portfolio" }).getByRole("link", { name: "Options" }).click();
  await expect(page).toHaveURL(/tab=options/);
  await expect(page.getByRole("heading", { name: "Options", exact: true })).toBeVisible();
  await shot(page, `portfolio-options-${testInfo.project.name}`);

  await page.goto("/invest/discover");
  await expect(page.getByRole("heading", { name: "Discover", exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Energy", exact: true }).click();
  await expect(page).toHaveURL(/theme=energy/);
  await expect(page.getByRole("heading", { name: "Energy", exact: true })).toBeVisible();
  await expect(page.getByText("Largest companies in this theme by market cap").first()).toBeVisible();
  await expect(page.locator("[data-discover-leaders='true']")).toBeVisible();
  await expect(page.getByRole("link", { name: /XOM/ })).toBeVisible();
  const ratingHeader = page.getByRole("columnheader", { name: "Rating" });
  if (await ratingHeader.count()) {
    await expect(ratingHeader).toBeVisible();
    await expect(page.locator("[data-discover-leaders='true']").getByText("—")).toHaveCount(0);
  }
  const groups = page.locator("[data-discover-groups]");
  await expect(groups).toBeVisible();
  const groupsBox = await groups.boundingBox();
  expect(groupsBox?.x ?? 0).toBeGreaterThanOrEqual(0);
  expect((groupsBox?.x ?? 0) + (groupsBox?.width ?? 0)).toBeLessThanOrEqual(
    page.viewportSize()?.width ?? 1280,
  );
  const funds = groups.getByRole("tab", { name: "Funds" });
  await funds.scrollIntoViewIfNeeded();
  await expect(funds).toBeInViewport();
  const regions = groups.getByRole("tab", { name: "Regions & Styles" });
  await regions.scrollIntoViewIfNeeded();
  await expect(regions).toBeInViewport();
  const filter = page.getByLabel("Filter categories");
  await expect(filter).toBeVisible();
  await filter.fill("Gold");
  await expect(page.getByRole("link", { name: "Gold & Precious Metals" })).toBeVisible();
  await page.getByRole("link", { name: "Gold & Precious Metals" }).click();
  await expect(page).toHaveURL(/theme=gold-precious-metals/);
  await expect(page.getByRole("heading", { name: "Gold & Precious Metals", exact: true })).toBeVisible();
  await filter.fill("");
  await page.goto("/invest/discover?theme=energy");
  await expect(page.getByRole("heading", { name: "Energy", exact: true })).toBeVisible();
  const tools = page.getByRole("navigation", { name: "Invest tools" });
  const portfolio = tools.getByRole("link", { name: "Portfolio" });
  await portfolio.scrollIntoViewIfNeeded();
  await expect(portfolio).toBeInViewport();
  await shot(page, `discover-energy-${testInfo.project.name}`);

  const search = page.getByRole("combobox", { name: "Search a public stock by name or ticker" });
  await search.fill("NVDA");
  await page.getByRole("option", { name: /NVDA/ }).click();
  await expect(page).toHaveURL(/\/analysis\/NVDA$/);
  await expect(page.getByRole("heading", { name: "NVIDIA Corporation" })).toBeVisible();
  const nvdaChange = page.locator("[data-day-change]");
  await expect(nvdaChange).toContainText("+0.66%");
  await expect(nvdaChange).not.toContainText("66.0%");
  await page.getByRole("tab", { name: "Past" }).click();
  await expect(page.locator("[data-ticker-tab='past']")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Score", exact: true })).toHaveCount(0);
  await expect(page.getByText("A large Score is not a buy.")).toHaveCount(0);
  await expect(page.locator("[data-past-summary]")).toBeVisible();
  await expect(page.getByText("Revenue CAGR 5y")).toBeVisible();
  await expect(page.getByText(/EPS CAGR \d+y/).first()).toBeVisible();
  await expect(page.getByText("Best year · revenue growth")).toBeVisible();
  await expect(page.locator("[data-past-chart-header='revenue']").first()).toBeVisible();
  await expect(page.locator("[data-past-chart-header='revenue']").first()).toContainText("Revenue");
  await expect(page.locator("[data-past-chart-header='fcfMargin']")).toContainText("FCF margin");
  await expect(page.locator("[data-past-chart='revenue'] svg").first()).toBeVisible();
  await expect(page.getByRole("region", { name: "NVDA price" }).locator("svg")).toBeVisible();
  await shot(page, `discover-nvda-${testInfo.project.name}`);
  await shot(page, `invest-watchlist-${testInfo.project.name}`);

  await page.goto("/retire");
  await expect(page.getByRole("heading", { name: "Retire", exact: true })).toBeVisible();
  await expect(page.getByText(/Educational illustration only/)).toBeVisible();
  await expect(page.getByText(/\bFreedom\b/)).toHaveCount(0);
  await expect(page.locator("[data-retire-hero]")).toBeVisible();
  await expect(page.getByText("Assumptions", { exact: true })).toHaveCount(0);
  await shot(page, `retire-${testInfo.project.name}`);

  await page.goto("/retire/plans/00000000-0000-4000-8000-00000000e301");
  await expect(page.getByText("Sample Retire plan").first()).toBeVisible();
  await expect(page.locator("[data-retire-hero]")).toBeVisible();
  await expect(page.getByText(/Target \$/)).toBeVisible();
  await expect(page.getByText(/short of the target|ahead of the target/)).toBeVisible();
  await expect(page.getByText("Assumptions", { exact: true })).toHaveCount(0);
  await expect(page.getByText("Generic tax parameters, not your income or a retire date.")).toHaveCount(0);
  await expect(page.getByLabel("Meltdown target income, per person")).toHaveCount(0);
  await expect(page.getByText(/\bFreedom\b/)).toHaveCount(0);
  await expect(page.getByText(/leftover/i)).toHaveCount(0);
  await shot(page, `retire-plan-${testInfo.project.name}`);

  await page.goto("/settings");
  await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible();

  await page.goto("/analysis/aapl");
  await expect(page.getByRole("heading", { name: "Apple Inc." })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Unknown" })).toHaveCount(0);
  await page.getByRole("tab", { name: "Past" }).click();
  await expect(page.locator("[data-past-summary]")).toBeVisible();
  await expect(page.locator("[data-past-chart-header='revenue']").first()).toContainText("Revenue");
  await expect(page.locator("[data-past-chart-header='epsDiluted']").first()).toContainText("Diluted EPS");
  await expect(page.locator("[data-past-chart='grossMargin'] svg")).toBeVisible();
  const price = page.getByRole("region", { name: "AAPL price" });
  await expect(price.locator("svg")).toBeVisible();
  await expect(price.getByRole("tab", { name: "1Y" })).toHaveAttribute("aria-selected", "true");
  await expect(price.locator("[data-price-period-delta='true']")).toBeVisible();
  await price.getByRole("tab", { name: "1M" }).click();
  await expect(price.getByRole("tab", { name: "1M" })).toHaveAttribute("aria-selected", "true");
  await expect(price.locator("svg")).toBeVisible();
  await price.getByRole("tab", { name: "1D" }).click();
  await expect(price.getByRole("tab", { name: "1D" })).toHaveAttribute("aria-selected", "true");
  await expect(price.getByText("Latest session")).toBeVisible();
  await expect(price.locator("svg")).toBeVisible();
  await price.getByRole("tab", { name: "1Y" }).click();
  await expect(price.getByText("Price history unavailable")).toHaveCount(0);
  await expect(page.getByText("NO FMP PRICE HISTORY")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Score", exact: true })).toHaveCount(0);
  await expect(page.getByText("A large Score is not a buy.")).toHaveCount(0);
  await expect(page.getByText(/inputs ·/i)).toHaveCount(0);
  await expect(page.getByText("InvestSalsa Summary")).toBeVisible();
  await expect(page.locator("[data-forecast-card='1']")).toBeVisible();
  await expect(page.getByText("Price target", { exact: true })).toBeVisible();
  await expect(page.getByText("Analyst rating", { exact: true })).toBeVisible();
  await expect(
    page.getByText("Street consensus is not part of the InvestSalsa score."),
  ).toHaveCount(0);
  await expect(page.locator("[data-forecast-chart='1'] svg")).toBeVisible();
  await expect(page.getByRole("tab", { name: "Past" })).toBeVisible();
  await expect(page.getByRole("tab", { name: "Now" })).toBeVisible();
  await expect(page.getByRole("tab", { name: "Future" })).toBeVisible();
  await expect(page.locator("[data-ticker-tab='past']")).toBeVisible();
  await shot(page, `stock-aapl-${testInfo.project.name}`);

  if (testInfo.project.name === "desktop") {
    await page.goto("/analysis/SHOP.TO");
    await expect(page.getByRole("heading", { name: "Shopify Inc." })).toBeVisible();
    await expect(page.getByRole("region", { name: "SHOP.TO price" }).locator("svg")).toBeVisible();
    await shot(page, "stock-shop-to");

    await page.goto("/analysis/SPY");
    await expect(page.getByRole("heading", { name: "SPDR S&P 500 ETF Trust" })).toBeVisible();
    const spyChange = page.locator("[data-day-change]");
    await expect(spyChange).toContainText("+0.66%");
    await expect(spyChange).not.toContainText("66.0%");
    await expect(page.getByText("Company revenue, income, EPS, and margins do not apply.")).toBeVisible();
    await expect(page.getByRole("region", { name: "SPY price" }).locator("svg")).toBeVisible();
    await shot(page, "stock-spy");

    await page.goto("/analysis/NOTAREALTICKER");
    await expect(page.getByRole("heading", { name: "Ticker not found" })).toBeVisible();
    await shot(page, "ticker-not-found");
  }
});
