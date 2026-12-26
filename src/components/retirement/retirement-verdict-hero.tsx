import type { ReactNode } from "react";
import Link from "next/link";
import { Wallet } from "lucide-react";
import { EmptyArt } from "@/components/journey/empty-art";
import {
  RetireEmptyState,
  RetirePanel,
  RetireVerdictChip,
} from "@/components/retirement/retire-ui";
import { Button } from "@/components/ui/button";
import type { RetirementDashboard } from "@/lib/retirement/dashboard";
import { retirementInputPrompt } from "@/lib/retirement/inputs";
import {
  formatFreedomDate,
  freedomLeverSentence,
  type FreedomLever,
} from "@/lib/retirement/freedom-path";
import { formatProjectionMoney } from "@/lib/retirement/format";
import { cn } from "@/lib/utils";
import type { DisplayCurrency, FxRates } from "@/types/currency";

export function RetirementVerdictHero({
  dashboard,
  currency,
  rates,
  planName,
  emptyActions,
  href,
  retirementAge,
  retirementYear,
  lever,
  leverSentence,
  assetsLabel = "Plan assets",
  emptyTitle = "Your budget or investments are missing",
  emptyDescription = "Retire uses Ready to Assign plus your investments.",
  currentYear = new Date().getFullYear(),
}: {
  dashboard: RetirementDashboard;
  currency: DisplayCurrency;
  rates: FxRates;
  planName?: string;
  emptyActions?: ReactNode;
  href?: string;
  retirementAge?: number | null;
  retirementYear?: number | null;
  lever?: FreedomLever;
  leverSentence?: string;
  assetsLabel?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  currentYear?: number;
}) {
  const money = (value: number) => formatProjectionMoney(value, currency, rates);
  const inputPrompt = retirementInputPrompt(dashboard.missingInputs);

  if (inputPrompt) {
    return (
      <RetirePanel className="px-5 py-5" data-retire-hero="">
        <RetireEmptyState
          art={<EmptyArt kind="retire" />}
          icon={<Wallet className="size-5" />}
          title={inputPrompt.title}
          description={inputPrompt.description}
          actions={emptyActions}
        />
      </RetirePanel>
    );
  }

  if (dashboard.verdict === "empty") {
    return (
      <RetirePanel data-retire-hero="">
        <div className="px-5 py-5">
          <RetireEmptyState
            art={<EmptyArt kind="retire" />}
            icon={<Wallet className="size-5" />}
            title={emptyTitle}
            description={emptyDescription}
            actions={emptyActions}
          />
        </div>
      </RetirePanel>
    );
  }

  const dateLabel = formatFreedomDate(
    dashboard.freedomYear == null ? null : { year: dashboard.freedomYear },
    currentYear,
  );
  const whenLine =
    dashboard.freedomYear == null
      ? `Not on this path by age ${dashboard.planEndAge}`
      : dashboard.freedomAge != null
        ? `${dateLabel} · age ${dashboard.freedomAge}`
        : dateLabel;
  const gapLine = gapLineFor(dashboard, money);
  const growthLine = growthLineFor(dashboard);
  const leverLine =
    leverSentence ?? (lever ? freedomLeverSentence(lever) : null);
  const targetLine = targetLineFor(
    dashboard,
    money,
    retirementAge,
    retirementYear,
    assetsLabel,
  );

  return (
    <section
      className="budget-panel px-5 py-6 sm:px-6"
      data-retire-hero=""
      aria-label="Retire summary"
    >
      <div className="flex flex-wrap items-center gap-3">
        <RetireVerdictChip verdict={dashboard.verdict} />
        {planName ? (
          <span className="text-xs text-muted-foreground">{planName}</span>
        ) : null}
      </div>
      <p
        className={cn(
          "hero-lead mt-5",
          dashboard.verdict === "behind"
            ? "text-[var(--brand-orange-text)]"
            : "text-[var(--brand-green-text)]",
        )}
      >
        {whenLine}
      </p>
      {gapLine ? (
        <p className="mt-3 max-w-xl text-sm font-medium leading-relaxed">
          {gapLine}
        </p>
      ) : null}
      {growthLine ? (
        <p className="mt-2 max-w-xl text-sm font-medium leading-relaxed">
          {growthLine}
        </p>
      ) : null}
      {leverLine ? (
        <p className="mt-2 max-w-xl text-sm leading-relaxed">{leverLine}</p>
      ) : null}
      {targetLine ? (
        <p className="mt-2 text-sm text-muted-foreground">{targetLine}</p>
      ) : null}
      {href ? (
        <Button className="mt-4" render={<Link href={href} />}>
          Open plan
        </Button>
      ) : null}
    </section>
  );
}

function gapLineFor(
  dashboard: RetirementDashboard,
  money: (value: number) => string,
): string | null {
  if (dashboard.gapToday == null) return null;
  if (dashboard.gapToday < 0) {
    return `${money(Math.abs(dashboard.gapToday))} short of the target, in today's dollars.`;
  }
  return `${money(dashboard.gapToday)} ahead of the target, in today's dollars.`;
}

function growthLineFor(dashboard: RetirementDashboard): string | null {
  if (dashboard.requiredGrowthRate == null) {
    if (dashboard.verdict !== "empty" && (dashboard.targetNestEgg ?? 0) > 0) {
      return "Not reachable by the target age at 40% growth.";
    }
    return null;
  }
  if (dashboard.requiredGrowthRate <= 0) {
    return "The target is already covered at 0% growth.";
  }
  return `Needs ${dashboard.requiredGrowthRate.toFixed(1)}% a year to reach the target by the target age.`;
}

function targetLineFor(
  dashboard: RetirementDashboard,
  money: (value: number) => string,
  retirementAge?: number | null,
  retirementYear?: number | null,
  assetsLabel = "Plan assets",
): string | null {
  if (dashboard.targetNestEgg == null) return null;
  const by =
    retirementAge != null && retirementYear != null
      ? ` by ${retirementAge} (${retirementYear})`
      : retirementAge != null
        ? ` by ${retirementAge}`
        : "";
  const projected =
    dashboard.projectedNestEgg != null
      ? ` · ${money(dashboard.projectedNestEgg)} projected`
      : "";
  const assets =
    dashboard.currentPortfolio > 0
      ? ` · ${assetsLabel} ${money(dashboard.currentPortfolio)}`
      : "";
  return `Target ${money(dashboard.targetNestEgg)}${by}${projected}${assets}`;
}
