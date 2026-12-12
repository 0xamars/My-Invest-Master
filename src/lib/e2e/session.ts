import type { User } from "@supabase/supabase-js";

/** Cookie Playwright sets for signed-in routes. Absent means signed out. */
export const E2E_COOKIE = "investsalsa_e2e";

export const E2E_USER_EMAIL = "design+test1@investsalsa.com";

export const E2E_USER_ID = "00000000-0000-4000-8000-0000000000e2";

export function e2eAuthUser(): User {
  return {
    id: E2E_USER_ID,
    aud: "authenticated",
    role: "authenticated",
    email: E2E_USER_EMAIL,
    email_confirmed_at: "2026-01-01T00:00:00.000Z",
    phone: "",
    confirmed_at: "2026-01-01T00:00:00.000Z",
    last_sign_in_at: "2026-01-01T00:00:00.000Z",
    app_metadata: {},
    user_metadata: {},
    identities: [],
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
    is_anonymous: false,
  };
}

export function e2eCookieIsSignedIn(header: string | null | undefined): boolean {
  if (!header) return false;
  return header.split(";").some((part) => part.trim() === `${E2E_COOKIE}=1`);
}
