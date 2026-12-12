import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { after } from "next/server";
import { RequireAuth } from "@/components/auth/require-auth";
import { TickerLookup } from "@/components/ticker/ticker-lookup";
import { TickerReadScreen } from "@/components/ticker/ticker-read-screen";
import { isE2eTestMode } from "@/lib/e2e/mode";
import { isFmpConfigured } from "@/lib/market-data/config";
import { FMP_DISPLAY_UNAVAILABLE } from "@/lib/market-data/display-gate";
import { isFmpDisplayAllowed } from "@/lib/market-data/display-gate-server";
import { readInvestUserId } from "@/lib/invest/session";
import { getTickerSnapshot } from "@/lib/ticker/get-snapshot";
import { normalizeTickerSymbol } from "@/lib/ticker/symbol";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ symbol: string }>;
}): Promise<Metadata> {
  const { symbol: raw } = await params;
  const symbol = normalizeTickerSymbol(raw);
  return {
    title: symbol ? `${symbol} · Invest` : "Ticker · Invest",
  };
}

export default async function AnalysisTickerPage({
  params,
}: {
  params: Promise<{ symbol: string }>;
}) {
  const { symbol: raw } = await params;
  const symbol = normalizeTickerSymbol(raw);

  if (!symbol) notFound();

  if (!(await isFmpDisplayAllowed())) {
    return (
      <RequireAuth
        title="Sign in to open a ticker"
        description="Public-stock reads are tied to your account."
      >
        <p className="text-sm text-muted-foreground">{FMP_DISPLAY_UNAVAILABLE}</p>
      </RequireAuth>
    );
  }

  const userId = await readInvestUserId();
  if (!userId) {
    return (
      <RequireAuth
        title="Sign in to open a ticker"
        description="Public-stock reads are tied to your account."
      >
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Enter a public ticker to open a Financial Modeling Prep read.
          </p>
          <TickerLookup />
        </div>
      </RequireAuth>
    );
  }

  const snapshot = await getTickerSnapshot(symbol);
  if (!snapshot.found) {
    if (!isFmpConfigured() && !isE2eTestMode()) {
      return (
        <RequireAuth
          title="Sign in to open a ticker"
          description="Public-stock reads are tied to your account."
        >
          <p className="text-sm text-muted-foreground">
            Market data is not configured, so {symbol} cannot be loaded.
          </p>
        </RequireAuth>
      );
    }
    notFound();
  }

  if (snapshot.cache.status === "stale") {
    try {
      after(() => {
        void getTickerSnapshot(symbol, { force: true }).catch(() => undefined);
      });
    } catch {
      // Request context without after() — the next get() will refresh.
    }
  }

  return (
    <RequireAuth
      title="Sign in to open a ticker"
      description="Public-stock reads are tied to your account."
    >
      <TickerReadScreen symbol={symbol} initial={snapshot} />
    </RequireAuth>
  );
}
