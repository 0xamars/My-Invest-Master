import { RequireAuth } from "@/components/auth/require-auth";
import { SectionHeader } from "@/components/ui/section-header";
import { PillarBackLink } from "@/components/layout/pillar-back-link";
import { AccountSettings } from "@/components/settings/account-settings";
import { DataSettingsCard } from "@/components/settings/data-settings-card";
import { DisplayCurrencyCard } from "@/components/settings/display-currency-card";
import { PlanSettingsCard } from "@/components/settings/plan-settings-card";
import { BUDGET_PATH } from "@/lib/chrome/nav";

export default function SettingsPage() {
  return (
    <RequireAuth
      title="Sign in to open Settings"
      description="Account and plan settings are tied to your sign-in."
    >
      <div className="flex flex-1 flex-col gap-8">
        <div>
          <PillarBackLink href={BUDGET_PATH} label="Back to Budget" />
          <SectionHeader
            className="mt-2"
            heading="h1"
            title="Settings"
            subtitle="Account, display currency, and cloud sync for Budget, Invest, and Retire."
          />
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="lg:col-span-2">
            <AccountSettings />
          </div>
          <DisplayCurrencyCard />
          <PlanSettingsCard />
          <div className="lg:col-span-2">
            <DataSettingsCard />
          </div>
        </div>
      </div>
    </RequireAuth>
  );
}
