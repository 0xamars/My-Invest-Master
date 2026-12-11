import type { DisplayCurrency } from "@/types/currency";
import type { Json } from "@/types/database";

/**
 * Columns a signed-in user may write on user_preferences.
 * `plan` is omitted on purpose: migration 017 revokes insert/update on that column.
 * The keys here are the upsert column list and must stay inside the UPDATE grant.
 */
export function preferencesCloudWrite(input: {
  userId: string;
  displayCurrency: DisplayCurrency;
  updatedAt: string;
}): {
  user_id: string;
  display_currency: DisplayCurrency;
  updated_at: string;
} {
  return {
    user_id: input.userId,
    display_currency: input.displayCurrency,
    updated_at: input.updatedAt,
  };
}

/** Column list for the watchlist toggle upsert. `plan` stays omitted. */
export function watchlistViewCloudWrite(input: {
  userId: string;
  watchlistView: Json;
  updatedAt: string;
}): {
  user_id: string;
  watchlist_view: Json;
  updated_at: string;
} {
  return {
    user_id: input.userId,
    watchlist_view: input.watchlistView,
    updated_at: input.updatedAt,
  };
}
