import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

/** Routes that require a signed-in user. */
const PROTECTED_PREFIXES = ["/dashboard", "/admin"];
/** Routes a signed-in user should not see (they are redirected away). */
const GUEST_ONLY = ["/login", "/register"];

/**
 * Refreshes the Supabase session cookie on every request and performs
 * the FIRST layer of route protection (signed in or not).
 *
 * Role checks (is this user an admin?) happen again on the server inside
 * each admin page/action, and finally in the database through RLS.
 * Defence in depth: no single layer is trusted on its own.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return response; // Not configured yet — let pages show a setup notice.

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  // IMPORTANT: getUser() re-validates the token with Supabase Auth.
  // Do not replace it with getSession(), which trusts the cookie blindly.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;

  if (!user && PROTECTED_PREFIXES.some((p) => pathname.startsWith(p))) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (user && GUEST_ONLY.includes(pathname)) {
    const home = request.nextUrl.clone();
    home.pathname = "/dashboard";
    home.search = "";
    return NextResponse.redirect(home);
  }

  return response;
}
