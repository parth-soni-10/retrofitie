import "server-only";

import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { getAdminEmail, getSupabaseConfig } from "./config";

/**
 * A user-scoped client for Supabase Auth. The session is read from the Next
 * cookie jar. Cookie writes are allowed in actions and route handlers; in a
 * Server Component the write throws, which is harmless because there is no
 * response to attach it to there.
 */
export async function getSupabaseServerClient(): Promise<SupabaseClient | null> {
  const env = getSupabaseConfig();
  if (!env) return null;

  const cookieStore = await cookies();

  return createServerClient(env.url, env.anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Called from a Server Component. The auth proxy or route handler
          // is responsible for refreshing the cookie on the next write.
        }
      },
    },
  });
}

/**
 * Service-role client. It bypasses RLS, so it must never leave the server.
 * Returns null when Phase 4 is not configured instead of throwing during
 * rendering.
 */
export function getSupabaseAdminClient(): SupabaseClient | null {
  const env = getSupabaseConfig();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!env || !serviceKey) return null;

  return createClient(env.url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
  });
}

export type AdminSession = {
  id: string;
  email: string;
};

/**
 * Authentication and authorization for /admin. Auth proves the mailbox; the
 * ADMIN_EMAIL allowlist decides whether that mailbox may see leads.
 */
export async function getAdminSession(): Promise<AdminSession | null> {
  const adminEmail = getAdminEmail();
  if (!adminEmail) return null;

  const supabase = await getSupabaseServerClient();
  if (!supabase) return null;

  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user?.email) return null;
  if (data.user.email.toLowerCase() !== adminEmail) return null;

  return { id: data.user.id, email: data.user.email };
}
