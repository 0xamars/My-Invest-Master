import { createClient } from "@/lib/supabase/server";

/** Signed-in account for Invest pages. Null when the request has no session. */
export async function readInvestUserId(): Promise<string | null> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    return user?.id ?? null;
  } catch {
    return null;
  }
}
