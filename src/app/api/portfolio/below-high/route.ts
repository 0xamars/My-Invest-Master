import { NextResponse } from "next/server";
import { isFeatureEnabled } from "@/lib/flags/server";
import { fmpDisplayDeniedResponse } from "@/lib/market-data/display-gate-server";
import { canonicalDailyFrom } from "@/lib/market-data/fmp/history";
import { toQuoteSymbol } from "@/lib/market-data/fmp/symbols";
import { getCachedOhlcBars } from "@/lib/market-data/warehouse/cached-history";
import {
  highestCloseFromBars,
  historyCoversFullLife,
} from "@/lib/portfolio/below-high";
import { rateLimitJsonResponse } from "@/lib/security/rate-limit";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const MAX_SYMBOLS = 40;

function cleanSymbol(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const symbol = value.trim().toUpperCase();
  if (!symbol || symbol.length > 16) return null;
  if (!/^[A-Z0-9.-]+$/.test(symbol)) return null;
  return symbol;
}

async function signedInUserId(): Promise<string | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    return user?.id ?? null;
  } catch {
    return null;
  }
}

/**
 * Highest close in the cached daily history for stock symbols.
 * Used by the home-overview portfolio table. Crypto and cash are not requested.
 */
export async function POST(request: Request) {
  const limited = rateLimitJsonResponse(request, "below-high", { max: 30 });
  if (limited) return limited;

  const windowStart = canonicalDailyFrom();
  const userId = await signedInUserId();
  const enabled = await isFeatureEnabled("home_overview_v2", userId);
  if (!enabled) {
    return NextResponse.json(
      { windowStart, highs: {} },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  }

  const denied = await fmpDisplayDeniedResponse({ windowStart, highs: {} });
  if (denied) return denied;

  try {
    const body = (await request.json()) as { symbols?: unknown };
    const symbols = Array.isArray(body.symbols)
      ? [...new Set(body.symbols.map(cleanSymbol).filter((symbol): symbol is string => symbol != null))].slice(0, MAX_SYMBOLS)
      : [];

    const highs: Record<string, { highestClose: number; fullHistory: boolean }> = {};
    await Promise.all(
      symbols.map(async (symbol) => {
        const bars = await getCachedOhlcBars(toQuoteSymbol(symbol), "daily");
        const summary = highestCloseFromBars(bars);
        if (!summary) return;
        highs[symbol] = {
          highestClose: summary.highestClose,
          fullHistory: historyCoversFullLife(summary.earliestTime, windowStart),
        };
      }),
    );

    return NextResponse.json(
      { windowStart, highs },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("Below-high fetch error:", error);
    return NextResponse.json(
      { error: "Failed to read price history" },
      { status: 500 },
    );
  }
}
