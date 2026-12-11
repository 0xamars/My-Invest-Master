import { NextResponse } from "next/server";
import { isFeatureEnabled } from "@/lib/flags/server";
import { fmpDisplayDeniedResponse } from "@/lib/market-data/display-gate-server";
import { rateLimitJsonResponse } from "@/lib/security/rate-limit";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { loadWatchlistCompare } from "@/lib/watchlist/load-compare";

export const dynamic = "force-dynamic";

const MAX_ITEMS = 40;

function cleanSymbol(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const symbol = value.trim().toUpperCase();
  if (!symbol || symbol.length > 16) return null;
  if (!/^[A-Z0-9.-]+$/.test(symbol)) return null;
  return symbol;
}

function cleanName(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  const name = value.trim();
  if (!name || name.length > 80) return fallback;
  return name;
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
 * Watchlist comparison figures. Quotes are batched. Other datasets are
 * read from the shared warehouse, and `fill` refreshes at most two symbols.
 */
export async function POST(request: Request) {
  const limited = rateLimitJsonResponse(request, "watchlist-compare", {
    max: 60,
  });
  if (limited) return limited;

  const userId = await signedInUserId();
  const enabled = await isFeatureEnabled("home_overview_v2", userId);
  if (!enabled) {
    return NextResponse.json(
      { rows: [], pending: [], disabled: true },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  }

  const denied = await fmpDisplayDeniedResponse({ rows: [], pending: [] });
  if (denied) return denied;

  try {
    const body = (await request.json()) as {
      items?: unknown;
      fill?: unknown;
    };
    const items = Array.isArray(body.items)
      ? body.items
          .map((item) => {
            if (!item || typeof item !== "object") return null;
            const record = item as { symbol?: unknown; name?: unknown; type?: unknown };
            const symbol = cleanSymbol(record.symbol);
            if (!symbol) return null;
            const asset = record.type === "crypto" ? "crypto" : "stock";
            return {
              symbol,
              name: cleanName(record.name, symbol),
              asset,
            } as const;
          })
          .filter((item): item is NonNullable<typeof item> => item != null)
          .slice(0, MAX_ITEMS)
      : [];

    const result = await loadWatchlistCompare({
      items,
      fill: body.fill === true,
    });
    return NextResponse.json(result, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    console.error("Watchlist compare error:", error);
    return NextResponse.json(
      { error: "Could not load comparison figures" },
      { status: 500 },
    );
  }
}
