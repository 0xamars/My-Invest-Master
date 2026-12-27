import { NextResponse } from "next/server";
import { loadPriceChart } from "@/lib/analysis/price-chart-load";
import {
  DEFAULT_PRICE_CHART_RANGE,
  parsePriceChartRange,
} from "@/lib/analysis/price-chart";
import { fmpDisplayDeniedResponse } from "@/lib/market-data/display-gate-server";
import { rateLimitJsonResponse } from "@/lib/security/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { normalizeTickerSymbol } from "@/lib/ticker/symbol";

export async function GET(request: Request) {
  const limited = rateLimitJsonResponse(request, "analysis-ticker-chart", {
    max: 60,
  });
  if (limited) return limited;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const symbol = normalizeTickerSymbol(searchParams.get("symbol"));
  const range = parsePriceChartRange(
    searchParams.get("range") ?? DEFAULT_PRICE_CHART_RANGE,
  );

  if (!symbol) {
    return NextResponse.json({ error: "Symbol is required" }, { status: 400 });
  }

  const denied = await fmpDisplayDeniedResponse({
    range,
    points: [],
    delta: null,
  });
  if (denied) return denied;

  try {
    const chart = await loadPriceChart(symbol, range);
    const response = NextResponse.json(chart);
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  } catch (error) {
    console.error("Ticker chart error:", error);
    return NextResponse.json(
      { error: "Failed to load price history from Financial Modeling Prep" },
      { status: 500 },
    );
  }
}
