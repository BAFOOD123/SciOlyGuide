"use client";

import { useActionState, useEffect, useRef } from "react";
import { changePassword, type SettingsState } from "@/app/settings/actions";

export function PasswordForm() {
  const [state, action, pending] = useActionState<SettingsState, FormData>(changePassword, {});
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) form.current?.reset();
  }, [state]);
  return (
    <form ref={form} action={action} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="block space-y-1.5">
          <span className="text-sm font-semibold">Current password</span>
          <input name="current" type="password" autoComplete="current-password" required className="input" />
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm font-semibold">New password</span>
          <input name="next" type="password" autoComplete="new-password" minLength={8} required className="input" />
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm font-semibold">Confirm new password</span>
          <input name="confirm" type="password" autoComplete="new-password" minLength={8} required className="input" />
        </label>
      </div>
      <div className="flex items-center gap-3">
        <button className="btn btn-secondary" disabled={pending}>
          {pending ? "Changing…" : "Change password"}
        </button>
        <span role="status" className="text-sm">
          {state.error ? <span className="text-red-600 dark:text-red-400">{state.error}</span> : state.ok && !pending ? <span className="text-emerald-600 dark:text-emerald-400">Password changed. Other devices were signed out.</span> : null}
        </span>
      </div>
    </form>
  );
}
