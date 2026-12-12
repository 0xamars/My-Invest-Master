/**
 * Deterministic Playwright runs. Never on a Vercel production deployment.
 * The client bundle only sees this when NEXT_PUBLIC_E2E_TEST_MODE was set
 * at build time, which CI does for the smoke job and production builds do not.
 */
export function isE2eTestMode(): boolean {
  if (process.env.VERCEL_ENV === "production") return false;
  return (
    process.env.E2E_TEST_MODE === "1" ||
    process.env.NEXT_PUBLIC_E2E_TEST_MODE === "1"
  );
}
