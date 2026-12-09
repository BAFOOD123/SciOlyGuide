"use client";

import { useActionState } from "react";
import { saveSettings, type SettingsState } from "@/app/settings/actions";

const LEVELS = [
  { value: 1, label: "Regional", hint: "Only topics in the Regional rules" },
  { value: 2, label: "State", hint: "Regional + State topics" },
  { value: 3, label: "National", hint: "Everything, including National-only material" },
];

export function SettingsForm({ displayName, dailyGoal, level }: { displayName: string; dailyGoal: number; level: number }) {
  const [state, action, pending] = useActionState<SettingsState, FormData>(saveSettings, {});
  return (
    <form action={action} className="space-y-6">
      <label className="block space-y-1.5">
        <span className="text-sm font-semibold">Display name</span>
        <input name="displayName" defaultValue={displayName} maxLength={40} required className="input max-w-sm" />
        <span className="block text-xs text-zinc-500">Shown to teammates and on team leaderboards.</span>
      </label>
      <label className="block space-y-1.5">
        <span className="text-sm font-semibold">Daily goal</span>
        <span className="flex items-center gap-2">
          <input name="dailyGoal" type="number" min={5} max={200} step={5} defaultValue={dailyGoal} required className="input w-28" />
          <span className="text-sm text-zinc-500">questions a day</span>
        </span>
      </label>
      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold">Default tournament level</legend>
        <p className="text-xs text-zinc-500">Practice starts at this level. You can still change it per test.</p>
        <div className="grid gap-2 sm:grid-cols-3">
          {LEVELS.map((l) => (
            <label key={l.value} className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-zinc-200 p-3 has-[:checked]:border-brand-500 has-[:checked]:bg-brand-50 dark:border-zinc-700 dark:has-[:checked]:bg-brand-950/40">
              <input type="radio" name="level" value={l.value} defaultChecked={level === l.value} className="mt-0.5 accent-brand-600" />
              <span>
                <span className="block text-sm font-medium">{l.label}</span>
                <span className="block text-xs text-zinc-500">{l.hint}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="flex items-center gap-3">
        <button className="btn btn-primary" disabled={pending}>
          {pending ? "Saving…" : "Save changes"}
        </button>
        <span role="status" className="text-sm">
          {state.error ? <span className="text-red-600 dark:text-red-400">{state.error}</span> : state.ok && !pending ? <span className="text-emerald-600 dark:text-emerald-400">Saved</span> : null}
        </span>
      </div>
    </form>
  );
}
