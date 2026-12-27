import { readFailureMessage } from "@/lib/market-data/display-gate";
import { readAssetSearchApiResults } from "@/lib/ticker/autocomplete";
import type { AssetCatalogItem, AssetType } from "@/types/portfolio";

export async function searchAssetsFromApi(
  query: string,
  type: AssetType,
  signal?: AbortSignal,
): Promise<AssetCatalogItem[]> {
  const params = new URLSearchParams({ q: query, type });
  const response = await fetch(`/api/assets/search?${params.toString()}`, {
    signal,
  });

  if (!response.ok) {
    throw new Error(await readFailureMessage(response, "Failed to search assets"));
  }

  return readAssetSearchApiResults(await response.json());
}

/** Exact symbol if present, otherwise the first cached match. */
export async function lookupAssetFromApi(
  query: string,
  type: AssetType,
  signal?: AbortSignal,
): Promise<AssetCatalogItem | null> {
  const results = await searchAssetsFromApi(query, type, signal);
  const symbol = query.trim().toUpperCase();
  return results.find((item) => item.symbol === symbol) ?? results[0] ?? null;
}
