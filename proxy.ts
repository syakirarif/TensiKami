import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";
import type { Database } from "@/lib/database.types";
import { safeNext } from "@/lib/auth";
import { requireEnv } from "@/lib/env";
import { sessionCookieOptions } from "@/lib/supabase/server";

// Reachable without a session. /keluar signs out on its own and must work with an expired session.
// /offline passes here only for its CSP; the service worker stores it with that header.
const PUBLIC_PATHS = ["/login", "/keluar", "/offline"];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function contentSecurityPolicy(nonce: string) {
  // React needs eval only in development for its error overlay.
  const devEval =
    process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : "";
  return [
    `script-src 'nonce-${nonce}' 'strict-dynamic' 'report-sample'${devEval}`,
    "object-src 'none'",
    "base-uri 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
  ].join("; ");
}

export async function proxy(request: NextRequest) {
  const nonce = btoa(crypto.randomUUID());
  const csp = contentSecurityPolicy(nonce);

  // Rebuilt after Supabase refreshes cookies, so the page renders with the new session.
  const next = () => {
    const headers = new Headers(request.headers);
    headers.set("x-nonce", nonce);
    headers.set("content-security-policy", csp);
    return NextResponse.next({ request: { headers } });
  };
  let response = next();

  const supabase = createServerClient<Database>(
    requireEnv("NEXT_PUBLIC_SUPABASE_URL"),
    requireEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"),
    {
      cookieOptions: sessionCookieOptions,
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          for (const { name, value } of cookiesToSet)
            request.cookies.set(name, value);
          response = next();
          for (const { name, value, options } of cookiesToSet)
            response.cookies.set(name, value, options);
          for (const [key, value] of Object.entries(headers))
            response.headers.set(key, value);
        },
      },
    },
  );

  // D5: getClaims validates the JWT; getSession would trust the cookie as-is.
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims);
  const { pathname, search } = request.nextUrl;

  let redirectTo: URL | null = null;
  if (signedIn && pathname === "/login")
    redirectTo = new URL(
      safeNext(request.nextUrl.searchParams.get("next")),
      request.url,
    );
  // Route handlers under /api answer 401 themselves; a login redirect means nothing to pg_cron or fetch().
  if (
    !signedIn &&
    !PUBLIC_PATHS.includes(pathname) &&
    !pathname.startsWith("/api/")
  ) {
    redirectTo = new URL("/login", request.url);
    redirectTo.searchParams.set("next", pathname + search);
  }

  // PRD §13 US10: a layout is not rendered again on in-app navigation, so the temporary-password
  // check also runs here, on every page and action request. One indexed read by id through RLS.
  // /ganti-password and /keluar stay open so the form can submit and the user can sign out.
  if (
    signedIn &&
    !redirectTo &&
    !PUBLIC_PATHS.includes(pathname) &&
    pathname !== "/ganti-password" &&
    !pathname.startsWith("/api/")
  ) {
    const { data: account } = await supabase
      .from("app_users")
      .select("must_change_password")
      .eq("id", data!.claims.sub)
      .maybeSingle();
    if (account?.must_change_password)
      redirectTo = new URL("/ganti-password", request.url);
  }

  // PRD §10: every page reached with ?p= remembers it as the default for the next app start.
  // The resolver ignores a foreign or deleted id, so a uuid shape check is enough here.
  const p = request.nextUrl.searchParams.get("p");
  if (signedIn && p && UUID.test(p))
    response.cookies.set("last_profile", p, {
      ...sessionCookieOptions,
      path: "/",
      maxAge: 400 * 24 * 60 * 60,
    });

  if (redirectTo) {
    const redirect = NextResponse.redirect(redirectTo);
    for (const cookie of response.cookies.getAll())
      redirect.cookies.set(cookie);
    response = redirect;
  }
  response.headers.set("content-security-policy", csp);
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|icons|fonts|manifest.webmanifest|sw.js|favicon.ico).*)",
  ],
};
