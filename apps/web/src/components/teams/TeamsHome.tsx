"use client";

import Link from "next/link";
import { useActionState } from "react";
import { createTeam, joinTeam } from "@/app/teams/actions";
import type { TeamSummary } from "@/lib/teams-types";

const ROLE: Record<string, string> = { owner: "Captain", coach: "Coach", member: "Member" };

export function TeamsHome({ teams }: { teams: TeamSummary[] }) {
  const [joinError, joinAction, joining] = useActionState(joinTeam, null);
  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <header className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight">Teams</h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          Study with your Science Olympiad team: shared test assignments with due dates, a roster showing who&apos;s on which events, and a weekly leaderboard.
        </p>
      </header>

      {teams.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl font-semibold">Your teams</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {teams.map((t) => (
              <Link key={t.id} href={`/teams/${t.id}`} className="card flex items-center justify-between gap-3 p-4 transition hover:border-brand-400">
                <span>
                  <span className="block font-semibold">{t.name}</span>
                  <span className="text-sm text-zinc-500">
                    {t.members} member{t.members === 1 ? "" : "s"} · {ROLE[t.role]}
                  </span>
                </span>
                <span className="text-brand-700 dark:text-brand-300">→</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <form action={joinAction} className="card space-y-3 p-5">
          <h2 className="font-semibold">Join a team</h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">Ask your captain or coach for the 6-character code.</p>
          <input name="code" className="input font-mono uppercase tracking-[0.25em]" maxLength={8} placeholder="ABC234" aria-label="Team code" autoComplete="off" required />
          {joinError && <p className="text-sm text-red-600">{joinError}</p>}
          <button className="btn btn-primary" disabled={joining}>
            {joining ? "Joining…" : "Join"}
          </button>
        </form>
        <form action={createTeam} className="card space-y-3 p-5">
          <h2 className="font-semibold">Start a team</h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">You&apos;ll be the captain. Share the join code with your teammates.</p>
          <input name="name" className="input" maxLength={60} placeholder="e.g. Lincoln HS Science Olympiad" aria-label="Team name" required />
          <button className="btn btn-secondary">Create team</button>
        </form>
      </div>
    </div>
  );
}
