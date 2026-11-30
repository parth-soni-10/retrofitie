"use server";

import { adminLoginSchema, type AdminLoginState } from "@/lib/admin/schema";
import { SITE } from "@/lib/site";
import {
  getAdminEmail,
  isSupabaseConfigured,
} from "@/lib/supabase/config";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export async function sendAdminLink(
  _previous: AdminLoginState,
  formData: FormData,
): Promise<AdminLoginState> {
  const parsed = adminLoginSchema.safeParse({
    email: formData.get("email") ?? "",
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Enter a valid admin email address.",
    };
  }

  const expected = getAdminEmail();
  if (!isSupabaseConfigured() || !expected) {
    return {
      status: "error",
      message: "Admin sign-in is not configured in this environment.",
    };
  }

  // Do not reveal whether an arbitrary address is the admin address. Only the
  // allowlisted address causes an email to be sent.
  if (parsed.data.email !== expected) {
    return {
      status: "sent",
      message: "If that address is the admin, a sign-in link is on its way.",
    };
  }

  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return {
      status: "error",
      message: "Admin sign-in is not configured in this environment.",
    };
  }

  const redirectTo = new URL("/admin/auth/callback", SITE.url).toString();
  const { error } = await supabase.auth.signInWithOtp({
    email: expected,
    options: { emailRedirectTo: redirectTo, shouldCreateUser: true },
  });

  if (error) {
    console.error("Could not send admin sign-in link", error.name);
    return {
      status: "error",
      message: "The sign-in link could not be sent. Try again in a moment.",
    };
  }

  return {
    status: "sent",
    message: "Check the admin inbox for a sign-in link.",
  };
}
