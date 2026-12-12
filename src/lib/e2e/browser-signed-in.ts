import { E2E_COOKIE, e2eCookieIsSignedIn } from "@/lib/e2e/session";

export function browserE2eSignedIn(): boolean {
  if (typeof document === "undefined") return false;
  return e2eCookieIsSignedIn(document.cookie);
}

export { E2E_COOKIE };
