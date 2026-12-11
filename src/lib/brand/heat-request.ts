import { cache } from "react";
import { heatDataBrand, type HeatBrand } from "@/lib/brand/heat";
import { isFeatureEnabled } from "@/lib/flags/server";
import { readInvestUserId } from "@/lib/invest/session";

/** Same flag as the home overview. One read per request. */
export const heatBrandEnabled = cache(async (): Promise<boolean> => {
  const userId = await readInvestUserId();
  return isFeatureEnabled("home_overview_v2", userId);
});

export async function heatBrandAttribute(): Promise<HeatBrand | undefined> {
  return heatDataBrand(await heatBrandEnabled());
}
