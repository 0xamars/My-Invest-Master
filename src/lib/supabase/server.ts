import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { isE2eTestMode } from "@/lib/e2e/mode";
import { E2E_COOKIE } from "@/lib/e2e/session";
import { e2eSupabase } from "@/lib/e2e/supabase-stub";
import { mergeSessionCookieOptions } from "@/lib/security/cookies";
import type { Database } from "@/types/database";

export async function createClient(): Promise<SupabaseClient<Database>> {
  if (isE2eTestMode()) {
    const cookieStore = await cookies();
    const signedIn = cookieStore.get(E2E_COOKIE)?.value === "1";
    return e2eSupabase(signedIn) as SupabaseClient<Database>;
  }

  const cookieStore = await cookies();

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(
                name,
                value,
                mergeSessionCookieOptions(options, process.env.NODE_ENV === "production"),
              ),
            );
          } catch {
            // Called from a Server Component — safe to ignore when middleware
            // handles session refresh.
          }
        },
      },
    },
  );
}
