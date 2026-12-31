import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabasePublicConfig, getSafeRedirectPath } from "@/lib/supabase/config";

const protectedPaths = [
  "/account", "/dashboard", "/playground", "/assignments", "/bug-reports",
  "/test-cases", "/qa-lead", "/leaderboard", "/portfolio", "/profile", "/settings",
];
const authEntryPaths = ["/login", "/register", "/forgot-password"];

function isAtOrBelow(pathname: string, basePath: string) {
  return pathname === basePath || pathname.startsWith(`${basePath}/`);
}

export async function proxy(request: NextRequest) {
  const config = getSupabasePublicConfig();
  if (!config) return NextResponse.next({ request });

  let response = NextResponse.next({ request });
  const supabase = createServerClient(config.url, config.publishableKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const { data: claimsData } = await supabase.auth.getClaims();
  const claims = claimsData?.claims;
  const pathname = request.nextUrl.pathname;
  const requiresAuth = protectedPaths.some((path) => isAtOrBelow(pathname, path));
  const isAuthEntry = authEntryPaths.includes(pathname);

  if (requiresAuth && !claims?.sub) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.search = "";
    loginUrl.searchParams.set("next", `${pathname}${request.nextUrl.search}`);
    return copyAuthResponse(response, NextResponse.redirect(loginUrl));
  }

  if (isAuthEntry && claims?.sub) {
    const destination = new URL(
      getSafeRedirectPath(request.nextUrl.searchParams.get("next")),
      request.nextUrl.origin,
    );
    const destinationUrl = request.nextUrl.clone();
    destinationUrl.pathname = destination.pathname;
    destinationUrl.search = destination.search;
    return copyAuthResponse(response, NextResponse.redirect(destinationUrl));
  }

  return response;
}

function copyAuthResponse(source: NextResponse, target: NextResponse) {
  source.cookies.getAll().forEach(({ name, value, ...options }) => target.cookies.set(name, value, options));
  for (const header of ["cache-control", "expires", "pragma"]) {
    const value = source.headers.get(header);
    if (value) target.headers.set(header, value);
  }
  return target;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
