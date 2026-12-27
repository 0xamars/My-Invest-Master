import { NextResponse } from "next/server";
import { fmpDisplayDeniedResponse } from "@/lib/market-data/display-gate-server";
import { searchAssets } from "@/lib/portfolio/search";
import { rateLimitJsonResponse } from "@/lib/security/rate-limit";
import {
  normalizeTickerSearchQuery,
  shapeAssetSearchApiResults,
} from "@/lib/ticker/autocomplete";
import type { AssetType } from "@/types/portfolio";

export async function GET(request: Request) {
  const limited = rateLimitJsonResponse(request, "asset-search", { max: 60 });
  if (limited) return limited;

  const { searchParams } = new URL(request.url);
  const query = normalizeTickerSearchQuery(searchParams.get("q") ?? "");
  const type = (searchParams.get("type") ?? "stock") as AssetType;

  if (!query) {
    return NextResponse.json({ results: [] });
  }

  if (type !== "stock" && type !== "crypto") {
    return NextResponse.json({ error: "Invalid asset type" }, { status: 400 });
  }

  if (type === "stock") {
    const denied = await fmpDisplayDeniedResponse({ results: [] });
    if (denied) return denied;
  }

  try {
    const results = shapeAssetSearchApiResults(await searchAssets(query, type));
    return NextResponse.json({ results });
  } catch (error) {
    console.error("Asset search error:", error);
    return NextResponse.json(
      { error: "Failed to search assets" },
      { status: 500 },
    );
  }
}
