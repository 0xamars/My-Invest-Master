import type { SupabaseClient } from "@supabase/supabase-js";
import { e2eRetirementPlanRows } from "@/lib/e2e/retire-fixtures";
import { e2eAuthUser } from "@/lib/e2e/session";
import { e2eWatchlistPlanRows } from "@/lib/e2e/watchlist-fixtures";

function queryBuilder(table: string, signedIn: boolean) {
  const data =
    signedIn && table === "user_watchlist_plans"
      ? e2eWatchlistPlanRows()
      : signedIn && table === "user_retirement_plans"
        ? e2eRetirementPlanRows()
        : [];
  const result = { data, error: null, count: data.length, status: 200, statusText: "OK" };
  const builder: Record<string, unknown> = {};
  const chain = () => builder;
  for (const method of [
    "select",
    "insert",
    "update",
    "upsert",
    "delete",
    "eq",
    "neq",
    "in",
    "order",
    "limit",
    "gte",
    "lte",
    "is",
    "match",
    "filter",
    "range",
    "contains",
    "or",
    "not",
  ]) {
    builder[method] = chain;
  }
  builder.maybeSingle = async () => ({ data: null, error: null });
  builder.single = async () => ({ data: { version: 1 }, error: null });
  builder.then = (
    resolve: (value: typeof result) => unknown,
    reject?: (reason: unknown) => unknown,
  ) => Promise.resolve(result).then(resolve, reject);
  return builder;
}

/** In-memory Supabase stand-in. No network, no real account rows. */
export function e2eSupabase(signedIn: boolean): SupabaseClient {
  const user = signedIn ? e2eAuthUser() : null;
  return {
    auth: {
      getUser: async () => ({ data: { user }, error: null }),
      getSession: async () => ({
        data: {
          session: user
            ? { user, access_token: "e2e", refresh_token: "e2e", expires_in: 3600, token_type: "bearer" }
            : null,
        },
        error: null,
      }),
      onAuthStateChange: () => ({
        data: { subscription: { id: "e2e", unsubscribe: () => undefined } },
      }),
      signInWithPassword: async () => ({
        data: { user: e2eAuthUser(), session: null },
        error: null,
      }),
      signUp: async () => ({
        data: { user: null, session: null },
        error: null,
      }),
      signOut: async () => ({ error: null }),
      resetPasswordForEmail: async () => ({ data: {}, error: null }),
      updateUser: async () => ({ data: { user: e2eAuthUser() }, error: null }),
      exchangeCodeForSession: async () => ({
        data: { user: e2eAuthUser(), session: null },
        error: null,
      }),
    },
    from: (table: string) => queryBuilder(table, signedIn),
    rpc: async () => ({ data: null, error: null }),
  } as unknown as SupabaseClient;
}
