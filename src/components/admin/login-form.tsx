"use client";

import { useActionState, useState } from "react";
import { sendAdminLink } from "@/app/admin/login/actions";
import { Button } from "@/components/ui/button";
import {
  INITIAL_ADMIN_LOGIN_STATE,
  type AdminLoginState,
} from "@/lib/admin/schema";

const inputClass =
  "mt-2 w-full border border-line bg-raised px-3 py-2 text-sm text-ink outline-none transition-colors focus:border-heat";

export function AdminLoginForm() {
  const [state, formAction, pending] = useActionState<
    AdminLoginState,
    FormData
  >(sendAdminLink, INITIAL_ADMIN_LOGIN_STATE);
  const [email, setEmail] = useState("");

  return (
    <form action={formAction} className="mt-8 max-w-md">
      <label htmlFor="admin-email" className="label">
        Admin email
      </label>
      <input
        id="admin-email"
        name="email"
        type="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        autoComplete="email"
        required
        maxLength={254}
        className={inputClass}
      />

      <div className="mt-5 flex flex-wrap items-center gap-4">
        <Button type="submit" disabled={pending}>
          {pending ? "Sending" : "Send sign-in link"}
        </Button>
        <p className="text-xs leading-relaxed text-muted">
          The link expires after one use and a short time.
        </p>
      </div>

      {state.message ? (
        <p
          className={
            state.status === "error"
              ? "mt-5 border border-heat/40 px-3 py-2 text-sm leading-relaxed text-heat"
              : "mt-5 border border-line px-3 py-2 text-sm leading-relaxed text-muted"
          }
          role={state.status === "error" ? "alert" : "status"}
        >
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
