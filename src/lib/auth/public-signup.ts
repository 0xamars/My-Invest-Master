import { parseEnvFlag } from "@/lib/flags/env";

/**
 * Public signup stays off unless PUBLIC_SIGNUP_ENABLED is exactly `1` or `true`.
 * Unset, `0`, and `false` hide signup. Server-only: client UI reads the value
 * passed from the root layout, because this name is not a NEXT_PUBLIC_ variable.
 * The database trigger still blocks new auth.users rows until it is dropped.
 */
export function isPublicSignupEnabled(
  env: Record<string, string | undefined> = process.env,
): boolean {
  return parseEnvFlag(env.PUBLIC_SIGNUP_ENABLED);
}
