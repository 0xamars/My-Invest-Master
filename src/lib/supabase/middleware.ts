import { NextResponse, type NextRequest } from "next/server";
import { e2eMiddleware } from "@/lib/e2e/middleware";
import { isE2eTestMode } from "@/lib/e2e/mode";
import { createServerClient } from "@supabase/ssr";
import { grantListedAdminOnSignIn } from "@/lib/admin/is-admin";
import {
  isBypassedJourneyPath,
  shouldRedirectSignedInFromMarketing,
  signedInAuthRedirectPath,
  signedInLandingPath,
} from "@/lib/journey/landing";
import { mergeSessionCookieOptions } from "@/lib/security/cookies";
import { isProtectedRoute } from "@/lib/security/protected-routes";
import {
  LOGIN_PATH,
  SIGNIN_PATH,
  SIGNUP_PATH,
  authNextFromLocation,
} from "@/lib/routes";
import type { Database } from "@/types/database";

function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

function redirectWithSession(
  request: NextRequest,
  sessionResponse: NextResponse,
  pathname: string,
  search = "",
): NextResponse {
  const redirectUrl = request.nextUrl.clone();
  redirectUrl.pathname = pathname;
  redirectUrl.search = search;
  const redirect = NextResponse.redirect(redirectUrl);
  sessionResponse.cookies.getAll().forEach((cookie) => {
    redirect.cookies.set(cookie.name, cookie.value);
  });
  return redirect;
}

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });
  const isHttps = request.nextUrl.protocol === "https:";

  if (isE2eTestMode()) {
    return e2eMiddleware(request);
  }

  if (!isSupabaseConfigured()) {
    return supabaseResponse;
  }

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(
              name,
              value,
              mergeSessionCookieOptions(options, isHttps),
            ),
          );
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user?.email_confirmed_at) {
    try {
      await grantListedAdminOnSignIn(user);
    } catch {
      // Sign-in still proceeds. /admin checks the allowlist again.
    }
  }

  const pathname = request.nextUrl.pathname;
  const signinQuery = request.nextUrl.searchParams.get("signin");

  if (pathname === "/" && signinQuery === "1") {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = LOGIN_PATH;
    redirectUrl.searchParams.delete("signin");
    return NextResponse.redirect(redirectUrl);
  }

  if (pathname === SIGNIN_PATH) {
    if (!user) {
      return redirectWithSession(request, supabaseResponse, LOGIN_PATH);
    }
    return redirectWithSession(
      request,
      supabaseResponse,
      signedInAuthRedirectPath(),
    );
  }

  if (user && (pathname === LOGIN_PATH || pathname === SIGNUP_PATH)) {
    return redirectWithSession(
      request,
      supabaseResponse,
      signedInAuthRedirectPath(),
    );
  }

  if (isProtectedRoute(pathname) && !user) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = LOGIN_PATH;
    redirectUrl.search = "";
    redirectUrl.searchParams.set(
      "next",
      authNextFromLocation(pathname, request.nextUrl.search),
    );
    const redirect = NextResponse.redirect(redirectUrl);
    supabaseResponse.cookies.getAll().forEach((cookie) => {
      redirect.cookies.set(cookie.name, cookie.value);
    });
    return redirect;
  }

  if (
    user &&
    shouldRedirectSignedInFromMarketing({
      signedIn: true,
      pathname,
    })
  ) {
    return redirectWithSession(
      request,
      supabaseResponse,
      signedInLandingPath(),
    );
  }

  if (user && isBypassedJourneyPath(pathname)) {
    return redirectWithSession(
      request,
      supabaseResponse,
      signedInLandingPath(),
    );
  }

  return supabaseResponse;
}

export { isProtectedRoute };
