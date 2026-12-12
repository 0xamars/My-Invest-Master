import { isE2eTestMode } from "@/lib/e2e/mode";

export function isSupabaseConfigured(): boolean {
  if (isE2eTestMode()) return true;
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}
