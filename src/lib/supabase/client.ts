import { createBrowserClient } from "@supabase/ssr";
import { browserE2eSignedIn } from "@/lib/e2e/browser-signed-in";
import { isE2eTestMode } from "@/lib/e2e/mode";
import { e2eSupabase } from "@/lib/e2e/supabase-stub";
import type { Database } from "@/types/database";

export function createClient() {
  if (isE2eTestMode()) {
    return e2eSupabase(browserE2eSignedIn()) as ReturnType<
      typeof createBrowserClient<Database>
    >;
  }
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
