import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Supabase rotates refresh tokens. A Server Component cannot write the new
 * cookie, so /admin would lose its session after the first refresh. This proxy
 * runs before the admin routes and writes the refreshed cookies to the
 * response. It only performs an auth lookup, never a lead query.
 */
export async function proxy(request: NextRequest) {
  const url = process.env.SUPABASE_URL?.trim();
  const anonKey = process.env.SUPABASE_ANON_KEY?.trim();
  if (!url || !anonKey) return NextResponse.next();

  let response = NextResponse.next({ request });

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  try {
    await supabase.auth.getUser();
  } catch {
    // A network failure should not turn the sign-in page into a 500. The page
    // will redirect if it still has no valid session.
    return NextResponse.next();
  }

  return response;
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
