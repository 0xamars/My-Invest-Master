import { NextResponse } from "next/server";
import { fetchFxRates } from "@/lib/portfolio/prices/fx";
import { rateLimitJsonResponse } from "@/lib/security/rate-limit";
import { DEFAULT_FX_RATES, type FxRates } from "@/types/currency";

const FX_CACHE_MS = 60 * 60 * 1000;
let cachedRates: { at: number; rates: FxRates } | null = null;

function jsonRates(rates: FxRates, maxAge: number) {
  return NextResponse.json(rates, {
    headers: { "Cache-Control": `private, max-age=${maxAge}` },
  });
}

export async function GET(request: Request) {
  const limited = rateLimitJsonResponse(request, "fx", { max: 180 });
  if (limited) {
    if (cachedRates && Date.now() - cachedRates.at < FX_CACHE_MS) {
      return jsonRates(cachedRates.rates, 300);
    }
    return jsonRates(DEFAULT_FX_RATES, 30);
  }

  try {
    const rates = await fetchFxRates();
    cachedRates = { at: Date.now(), rates };
    return jsonRates(rates, 300);
  } catch (error) {
    console.error("FX rate error:", error);
    if (cachedRates) return jsonRates(cachedRates.rates, 60);
    return jsonRates(DEFAULT_FX_RATES, 30);
  }
}
