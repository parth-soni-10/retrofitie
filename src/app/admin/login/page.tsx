import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AdminLoginForm } from "@/components/admin/login-form";
import { isAdminLoginConfigured } from "@/lib/supabase/config";
import { getAdminSession } from "@/lib/supabase/server";

export const instant = false;

export const metadata: Metadata = {
  title: "Admin sign in",
  robots: { index: false, follow: false },
};

type AdminLoginPageProps = {
  searchParams: Promise<{ error?: string }>;
};

export default async function AdminLoginPage({
  searchParams,
}: AdminLoginPageProps) {
  // This page reads environment configuration and the session at request time,
  // not at build time. Without this, a build made before the Supabase keys are
  // added would keep showing the setup panel forever.
  await connection();
  const params = await searchParams;

  if (!isAdminLoginConfigured()) {
    return (
      <main className="mx-auto w-full max-w-[760px] px-5 py-16 sm:px-8">
        <p className="label">Admin</p>
        <h1 className="mt-4 text-[2rem] leading-[0.98] text-ink sm:text-[2.6rem]">
          Sign-in is not connected yet.
        </h1>
        <div className="mt-6 border border-line px-5 py-5">
          <p className="text-sm leading-relaxed text-muted">
            Add the Supabase URL, anon key and admin email to the server
            environment, then reload this page.
          </p>
          <p className="mt-3 font-mono text-xs leading-relaxed text-ink">
            SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY,
            ADMIN_EMAIL
          </p>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            Apply the migration in{" "}
            <code className="font-mono text-xs">
              supabase/migrations/20261130000000_phase4_quotes.sql
            </code>{" "}
            before using the inbox.
          </p>
        </div>
        <Link href="/" className="label mt-8 inline-block underline">
          Back to RetrofitIE
        </Link>
      </main>
    );
  }

  const session = await getAdminSession();
  if (session) redirect("/admin");

  const errorMessage =
    params.error === "unauthorized"
      ? "That email is not the admin address. Only the configured admin can sign in."
      : params.error === "link"
        ? "That sign-in link is invalid or has expired. Send a new one."
        : params.error === "config"
          ? "Admin sign-in is not configured in this environment."
          : null;

  return (
    <main className="mx-auto w-full max-w-[760px] px-5 py-16 sm:px-8">
      <p className="label">Admin</p>
      <h1 className="mt-4 max-w-[18ch] text-[2rem] leading-[0.98] text-ink sm:text-[2.6rem]">
        Sign in to the quote inbox.
      </h1>
      <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted">
        This page sends a one-time link to the configured admin email. There is
        no password to lose or share.
      </p>

      {errorMessage ? (
        <p
          className="mt-5 border border-heat/40 px-3 py-2 text-sm leading-relaxed text-heat"
          role="alert"
        >
          {errorMessage}
        </p>
      ) : null}

      <AdminLoginForm />

      <Link href="/" className="label mt-10 inline-block underline">
        Back to RetrofitIE
      </Link>
    </main>
  );
}
