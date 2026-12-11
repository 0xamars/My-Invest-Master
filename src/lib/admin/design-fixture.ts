import { getReadyToAssign } from "@/lib/budget/calculations";
import {
  createEmptyBudgetPlan,
  shiftMonthKey,
  getMonthKey,
  type BudgetPlan,
  type BudgetTransaction,
} from "@/types/budget";
import {
  createEmptyPortfolio,
  type PortfolioHolding,
  type UserPortfolio,
} from "@/types/portfolio";
import {
  createEmptyPlan,
  retirementYearFromAges,
  type RetirementPlan,
} from "@/types/retirement";

/**
 * Fixture for the design test account only.
 * Amounts are placeholders so screens can render.
 * They are not marketing copy and not a person's finances.
 * The Retire year is derived from the sample ages.
 */

export const DESIGN_FIXTURE_EMAIL = "design+test1@investsalsa.com";

const SAMPLE_AGE = 42;
const SAMPLE_RETIREMENT_AGE = 65;
const SAMPLE_SPENDING = 48_000;

type HoldingSeed = {
  symbol: string;
  name: string;
  sector: string;
  quantity: number;
  cost: number;
  price: number;
};

const HOLDINGS: HoldingSeed[] = [
  { symbol: "AAPL", name: "Sample Apple", sector: "Technology", quantity: 12, cost: 180, price: 210 },
  { symbol: "MSFT", name: "Sample Microsoft", sector: "Technology", quantity: 8, cost: 320, price: 340 },
  { symbol: "NVDA", name: "Sample Nvidia", sector: "Technology", quantity: 6, cost: 140, price: 190 },
  { symbol: "JNJ", name: "Sample Johnson", sector: "Health", quantity: 15, cost: 150, price: 155 },
  { symbol: "GOOGL", name: "Sample Alphabet", sector: "Communication", quantity: 5, cost: 140, price: 160 },
  { symbol: "VTI", name: "Sample Total Market", sector: "Fund", quantity: 20, cost: 220, price: 230 },
];

type SpendSeed = { category: string; payee: string; amount: number; assigned: number };

const ENVELOPES: SpendSeed[] = [
  { category: "Rent / Mortgage", payee: "Sample rent", amount: 1400, assigned: 1400 },
  { category: "Utilities", payee: "Sample power", amount: 160, assigned: 180 },
  { category: "Groceries", payee: "Sample market", amount: 410, assigned: 520 },
  { category: "Transport", payee: "Sample transit", amount: 90, assigned: 160 },
  { category: "Dining Out", payee: "Sample cafe", amount: 75, assigned: 140 },
  { category: "Subscriptions", payee: "Sample streaming", amount: 18, assigned: 24 },
];

const PAY = 5_200;

function holding(seed: HoldingSeed, now: Date): PortfolioHolding {
  const stamp = now.toISOString();
  return {
    id: crypto.randomUUID(),
    symbol: seed.symbol,
    name: seed.name,
    type: "custom",
    sector: seed.sector,
    category: seed.sector,
    subCategory: "Sample",
    costPrice: seed.cost,
    quantity: seed.quantity,
    addedAt: stamp,
    manualCurrentPrice: seed.price,
    transactions: [
      {
        id: crypto.randomUUID(),
        type: "buy",
        quantity: seed.quantity,
        pricePerUnit: seed.cost,
        date: stamp.slice(0, 10),
        createdAt: stamp,
      },
    ],
  };
}

function monthTransactions(
  budget: BudgetPlan,
  monthKey: string,
  accountId: string,
  scale: number,
): BudgetTransaction[] {
  const inflow: BudgetTransaction = {
    id: crypto.randomUUID(),
    date: `${monthKey}-01`,
    payee: "Sample pay",
    accountId,
    categoryId: null,
    amount: PAY,
    type: "inflow",
    cleared: "cleared",
    memo: "Sample",
  };
  const outflows = ENVELOPES.map((row) => {
    const category = budget.categories.find((item) => item.name === row.category);
    if (!category) throw new Error(`Missing sample category ${row.category}`);
    return {
      id: crypto.randomUUID(),
      date: `${monthKey}-12`,
      payee: row.payee,
      accountId,
      categoryId: category.id,
      amount: Math.round(row.amount * scale),
      type: "outflow" as const,
      cleared: "cleared" as const,
      memo: "Sample",
      categoryManual: true,
    };
  });
  return [inflow, ...outflows];
}

export function buildDesignFixture(options?: {
  now?: Date;
}): {
  budget: BudgetPlan;
  portfolio: UserPortfolio;
  retire: RetirementPlan;
} {
  const now = options?.now ?? new Date();
  const stamp = now.toISOString();
  const monthKey = getMonthKey(now);
  const months = [shiftMonthKey(monthKey, -2), shiftMonthKey(monthKey, -1), monthKey];

  const budget = createEmptyBudgetPlan("Sample budget");
  const chequingId = crypto.randomUUID();
  budget.accounts = [
    {
      id: chequingId,
      name: "Sample chequing",
      type: "chequing",
      onBudget: true,
      sortOrder: 0,
    },
    {
      id: crypto.randomUUID(),
      name: "Sample savings",
      type: "savings",
      onBudget: true,
      sortOrder: 1,
    },
  ];

  const assignments: Record<string, number> = {};
  for (const row of ENVELOPES) {
    const category = budget.categories.find((item) => item.name === row.category);
    if (!category) throw new Error(`Missing sample category ${row.category}`);
    assignments[category.id] = row.assigned;
  }

  budget.transactions = months.flatMap((key, index) =>
    monthTransactions(budget, key, chequingId, index === 0 ? 0.92 : index === 1 ? 1.05 : 1),
  );
  budget.monthBudgets = Object.fromEntries(
    months.map((key) => [key, { assignments: { ...assignments } }]),
  );
  budget.createdAt = stamp;
  budget.updatedAt = stamp;

  const portfolio = createEmptyPortfolio("Sample portfolio", { isPrimary: true });
  portfolio.holdings = HOLDINGS.map((seed) => holding(seed, now));
  portfolio.createdAt = stamp;
  portfolio.updatedAt = stamp;

  const year = now.getFullYear();
  const retire = createEmptyPlan("Sample Retire plan");
  retire.currentAge = SAMPLE_AGE;
  retire.retirementAge = SAMPLE_RETIREMENT_AGE;
  retire.retirementYear = retirementYearFromAges(
    SAMPLE_AGE,
    SAMPLE_RETIREMENT_AGE,
    year,
  );
  retire.annualLifestyleSpending = SAMPLE_SPENDING;
  retire.assets = [
    {
      id: crypto.randomUUID(),
      symbol: "SAMPLE",
      name: "Sample fund",
      type: "custom",
      unitPrice: 80_000,
      quantity: 1,
      expectedCagr: 0.05,
      accountKind: "tfsa",
      owner: "person1",
      annualContribution: 0,
    },
    {
      id: crypto.randomUUID(),
      symbol: "SAMPLE2",
      name: "Sample registered fund",
      type: "custom",
      unitPrice: 120_000,
      quantity: 1,
      expectedCagr: 0.05,
      accountKind: "rrsp",
      owner: "person1",
      annualContribution: 0,
    },
  ];
  retire.incomeStreams = [];
  retire.spouse = null;
  retire.createdAt = stamp;
  retire.updatedAt = stamp;

  return { budget, portfolio, retire };
}

export function designFixtureHasContent(now = new Date()): boolean {
  const { budget, portfolio, retire } = buildDesignFixture({ now });
  const monthKey = getMonthKey(now);
  return (
    portfolio.holdings.length >= 6 &&
    budget.transactions.length >= 12 &&
    getReadyToAssign(budget, monthKey) > 0 &&
    retire.currentAge === SAMPLE_AGE &&
    retire.annualLifestyleSpending === SAMPLE_SPENDING &&
    retire.retirementYear ===
      retirementYearFromAges(SAMPLE_AGE, SAMPLE_RETIREMENT_AGE, now.getFullYear())
  );
}
