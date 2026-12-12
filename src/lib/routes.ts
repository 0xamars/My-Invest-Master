/** Public marketing homepage (signed-out logo always returns here). */
export const MARKETING_HOME_PATH = "/";

/** Signed-in Home / hub. Not a fourth nav pillar. */
export const APP_HOME_PATH = "/home";

/** First-run / edit Money Profile wizard. */
export const MONEY_PROFILE_PATH = "/money-profile";

export const LOGIN_PATH = "/login";
export const SIGNUP_PATH = "/signup";
export const SIGNIN_PATH = "/signin";
export const AUTH_CALLBACK_PATH = "/auth/callback";
export const AUTH_RESET_PATH = "/auth/reset";
export const TERMS_PATH = "/terms";
export const PRIVACY_PATH = "/privacy";
export const PRICING_PATH = "/pricing";

/**
 * Relative path the auth callback / login `next` query may land on.
 * Keeps a same-origin query (`/invest/discover?theme=ai`). Drops anything
 * that could leave this site.
 */
export function safeAuthNextPath(raw: string | null | undefined): string {
  if (!raw) return APP_HOME_PATH;
  const value = raw.trim();
  if (!value) return APP_HOME_PATH;
  if (!value.startsWith("/") || value.startsWith("//")) return APP_HOME_PATH;
  if (value.includes("\\") || value.includes("://") || value.includes("\0")) {
    return APP_HOME_PATH;
  }
  const hash = value.indexOf("#");
  const pathAndQuery = hash === -1 ? value : value.slice(0, hash);
  const queryAt = pathAndQuery.indexOf("?");
  const path = queryAt === -1 ? pathAndQuery : pathAndQuery.slice(0, queryAt);
  const query = queryAt === -1 ? "" : pathAndQuery.slice(queryAt);
  if (!/^\/(?:[A-Za-z0-9\-._~/@%]*)?$/.test(path)) return APP_HOME_PATH;
  if (query && !/^\?[A-Za-z0-9\-._~%!$&'()*+,;=:@/?]*$/.test(query)) {
    return APP_HOME_PATH;
  }
  return `${path}${query}`;
}

/** Path plus query for the login `next` parameter. */
export function authNextFromLocation(pathname: string, search: string): string {
  const query = search && search !== "?" ? search : "";
  return safeAuthNextPath(`${pathname}${query}`);
}
