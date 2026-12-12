import { NextResponse, type NextRequest } from "next/server";
import { E2E_COOKIE } from "@/lib/e2e/session";
import {
  isBypassedJourneyPath,
  shouldRedirectSignedInFromMarketing,
  signedInAuthRedirectPath,
  signedInLandingPath,
} from "@/lib/journey/landing";
import {
  LOGIN_PATH,
  SIGNIN_PATH,
  SIGNUP_PATH,
  authNextFromLocation,
} from "@/lib/routes";
import { isProtectedRoute } from "@/lib/security/protected-routes";

function redirectTo(request: NextRequest, pathname: string, search = ""): NextResponse {
  const redirectUrl = request.nextUrl.clone();
  redirectUrl.pathname = pathname;
  redirectUrl.search = search;
  return NextResponse.redirect(redirectUrl);
}

/** Same gate as the real session middleware, with a cookie instead of Supabase. */
export function e2eMiddleware(request: NextRequest): NextResponse {
  const signedIn = request.cookies.get(E2E_COOKIE)?.value === "1";
  const pathname = request.nextUrl.pathname;
  const signinQuery = request.nextUrl.searchParams.get("signin");

  if (pathname === "/" && signinQuery === "1") {
    return redirectTo(request, LOGIN_PATH);
  }

  if (pathname === SIGNIN_PATH) {
    if (!signedIn) return redirectTo(request, LOGIN_PATH);
    return redirectTo(request, signedInAuthRedirectPath());
  }

  if (signedIn && (pathname === LOGIN_PATH || pathname === SIGNUP_PATH)) {
    return redirectTo(request, signedInAuthRedirectPath());
  }

  if (isProtectedRoute(pathname) && !signedIn) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = LOGIN_PATH;
    redirectUrl.search = "";
    redirectUrl.searchParams.set(
      "next",
      authNextFromLocation(pathname, request.nextUrl.search),
    );
    return NextResponse.redirect(redirectUrl);
  }

  if (
    signedIn &&
    shouldRedirectSignedInFromMarketing({ signedIn: true, pathname })
  ) {
    return redirectTo(request, signedInLandingPath());
  }

  if (signedIn && isBypassedJourneyPath(pathname)) {
    return redirectTo(request, signedInLandingPath());
  }

  return NextResponse.next({ request });
}
