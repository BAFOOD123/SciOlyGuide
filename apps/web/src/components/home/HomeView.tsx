"use client";

import Link from "next/link";
import { useMemo, useOptimistic, useState, useTransition } from "react";
import type { Overview } from "@sciolyguide/qbank";
import { toggleEvent } from "@/app/home-actions";
import { setDailyGoal } from "@/app/practice/actions";
import { BUILD_BLOCK, CATEGORIES, DIV_C_EVENTS, EVENT_SOURCE, blockConflicts } from "@/lib/events";
import { CATEGORY_STYLE } from "@/components/events/EventsIndex";
import { ActivityHeatmap } from "./ActivityHeatmap";

export interface EventProgressLine {
  line: string;
  accuracy: number | null;
  answered: number;
  /** Questions due for spaced review. */
  due?: number;
}

export interface FocusTopic {
  event: string;
  eventName: string;
  topic: string;
  label: string;
  pct: number;
  href: string;
}

export interface RecentRun {
  id: string;
  title: string;
  score: number;
  total: number;
  finishedAt: number;
}

export interface TeamSnippet {
  id: string;
  name: string;
  assignments: { id: string; title: string; dueAt: number | null; href: string; done: boolean }[];
}

export interface HomeViewProps {
  displayName: string;
  chosen: string[];
  progress: Record<string, EventProgressLine>;
  overview: Overview;
  goal: number;
  mistakes: number;
  bookmarks: number;
  focus: FocusTopic[];
  recent: RecentRun[];
  team: TeamSnippet | null;
  /** False in the static demo, which has no teams. */
  teamsEnabled?: boolean;
}

function greeting(): string {
  const h = new Date().getHours();
  return h < 5 ? "Up late" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

function GoalRing({ done, goal }: { done: number; goal: number }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  const p = Math.min(1, goal ? done / goal : 0);
  return (
    <svg viewBox="0 0 64 64" className="size-16 shrink-0" aria-hidden>
      <circle cx="32" cy="32" r={r} fill="none" strokeWidth="7" className="stroke-zinc-200 dark:stroke-zinc-800" />
      <circle
        cx="32"
        cy="32"
        r={r}
        fill="none"
        strokeWidth="7"
        strokeLinecap="round"
        stroke="currentColor"
        className={p >= 1 ? "text-emerald-500" : "text-brand-600"}
        strokeDasharray={`${p * c} ${c}`}
        transform="rotate(-90 32 32)"
      />
      <text x="32" y="37" textAnchor="middle" className="fill-zinc-900 text-[14px] font-semibold dark:fill-zinc-100">
        {p >= 1 ? "✓" : `${Math.round(p * 100)}%`}
      </text>
    </svg>
  );
}

function ago(ms: number): string {
  const s = Math.max(0, (Date.now() - ms) / 1000);
  if (s < 3600) return `${Math.max(1, Math.floor(s / 60))}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

export function HomeView({ displayName, chosen: initial, progress, overview, goal: initialGoal, mistakes, bookmarks, focus, recent, team, teamsEnabled = true }: HomeViewProps) {
  const [chosen, setChosen] = useState(initial);
  const [optimistic, applyOptimistic] = useOptimistic(chosen, (cur: string[], slug: string) =>
    cur.includes(slug) ? cur.filter((s) => s !== slug) : [...cur, slug],
  );
  const [, startTransition] = useTransition();
  const [query, setQuery] = useState("");
  const [pickerOpen, setPickerOpen] = useState(initial.length === 0);
  const [goal, setGoal] = useState(initialGoal);
  const [editingGoal, setEditingGoal] = useState(false);

  const toggle = (slug: string) =>
    startTransition(async () => {
      applyOptimistic(slug);
      setChosen(await toggleEvent(slug));
    });

  const mine = DIV_C_EVENTS.filter((e) => optimistic.includes(e.slug));
  const conflicts = blockConflicts(optimistic);
  const q = query.trim().toLowerCase();
  const filtered = useMemo(
    () => DIV_C_EVENTS.filter((e) => !q || e.name.toLowerCase().includes(q) || e.description.toLowerCase().includes(q) || e.category.toLowerCase().includes(q)),
    [q],
  );
  const due = team?.assignments.filter((a) => !a.done) ?? [];

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <p className="eyebrow">Division C · 2026–27 season</p>
          <h1 className="text-3xl font-semibold tracking-tight [text-wrap:balance]">
            {greeting()}, {displayName}
          </h1>
          <p className="text-zinc-600 dark:text-zinc-400">
            {overview.today >= goal
              ? "Daily goal done. Anything more is a bonus."
              : overview.today
                ? `${goal - overview.today} more question${goal - overview.today === 1 ? "" : "s"} to hit today's goal.`
                : mine.length
                  ? "Ready when you are. Pick an event below or jump into a mixed set."
                  : "Start by choosing the events you compete in."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/practice" className="btn btn-primary">
            Practice
          </Link>
          <Link href="/practice?mode=test" className="btn btn-secondary">
            Timed test
          </Link>
        </div>
      </header>

      <GettingStarted
        steps={[
          {
            done: mine.length > 0,
            label: "Choose your events",
            hint: "Your home page tracks each one.",
            cta: "Choose events",
            action: () => {
              setPickerOpen(true);
              setTimeout(() => document.getElementById("all-events")?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
            },
          },
          { done: overview.answered >= 10, label: "Answer your first 10 questions", hint: `${Math.min(10, overview.answered)}/10 so far`, href: "/practice", cta: "Start practicing" },
          ...(teamsEnabled ? [{ done: !!team, label: "Join or start your team", hint: "Assignments, a leaderboard and stats for your coach.", href: "/teams", cta: "Teams" }] : []),
        ]}
      />

      {/* Today */}
      <section aria-label="Today" className="grid grid-cols-3 gap-3 lg:grid-cols-4">
        <div className="card col-span-3 flex items-center gap-4 p-4 lg:col-span-1">
          <GoalRing done={overview.today} goal={goal} />
          <div className="min-w-0">
            <p className="text-xs text-zinc-500">Today</p>
            <p className="text-xl font-semibold tabular-nums">
              {overview.today}
              <span className="text-sm font-normal text-zinc-500"> / {goal}</span>
            </p>
            {editingGoal ? (
              <form
                className="mt-1 flex items-center gap-1"
                onSubmit={(e) => {
                  e.preventDefault();
                  setEditingGoal(false);
                  void setDailyGoal(goal).catch(() => {});
                }}
              >
                <input
                  type="number"
                  min={5}
                  max={200}
                  step={5}
                  value={goal}
                  onChange={(e) => setGoal(Math.max(5, Math.min(200, Number(e.target.value) || 20)))}
                  className="input w-16 px-2 py-0.5 text-xs"
                  aria-label="Daily goal"
                />
                <button className="text-xs font-medium text-brand-700 dark:text-brand-300">Save</button>
              </form>
            ) : (
              <button type="button" className="text-xs text-zinc-500 hover:underline" onClick={() => setEditingGoal(true)}>
                Daily goal · edit
              </button>
            )}
          </div>
        </div>
        <div className="card p-3 sm:p-4">
          <p className="text-xs text-zinc-500">Streak</p>
          <p className="text-2xl font-semibold tabular-nums sm:text-3xl">
            {overview.streakDays}
          </p>
          <p className="text-xs text-zinc-500">
            day{overview.streakDays === 1 ? "" : "s"} · best {overview.bestStreak}
          </p>
        </div>
        <div className="card p-3 sm:p-4">
          <p className="text-xs text-zinc-500">This week</p>
          <p className="text-2xl font-semibold tabular-nums sm:text-3xl">{overview.week}</p>
          <p className="text-xs text-zinc-500">answered</p>
        </div>
        <div className="card p-3 sm:p-4">
          <p className="text-xs text-zinc-500">
            <span className="sm:hidden">Accuracy</span>
            <span className="hidden sm:inline">All-time accuracy</span>
          </p>
          <p className="text-2xl font-semibold tabular-nums sm:text-3xl">{overview.answered ? `${Math.round(overview.accuracy * 100)}%` : "—"}</p>
          <p className="text-xs text-zinc-500">{overview.answered} answered</p>
        </div>
      </section>

      <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
        <div className="min-w-0 space-y-8">
          {/* My events */}
          <section aria-labelledby="my-events" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="my-events" className="text-xl font-semibold">
                My events
              </h2>
              <button type="button" className="btn btn-ghost px-3 py-1.5" onClick={() => setPickerOpen((o) => !o)} aria-expanded={pickerOpen} aria-controls="all-events">
                {pickerOpen ? "Done" : "Edit events"}
              </button>
            </div>
            {mine.length === 0 ? (
              <div className="card flex flex-col items-start gap-2 border-dashed p-6">
                <p className="font-medium">No events yet.</p>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">Add the events you compete in from the list below. Every event has a guide, practice questions and its own tools.</p>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {mine.map((e) => {
                  const p = progress[e.slug];
                  const acc = p?.accuracy;
                  return (
                    <article key={e.slug} className="card card-hover flex flex-col gap-2 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <Link href={e.href} className="font-semibold leading-tight">
                          {e.name}
                        </Link>
                        <span className={`chip shrink-0 ${CATEGORY_STYLE[e.category]}`}>{e.block === BUILD_BLOCK ? "Build" : `Block ${e.block}`}</span>
                      </div>
                      <p className="flex-1 text-sm text-zinc-600 dark:text-zinc-400">
                        {p?.line || "Not started yet."}
                        {p?.due ? (
                          <>
                            {" · "}
                            <Link href={`/events/${e.slug}/review`} className="btn-link whitespace-nowrap">
                              {p.due} to review
                            </Link>
                          </>
                        ) : null}
                      </p>
                      {acc != null && (
                        <div className="h-1.5 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800" aria-hidden>
                          <div
                            className="h-full rounded-full bg-brand-600"
                            style={{ width: `${Math.round(acc * 100)}%` }}
                          />
                        </div>
                      )}
                      <div className="flex gap-2 pt-1">
                        <Link href={e.href} className="btn btn-tinted flex-1 py-1.5">
                          Study
                        </Link>
                        <Link href={`/events/${e.slug}/guide`} className="btn btn-secondary py-1.5">
                          Guide
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
            {conflicts.map((c) => (
              <p key={c.block} role="status" className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:bg-amber-950/40 dark:text-amber-100">
                <b>Schedule conflict:</b> {c.events.map((e) => e.name).join(" and ")} are both in conflict block {c.block} at the 2027 National Tournament, so one student
                usually can&apos;t compete in both. Check your own tournament&apos;s schedule.
              </p>
            ))}
          </section>

          {pickerOpen && (
            <section id="all-events" aria-labelledby="all-events-h" className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 id="all-events-h" className="text-lg font-semibold">
                    Choose your events
                  </h2>
                  <p className="text-xs text-zinc-500">
                    Descriptions from{" "}
                    <a className="underline" href={EVENT_SOURCE.url} target="_blank" rel="noreferrer">
                      {EVENT_SOURCE.label}
                    </a>
                    . Numbers are 2027 national conflict blocks.
                  </p>
                </div>
                <input
                  type="search"
                  className="input w-56"
                  placeholder="Search events"
                  value={query}
                  onChange={(ev) => setQuery(ev.target.value)}
                  aria-label="Search events"
                />
              </div>
              {CATEGORIES.map((cat) => {
                const list = filtered.filter((e) => e.category === cat);
                if (!list.length) return null;
                return (
                  <div key={cat} className="space-y-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">{cat}</h3>
                    <ul className="card divide-y divide-zinc-100 dark:divide-zinc-800">
                      {list.map((e) => {
                        const on = optimistic.includes(e.slug);
                        return (
                          <li key={e.slug} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:flex-nowrap">
                            <span
                              className="grid size-8 shrink-0 place-items-center rounded-lg bg-zinc-100 text-xs font-semibold tabular-nums text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
                              title={e.block === BUILD_BLOCK ? "Block 7: build events" : `Conflict block ${e.block}`}
                            >
                              {e.block}
                            </span>
                            <div className="min-w-0 flex-1 basis-60">
                              <p className="flex flex-wrap items-center gap-2 font-medium">
                                {e.name}
                                {e.build && <span className="chip bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">Build</span>}
                              </p>
                              <p className="line-clamp-2 text-sm text-zinc-600 dark:text-zinc-400">{e.description}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => toggle(e.slug)}
                              aria-pressed={on}
                              aria-label={`${on ? "Remove" : "Add"} ${e.name}`}
                              className={`btn w-28 shrink-0 ${on ? "border border-brand-300 bg-brand-50 text-brand-800 hover:bg-brand-100 dark:border-brand-700 dark:bg-brand-950/50 dark:text-brand-200" : "btn-secondary"}`}
                            >
                              {on ? "✓ Added" : "+ Add"}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })}
              {filtered.length === 0 && <p className="text-sm text-zinc-500">No events match “{query}”.</p>}
            </section>
          )}

          <section aria-labelledby="activity-h" className="card p-5">
            <h2 id="activity-h" className="mb-3 font-semibold">
              Activity
            </h2>
            <ActivityHeatmap days={overview.days} />
          </section>
        </div>

        <aside className="space-y-4">
          {team && (
            <section className="card p-4" aria-labelledby="team-h">
              <div className="mb-2 flex items-baseline justify-between gap-3">
                <h2 id="team-h" className="min-w-0 truncate font-semibold">
                  {team.name}
                </h2>
                <Link href={`/teams/${team.id}`} className="btn-link shrink-0 text-[13px]">
                  Open ›
                </Link>
              </div>
              {due.length ? (
                <ul className="space-y-2 text-sm">
                  {due.slice(0, 4).map((a) => (
                    <li key={a.id}>
                      <Link href={a.href} className="flex items-center justify-between gap-2 rounded-lg border border-zinc-200 px-3 py-2 hover:border-brand-400 dark:border-zinc-700">
                        <span className="min-w-0 truncate">{a.title}</span>
                        <span className={`shrink-0 text-xs ${a.dueAt && a.dueAt < Date.now() ? "text-red-600" : "text-zinc-500"}`}>
                          {a.dueAt ? `due ${new Date(a.dueAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}` : "assigned"}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-zinc-500">No assignments due.</p>
              )}
            </section>
          )}

          <section className="card p-4" aria-labelledby="focus-h">
            <h2 id="focus-h" className="mb-2 font-semibold">
              Focus next
            </h2>
            {focus.length ? (
              <ul className="space-y-1.5">
                {focus.map((f) => (
                  <li key={`${f.event}:${f.topic}`}>
                    <Link href={f.href} className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800">
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{f.label}</span>
                        <span className="block truncate text-xs text-zinc-500">{f.eventName}</span>
                      </span>
                      <span className="shrink-0 text-[13px] font-medium tabular-nums text-red-600 dark:text-red-400">
                        {f.pct}%
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-zinc-500">Your weakest topics show up here once you&apos;ve answered a few questions in each.</p>
            )}
          </section>

          <section className="grid grid-cols-2 gap-3">
            <Link href="/review" className="card card-hover p-4">
              <p className="text-2xl font-semibold tabular-nums">{mistakes}</p>
              <p className="text-xs text-zinc-500">mistakes to re-learn</p>
            </Link>
            <Link href="/bookmarks" className="card card-hover p-4">
              <p className="text-2xl font-semibold tabular-nums">{bookmarks}</p>
              <p className="text-xs text-zinc-500">bookmarked</p>
            </Link>
          </section>

          {recent.length > 0 && (
            <section className="card p-4" aria-labelledby="recent-h">
              <h2 id="recent-h" className="mb-2 font-semibold">
                Recent
              </h2>
              <ul className="divide-y divide-zinc-100 text-sm dark:divide-zinc-800">
                {recent.slice(0, 6).map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-2 py-1.5">
                    <span className="min-w-0 truncate">{r.title}</span>
                    <span className="shrink-0 tabular-nums text-zinc-500">
                      <span className="font-medium text-zinc-800 dark:text-zinc-200">
                        {r.score}/{r.total}
                      </span>{" "}
                      · {ago(r.finishedAt)}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}

function GettingStarted({
  steps,
}: {
  steps: { done: boolean; label: string; hint: string; cta: string; href?: string; action?: () => void }[];
}) {
  const doneCount = steps.filter((s) => s.done).length;
  if (doneCount === steps.length) return null;
  const next = steps.findIndex((s) => !s.done);
  return (
    <section aria-labelledby="getting-started" className="card relative overflow-hidden p-5">
      <div aria-hidden className="pointer-events-none absolute -right-16 -top-20 size-56 rounded-full bg-brand-400/15 blur-3xl" />
      <div className="relative flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="getting-started" className="font-semibold">
            Get set up
          </h2>
          <p className="text-sm text-zinc-500">
            {doneCount} of {steps.length} done · takes about five minutes
          </p>
        </div>
        <div className="h-1.5 w-40 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800" aria-hidden>
          <div className="h-full rounded-full bg-brand-600 transition-[width] duration-500" style={{ width: `${(doneCount / steps.length) * 100}%` }} />
        </div>
      </div>
      <ol className={`relative mt-4 grid gap-3 ${steps.length === 3 ? "md:grid-cols-3" : "md:grid-cols-2"}`}>
        {steps.map((s, i) => (
          <li
            key={s.label}
            className={`flex items-start gap-3 rounded-xl border p-3 ${i === next ? "border-brand-300 bg-brand-50/60 dark:border-brand-800 dark:bg-brand-950/30" : "border-zinc-200 dark:border-zinc-800"}`}
          >
            <span
              aria-hidden
              className={`grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold ${s.done ? "bg-emerald-500 text-white" : i === next ? "bg-brand-600 text-white" : "bg-zinc-200 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"}`}
            >
              {s.done ? "✓" : i + 1}
            </span>
            <div className="min-w-0 flex-1">
              <p className={`text-sm font-medium ${s.done ? "text-zinc-500 line-through decoration-zinc-400" : ""}`}>
                {s.label}
                <span className="sr-only">{s.done ? " (done)" : ""}</span>
              </p>
              <p className="text-xs text-zinc-500">{s.hint}</p>
              {!s.done &&
                (s.href ? (
                  <Link href={s.href} className={`btn mt-2 px-3 py-1 text-xs ${i === next ? "btn-primary" : "btn-secondary"}`}>
                    {s.cta}
                  </Link>
                ) : (
                  <button type="button" onClick={s.action} className={`btn mt-2 px-3 py-1 text-xs ${i === next ? "btn-primary" : "btn-secondary"}`}>
                    {s.cta}
                  </button>
                ))}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
