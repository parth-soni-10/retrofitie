import { NextResponse, type NextRequest } from "next/server";
import { getAdminEmail, isSupabaseConfigured } from "@/lib/supabase/config";
import { getSupabaseServerClient } from "@/lib/supabase/server";

function redirectTo(request: NextRequest, path: string) {
  return NextResponse.redirect(new URL(path, request.url));
}

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const errorDescription = request.nextUrl.searchParams.get("error");

  if (errorDescription) {
    return redirectTo(request, "/admin/login?error=link");
  }

  if (!code || !isSupabaseConfigured() || !getAdminEmail()) {
    return redirectTo(request, "/admin/login?error=config");
  }

  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return redirectTo(request, "/admin/login?error=config");
  }

  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return redirectTo(request, "/admin/login?error=link");
  }

  const adminEmail = getAdminEmail();
  const userEmail = data.user?.email ?? data.session?.user.email;

  if (
    !userEmail ||
    !adminEmail ||
    userEmail.toLowerCase() !== adminEmail
  ) {
    await supabase.auth.signOut();
    return redirectTo(request, "/admin/login?error=unauthorized");
  }

  return redirectTo(request, "/admin");
}
