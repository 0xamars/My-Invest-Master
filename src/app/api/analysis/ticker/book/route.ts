import { after } from "next/server";
import { NextResponse } from "next/server";
import { quoteFromSnapshot, type BookTickerQuote } from "@/lib/ticker/book";
import {
  getTickerSnapshot,
  peekTickerSnapshot,
} from "@/lib/ticker/get-snapshot";
import { normalizeTickerSymbol } from "@/lib/ticker/symbol";
import { fmpDisplayDeniedResponse } from "@/lib/market-data/display-gate-server";
import { rateLimitJsonResponse } from "@/lib/security/rate-limit";
import { createClient } from "@/lib/supabase/server";

const MAX_SYMBOLS = 24;

export async function GET(request: Request) {
  const limited = rateLimitJsonResponse(request, "analysis-ticker-book", {
    max: 40,
  });
  if (limited) return limited;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  const denied = await fmpDisplayDeniedResponse({ quotes: [] });
  if (denied) return denied;

  const { searchParams } = new URL(request.url);
  const symbols = (searchParams.get("symbols") ?? "")
    .split(",")
    .map((item) => normalizeTickerSymbol(item))
    .filter((item): item is string => Boolean(item))
    .slice(0, MAX_SYMBOLS);

  const unique = [...new Set(symbols)];
  const quotes: BookTickerQuote[] = [];
  const stale: string[] = [];

  const loaded = await Promise.all(
    unique.map(async (symbol) => {
      const peeked = await peekTickerSnapshot(symbol);
      if (peeked?.cache.status === "stale") stale.push(symbol);
      if (peeked?.found) return peeked;
      return getTickerSnapshot(symbol);
    }),
  );

  for (const snapshot of loaded) {
    quotes.push(
      quoteFromSnapshot(
        snapshot.symbol,
        snapshot.found ? snapshot : null,
        snapshot.found ? snapshot.cache.status : "miss",
      ),
    );
  }

  if (stale.length) {
    try {
      after(() => {
        for (const symbol of stale) {
          void getTickerSnapshot(symbol).catch(() => undefined);
        }
      });
    } catch {
      // Request context without after() — next ticker open will refresh.
    }
  }

  return NextResponse.json({ quotes });
}
