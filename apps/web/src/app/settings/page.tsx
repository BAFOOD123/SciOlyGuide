import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/qbank-server";
import { SettingsForm } from "@/components/settings/SettingsForm";
import { PasswordForm } from "@/components/settings/PasswordForm";
import { ThemeSwitch } from "@/components/shell/theme";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await requireUser();
  const settings = await getSettings(user.id);
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Settings</h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          Signed in as <span className="font-medium text-zinc-800 dark:text-zinc-200">@{user.username}</span>
        </p>
      </header>

      <section className="card space-y-4 p-5" aria-labelledby="appearance">
        <h2 id="appearance" className="text-lg font-semibold">
          Appearance
        </h2>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-sm font-medium">Theme</div>
            <div className="text-xs text-zinc-500">System follows your device. Saved on this browser.</div>
          </div>
          <ThemeSwitch />
        </div>
      </section>

      <section className="card space-y-4 p-5" aria-labelledby="study">
        <h2 id="study" className="text-lg font-semibold">
          Profile and study
        </h2>
        <SettingsForm displayName={user.displayName} dailyGoal={settings.dailyGoal} level={settings.level} />
      </section>

      <section className="card space-y-4 p-5" aria-labelledby="security">
        <div>
          <h2 id="security" className="text-lg font-semibold">
            Password
          </h2>
          <p className="text-sm text-zinc-500">There&apos;s no email on your account, so if you forget it, ask your coach or a site admin to reset it.</p>
        </div>
        <PasswordForm />
      </section>

      <section className="card space-y-3 p-5" aria-labelledby="data">
        <h2 id="data" className="text-lg font-semibold">
          Your data
        </h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          We store a username, display name, password hash, your chosen events and your practice history. No email, no real
          name, no ads, no tracking.
        </p>
        <a href="/settings/export" className="btn btn-secondary" download>
          Download my data (JSON)
        </a>
      </section>

      <section className="card space-y-2 p-5" aria-labelledby="keys">
        <h2 id="keys" className="text-lg font-semibold">
          Keyboard shortcuts
        </h2>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
          {[
            ["Ctrl K  or  /", "Search anything"],
            ["1 – 8", "Pick an answer"],
            ["Enter", "Check answer, then next question"],
            ["← →", "Previous / next question"],
            ["B", "Bookmark the question"],
            ["F", "Flag the question (timed tests)"],
          ].map(([k, v]) => (
            <div key={k} className="contents">
              <dt>
                <kbd className="rounded border border-zinc-300 bg-zinc-50 px-1.5 py-0.5 font-mono text-xs dark:border-zinc-700 dark:bg-zinc-800">{k}</kbd>
              </dt>
              <dd className="text-zinc-600 dark:text-zinc-400">{v}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
