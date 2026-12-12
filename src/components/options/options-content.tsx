"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AlertCircle, Layers, RefreshCw } from "lucide-react";
import { OptionsConfirmGate } from "@/components/journey/options-confirm-gate";
import { Button } from "@/components/ui/button";
import { StatCard } from "@/components/ui/stat-card";
import {
  AddOptionsTransactionButton,
  OptionsTransactionDialog,
} from "@/components/options/add-options-transaction-dialog";
import { DeleteOptionsDialog } from "@/components/options/delete-options-dialog";
import { OptionsTable } from "@/components/options/options-table";
import { CurrencyToggle } from "@/components/portfolio/currency-toggle";
import { PillarBackLink } from "@/components/layout/pillar-back-link";
import { RetirePageHeader, RetirePanel } from "@/components/retirement/retire-ui";
import { INVEST_PATH, investPortfolioPath } from "@/lib/chrome/nav";
import { useDisplayCurrency } from "@/hooks/use-display-currency";
import { useMoneyProfile } from "@/hooks/use-money-profile";
import { confirmOptionsUse, optionsIsGated } from "@/lib/journey/locks";
import { useEnrichedPortfolio } from "@/hooks/use-enriched-portfolio";
import { useFxRate } from "@/hooks/use-fx-rate";
import { useOptionsPrices } from "@/hooks/use-options-prices";
import { useOptionsStorage } from "@/hooks/use-options-storage";
import {
  netPremiumPercentOfBook,
  upcomingOptionExpiries,
} from "@/lib/portfolio/options-risk";
import {
  enrichOptionsPositions,
  finalizeOptionsSummary,
  getOptionsSummary,
} from "@/lib/portfolio/options-calculations";
import {
  formatDisplayMoney,
  formatPercent,
  profitLossClass,
} from "@/lib/portfolio/format";
import { cn } from "@/lib/utils";
import type { OptionStatus, OptionsPositionWithMetrics } from "@/types/options";

export function OptionsContent({ embedded = false }: { embedded?: boolean }) {
  const { profile, saveProfile, isSaving } = useMoneyProfile();
  const [sessionConfirmed, setSessionConfirmed] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingPosition, setDeletingPosition] =
    useState<OptionsPositionWithMetrics | null>(null);

  const { positions, addPosition, updatePosition, removePosition, isLoaded, syncError } =
    useOptionsStorage();
  const primaryBook = useEnrichedPortfolio("primary");
  const { currency, setCurrency, isLoaded: isCurrencyLoaded } =
    useDisplayCurrency();
  const { rates, isLoading: isFxLoading, error: fxError } = useFxRate();
  const {
    prices,
    isLoading,
    isRefreshing,
    loadingSymbols,
    lastUpdated,
    error,
    refetch,
  } = useOptionsPrices(positions);

  const enrichedPositions = useMemo(
    () => enrichOptionsPositions(positions, prices, loadingSymbols),
    [positions, prices, loadingSymbols],
  );

  const activePositions = useMemo(
    () =>
      enrichedPositions.filter((position) => position.displayStatus === "active"),
    [enrichedPositions],
  );

  const historyPositions = useMemo(
    () =>
      enrichedPositions.filter((position) => position.displayStatus !== "active"),
    [enrichedPositions],
  );

  const summary = useMemo(
    () => finalizeOptionsSummary(getOptionsSummary(enrichedPositions)),
    [enrichedPositions],
  );

  const bookValue = primaryBook.totals.currentValue;
  const premiumOfBook = netPremiumPercentOfBook(summary.netPremium, bookValue);
  const nextExpiries = useMemo(
    () => upcomingOptionExpiries(enrichedPositions),
    [enrichedPositions],
  );
  const bookHref = primaryBook.portfolioId
    ? investPortfolioPath(primaryBook.portfolioId)
    : investPortfolioPath();

  const editingPosition = editingId
    ? (positions.find((position) => position.id === editingId) ?? null)
    : null;

  const handleStatusChange = (id: string, status: OptionStatus) => {
    if (status === "expired") return;

    const position = enrichedPositions.find((item) => item.id === id);
    updatePosition(id, {
      status,
      realizedPl:
        status === "closed" || status === "exercised"
          ? (position?.unrealizedPl ?? undefined)
          : null,
    });
  };

  const openAddDialog = () => {
    setEditingId(null);
    setDialogOpen(true);
  };

  const openEditDialog = (position: OptionsPositionWithMetrics) => {
    setEditingId(position.id);
    setDialogOpen(true);
  };

  if (!isLoaded || !isCurrencyLoaded) {
    return (
      <div className="flex flex-1 items-center justify-center py-24">
        <RefreshCw className="size-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const gated = optionsIsGated(profile) && !sessionConfirmed;

  if (gated) {
    return (
      <div className="flex flex-1 flex-col gap-3">
        {embedded ? null : (
          <PillarBackLink href={INVEST_PATH} label="Invest" current="Options" />
        )}
        <OptionsConfirmGate
          isSaving={isSaving}
          onConfirm={async () => {
            if (profile) {
              await saveProfile(confirmOptionsUse(profile));
            }
            setSessionConfirmed(true);
          }}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col gap-3">
      {embedded ? null : (
        <PillarBackLink href={INVEST_PATH} label="Invest" current="Options" />
      )}
      <RetirePageHeader
        title="Options"
        titleAddon={
          <CurrencyToggle
            compact
            currency={currency}
            onChange={setCurrency}
            rates={rates}
            isLoading={isFxLoading}
            error={fxError}
          />
        }
        description={
          isLoading
            ? "Fetching live stock prices…"
            : lastUpdated
              ? `Ledger of calls and puts. Updated ${lastUpdated.toLocaleTimeString()}${isRefreshing ? " · refreshing" : ""}.`
              : "Calls and puts against your primary portfolio."
        }
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              className="size-10 rounded-[var(--radius)] border-border bg-muted"
              onClick={() => refetch()}
              disabled={isLoading || positions.length === 0}
              title="Refresh prices"
            >
              <RefreshCw
                className={cn("size-4", isRefreshing && "animate-spin")}
              />
            </Button>
            <AddOptionsTransactionButton onClick={openAddDialog} />
          </div>
        }
      />

      {enrichedPositions.length > 0 ? (
        <RetirePanel className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
          <div className="flex min-w-0 items-start gap-2">
            <Layers className="mt-0.5 size-4 shrink-0 text-primary" />
            <div>
              <p className="text-sm">
                <span className="font-medium">Vs primary portfolio</span>
                <span className="text-muted-foreground">
                  {" "}
                  · net premium {summary.netPremium >= 0 ? "+" : "−"}
                  {formatDisplayMoney(Math.abs(summary.netPremium), currency, rates)}
                  {premiumOfBook != null
                    ? ` (${formatPercent(premiumOfBook)} of portfolio)`
                    : primaryBook.portfolioId
                      ? " (portfolio has no priced value yet)"
                      : " (no primary portfolio yet)"}
                </span>
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {nextExpiries.length > 0
                  ? `Next expir${nextExpiries.length === 1 ? "y" : "ies"}: ${nextExpiries
                      .map((item) =>
                        item.dte != null
                          ? `${item.ticker} ${item.expiryDate} (${item.dte}d)`
                          : `${item.ticker} ${item.expiryDate}`,
                      )
                      .join(" · ")}`
                  : "No upcoming expiry dates on active contracts."}
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs"
            render={<Link href={bookHref} />}
          >
            Open portfolio
          </Button>
        </RetirePanel>
      ) : null}

      {(syncError || error || fxError) && (
        <div className="flex items-center gap-3 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-3.5 text-sm text-destructive">
          <AlertCircle className="size-4 shrink-0" />
          {syncError ?? error ?? fxError}
        </div>
      )}

      {enrichedPositions.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard
            label={`Total premium paid · ${currency}`}
            value={formatDisplayMoney(summary.premiumPaid, currency, rates)}
            valueClassName="text-muted-foreground"
          />
          <StatCard
            label={`Total premium received · ${currency}`}
            value={formatDisplayMoney(summary.premiumReceived, currency, rates)}
            valueClassName="text-emerald-600 dark:text-emerald-400"
          />
          <StatCard
            label={`Net premium · ${currency}`}
            value={`${summary.netPremium >= 0 ? "+" : ""}${formatDisplayMoney(summary.netPremium, currency, rates)}`}
            valueClassName={profitLossClass(summary.netPremium)}
          />
        </div>
      )}

      <div className="flex flex-col gap-6">
        <OptionsTable
          variant="active"
          title="Active Positions"
          positions={activePositions}
          isLoading={isLoading}
          currency={currency}
          rates={rates}
          defaultSort={{ column: "dte", direction: "asc" }}
          onEdit={openEditDialog}
          onStatusChange={handleStatusChange}
          onDelete={setDeletingPosition}
        />

        {historyPositions.length > 0 && (
          <OptionsTable
            variant="history"
            title="Closed & Expired"
            positions={historyPositions}
            currency={currency}
            rates={rates}
            defaultSort={{ column: "expiryDate", direction: "desc" }}
            onEdit={openEditDialog}
            onStatusChange={handleStatusChange}
            onDelete={setDeletingPosition}
          />
        )}
      </div>

      <OptionsTransactionDialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) setEditingId(null);
        }}
        editingPosition={editingPosition}
        onAdd={addPosition}
        onUpdate={updatePosition}
      />

      <DeleteOptionsDialog
        position={deletingPosition}
        open={deletingPosition !== null}
        onOpenChange={(open) => {
          if (!open) setDeletingPosition(null);
        }}
        onConfirm={(id) => removePosition(id)}
      />
    </div>
  );
}
