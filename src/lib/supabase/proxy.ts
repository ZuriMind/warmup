import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { supabaseKey, supabaseUrl } from "@/lib/supabase/env";

const AUTH_PATHS = [
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
];
const PUBLIC_PATHS = ["/api/health"];
const AUTH_CALLBACK_PREFIX = "/auth";

function isAuthPath(pathname: string) {
  return (
    AUTH_PATHS.includes(pathname) ||
    PUBLIC_PATHS.includes(pathname) ||
    pathname.startsWith(AUTH_CALLBACK_PREFIX)
  );
}

function withRefreshedCookies(
  response: NextResponse,
  supabaseResponse: NextResponse,
) {
  for (const cookie of supabaseResponse.headers.getSetCookie()) {
    response.headers.append("set-cookie", cookie);
  }
  return response;
}

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(supabaseUrl(), supabaseKey(), {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          supabaseResponse.cookies.set(name, value, options);
        });
        Object.entries(headers).forEach(([key, value]) => {
          supabaseResponse.headers.set(key, value);
        });
      },
    },
  });

  // Do not run code between createServerClient and getClaims(). It verifies the
  // token and refreshes an expiring session, avoiding random sign-outs.
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  const { pathname, search } = request.nextUrl;

  if (!claims?.sub && !isAuthPath(pathname)) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.search = "";
    loginUrl.searchParams.set("next", `${pathname}${search}`);
    return withRefreshedCookies(
      NextResponse.redirect(loginUrl),
      supabaseResponse,
    );
  }

  if (claims?.sub && (pathname === "/login" || pathname === "/register")) {
    const listsUrl = request.nextUrl.clone();
    listsUrl.pathname = "/lists";
    listsUrl.search = "";
    return withRefreshedCookies(
      NextResponse.redirect(listsUrl),
      supabaseResponse,
    );
  }

  if (pathname === "/" || pathname.startsWith("/lists")) {
    supabaseResponse.headers.set("Cache-Control", "private, no-store");
  }

  return supabaseResponse;
}
