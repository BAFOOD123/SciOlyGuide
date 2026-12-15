"use client";

import { Fragment, useMemo, useState } from "react";
import type { MemberStats, TeamDetail } from "@/lib/teams-types";
import { Avatar, DailyBars, Meter, Sparkline, Stat, accTone, ago, downloadCsv, pct } from "@/components/stats/bits";

export interface EventMeta {
  slug: string;
  name: string;
  block: number;
  build: boolean;
}

type SortKey = "name" | "week" | "weekAcc" | "answered" | "acc" | "streak" | "official" | "last";

const COLUMNS: { key: SortKey; label: string; title?: string; className?: string }[] = [
  { key: "name", label: "Member" },
  { key: "week", label: "7 days", title: "Questions answered in the last 7 days" },
  { key: "weekAcc", label: "7-day acc.", title: "Accuracy over the last 7 days" },
  { key: "answered", label: "All time", className: "hidden md:table-cell" },
  { key: "acc", label: "Accuracy", title: "All-time accuracy", className: "hidden md:table-cell" },
  { key: "streak", label: "Streak", title: "Days in a row with practice", className: "hidden lg:table-cell" },
  { key: "official", label: "Real tests", title: "Official invitational tests taken (best score)", className: "hidden lg:table-cell" },
  { key: "last", label: "Last active", className: "hidden sm:table-cell" },
];

function bestOfficial(s: MemberStats): number | null {
  const v = Object.values(s.official.best);
  return v.length ? Math.max(...v) : null;
}

export function TeamStats({ team, meId, events }: { team: TeamDetail; meId: string; events: EventMeta[] }) {
  const [sort, setSort] = useState<{ key: SortKey; desc: boolean }>({ key: "week", desc: true });
  const [open, setOpen] = useState<string | null>(null);
  const eventName = useMemo(() => Object.fromEntries(events.map((e) => [e.slug, e.name])), [events]);
  const today = Math.floor(Date.now() / 86_400_000);

  const visible = team.members.filter((m) => team.stats[m.userId]);
  const all = team.members.map((m) => ({ m, s: team.stats[m.userId] }));

  // Team totals come from the leaderboard fields everyone can see.
  const activeWeek = team.members.filter((m) => m.week > 0).length;
  const week = team.members.reduce((n, m) => n + m.week, 0);
  const weekCorrect = team.members.reduce((n, m) => n + m.weekCorrect, 0);
  const assigned = team.assignments.length * team.members.length;
  const done = team.assignments.reduce((n, a) => n + team.members.filter((m) => a.results[m.userId]).length, 0);
  const teamDays = Array.from({ length: 14 }, (_, i) => all.reduce((n, x) => n + (x.s?.days14[i] ?? 0), 0));

  const rows = useMemo(() => {
    const val = (m: (typeof visible)[number]): number | string => {
      const s = team.stats[m.userId]!;
      switch (sort.key) {
        case "name":
          return m.displayName.toLowerCase();
        case "week":
          return s.week;
        case "weekAcc":
          return pct(s.weekCorrect, s.week) ?? -1;
        case "answered":
          return s.answered;
        case "acc":
          return pct(s.correct, s.answered) ?? -1;
        case "streak":
          return s.streak;
        case "official":
          return s.official.count * 1000 + (bestOfficial(s) ?? 0);
        case "last":
          return s.lastAt ?? 0;
      }
    };
    return [...visible].sort((a, b) => {
      const x = val(a);
      const y = val(b);
      const c = typeof x === "string" ? x.localeCompare(String(y)) : x - (y as number);
      return sort.desc ? -c : c;
    });
  }, [visible, sort, team.stats]);

  // Event coverage: who is on each event, and conflicts (one person on two events in the same block).
  const coverage = events.map((e) => {
    const on = team.members.filter((m) => m.events.includes(e.slug));
    let answered = 0;
    let correct = 0;
    for (const m of on) {
      const be = team.stats[m.userId]?.byEvent.find((x) => x.event === e.slug);
      if (be) {
        answered += be.answered;
        correct += be.correct;
      }
    }
    return { ...e, on, answered, correct };
  });
  const conflicts = team.members.flatMap((m) => {
    const byBlock = new Map<number, string[]>();
    for (const slug of m.events) {
      const e = events.find((x) => x.slug === slug);
      if (e) byBlock.set(e.block, [...(byBlock.get(e.block) ?? []), e.name]);
    }
    return [...byBlock.entries()].filter(([, names]) => names.length > 1).map(([block, names]) => ({ who: m.displayName, block, names }));
  });
  const uncovered = coverage.filter((c) => c.on.length === 0);

  const exportCsv = () => {
    const head = ["Member", "Role", "Events", "Answered (7 days)", "Accuracy (7 days) %", "Answered (all time)", "Accuracy (all time) %", "Streak (days)", "Best streak", "Active days", "Official tests", "Best official %", "Last active", "Weakest topics"];
    const body = rows.map((m) => {
      const s = team.stats[m.userId]!;
      return [
        m.displayName,
        m.role,
        m.events.map((e) => eventName[e] ?? e).join("; "),
        s.week,
        pct(s.weekCorrect, s.week),
        s.answered,
        pct(s.correct, s.answered),
        s.streak,
        s.bestStreak,
        s.activeDays,
        s.official.count,
        bestOfficial(s),
        s.lastAt ? new Date(s.lastAt).toISOString().slice(0, 16).replace("T", " ") : "",
        s.weak.map((w) => `${eventName[w.event] ?? w.event}: ${w.label} ${pct(w.correct, w.answered)}%`).join("; "),
      ];
    });
    downloadCsv(`${team.name.replace(/[^\w-]+/g, "-")}-stats-${new Date().toISOString().slice(0, 10)}.csv`, [head, ...body]);
  };

  return (
    <div className="space-y-8">
      <section aria-label="Team totals" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Active this week" value={`${activeWeek}/${team.members.length}`} sub="members who practiced" />
        <Stat label="Questions this week" value={week.toLocaleString()} sub={`${weekCorrect.toLocaleString()} correct`} />
        <Stat label="Team accuracy (7 days)" value={pct(weekCorrect, week) == null ? "—" : `${pct(weekCorrect, week)}%`} tone={accTone(pct(weekCorrect, week))} />
        <Stat label="Assignments done" value={assigned ? `${Math.round((done / assigned) * 100)}%` : "—"} sub={assigned ? `${done} of ${assigned} member-tests` : "none assigned yet"} />
      </section>

      {team.canSeeAll && (
        <section className="card p-5" aria-labelledby="team-activity-h">
          <div className="mb-4 flex items-baseline justify-between gap-3">
            <h3 id="team-activity-h" className="font-semibold">
              Team activity
            </h3>
            <span className="text-xs text-zinc-500">questions per day, last 14 days</span>
          </div>
          <DailyBars values={teamDays} endDay={today} label={`Team questions per day over the last 14 days: ${teamDays.join(", ")}`} />
        </section>
      )}

      <section className="space-y-3" aria-labelledby="members-h">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 id="members-h" className="text-lg font-semibold">
              {team.canSeeAll ? "Every member" : "Your stats"}
            </h3>
            <p className="text-sm text-zinc-500">
              {team.canSeeAll ? "Click a member for their events, weak topics and real-test scores." : "Captains and coaches see every member's stats; you see your own."}
            </p>
          </div>
          {team.canSeeAll && (
            <button type="button" className="btn btn-secondary py-1.5" onClick={exportCsv}>
              <svg viewBox="0 0 20 20" className="size-4" aria-hidden fill="currentColor">
                <path d="M10 3a1 1 0 0 1 1 1v7.59l2.3-2.3a1 1 0 1 1 1.4 1.42l-4 4a1 1 0 0 1-1.4 0l-4-4a1 1 0 1 1 1.4-1.42L9 11.6V4a1 1 0 0 1 1-1ZM4 15a1 1 0 0 1 1 1h10a1 1 0 1 1 0 2H5a2 2 0 0 1-2-2 1 1 0 0 1 1-1Z" />
              </svg>
              Export CSV
            </button>
          )}
        </div>

        {!team.canSeeAll ? (
          <MineCard s={team.stats[meId]} eventName={eventName} chosen={team.members.find((m) => m.userId === meId)?.events ?? []} />
        ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-50/80 text-xs text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900/60">
              <tr>
                {COLUMNS.map((c) => (
                  <th key={c.key} scope="col" className={`px-3 py-2.5 font-medium first:pl-4 ${c.className ?? ""}`} aria-sort={sort.key === c.key ? (sort.desc ? "descending" : "ascending") : undefined}>
                    <button
                      type="button"
                      title={c.title}
                      className="inline-flex items-center gap-1 rounded hover:text-zinc-900 dark:hover:text-zinc-100"
                      onClick={() => setSort((s) => ({ key: c.key, desc: s.key === c.key ? !s.desc : c.key !== "name" }))}
                    >
                      {c.label}
                      <span aria-hidden className={sort.key === c.key ? "opacity-100" : "opacity-0"}>
                        {sort.desc ? "↓" : "↑"}
                      </span>
                    </button>
                  </th>
                ))}
                <th scope="col" className="hidden px-3 py-2.5 font-medium xl:table-cell">
                  14 days
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {rows.map((m) => {
                const s = team.stats[m.userId]!;
                const isOpen = open === m.userId;
                const wAcc = pct(s.weekCorrect, s.week);
                const aAcc = pct(s.correct, s.answered);
                const best = bestOfficial(s);
                return (
                  <Fragment key={m.userId}>
                    <tr className={`cursor-pointer transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/40 ${isOpen ? "bg-zinc-50 dark:bg-zinc-800/40" : ""}`} onClick={() => setOpen(isOpen ? null : m.userId)}>
                      <td className="py-2.5 pl-4 pr-3">
                        <button type="button" aria-expanded={isOpen} className="flex min-w-0 items-center gap-2.5 text-left" onClick={(e) => (e.stopPropagation(), setOpen(isOpen ? null : m.userId))}>
                          <Avatar name={m.displayName} />
                          <span className="min-w-0">
                            <span className="block truncate font-medium">
                              {m.displayName}
                              {m.userId === meId && <span className="font-normal text-zinc-500"> (you)</span>}
                            </span>
                            <span className="block truncate text-xs text-zinc-500">{m.events.length ? `${m.events.length} event${m.events.length === 1 ? "" : "s"}` : "No events"}</span>
                          </span>
                        </button>
                      </td>
                      <td className="px-3 py-2.5 font-semibold tabular-nums">{s.week}</td>
                      <td className={`px-3 py-2.5 tabular-nums ${accTone(wAcc)}`}>{wAcc == null ? "—" : `${wAcc}%`}</td>
                      <td className="hidden px-3 py-2.5 tabular-nums md:table-cell">{s.answered.toLocaleString()}</td>
                      <td className={`hidden px-3 py-2.5 tabular-nums md:table-cell ${accTone(aAcc)}`}>{aAcc == null ? "—" : `${aAcc}%`}</td>
                      <td className="hidden px-3 py-2.5 tabular-nums lg:table-cell">{s.streak ? `${s.streak} d` : "0"}</td>
                      <td className="hidden px-3 py-2.5 tabular-nums lg:table-cell">{s.official.count ? `${s.official.count} · best ${best}%` : "—"}</td>
                      <td className="hidden whitespace-nowrap px-3 py-2.5 text-zinc-500 sm:table-cell">{ago(s.lastAt)}</td>
                      <td className="hidden px-3 py-2.5 xl:table-cell">
                        <Sparkline values={s.days14} label={`${m.displayName}: ${s.days14.reduce((a, b) => a + b, 0)} questions in 14 days`} />
                      </td>
                    </tr>
                    {isOpen && (
                      <tr className="bg-zinc-50/60 dark:bg-zinc-900/40">
                        <td colSpan={COLUMNS.length + 1} className="px-4 pb-5 pt-2">
                          <MemberDetail s={s} eventName={eventName} chosen={m.events} />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
        )}
      </section>

      <section className="space-y-3" aria-labelledby="coverage-h">
        <div>
          <h3 id="coverage-h" className="text-lg font-semibold">
            Event coverage
          </h3>
          <p className="text-sm text-zinc-500">
            Who has each event on their list, with the team&apos;s combined accuracy. Most tournaments run 2–3 people per event.
          </p>
        </div>
        {(conflicts.length > 0 || uncovered.length > 0) && (
          <div className="space-y-2">
            {conflicts.length > 0 && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                <p className="font-semibold">
                  {conflicts.length} block conflict{conflicts.length === 1 ? "" : "s"} — events in the same conflict block run at the same time
                </p>
                <ul className="mt-1.5 space-y-0.5">
                  {conflicts.map((c) => (
                    <li key={`${c.who}-${c.block}`}>
                      <strong>{c.who}</strong>: {c.names.join(" + ")} <span className="opacity-70">(block {c.block})</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {uncovered.length > 0 && (
              <p className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
                <strong>{uncovered.length}</strong> event{uncovered.length === 1 ? " has" : "s have"} nobody yet: {uncovered.map((u) => u.name).join(", ")}.
              </p>
            )}
          </div>
        )}
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {coverage.map((c) => {
            const p = pct(c.correct, c.answered);
            return (
              <li key={c.slug} className={`card p-3 ${c.on.length ? "" : "border-dashed opacity-80"}`}>
                <div className="flex items-baseline justify-between gap-2">
                  <p className="truncate font-medium">{c.name}</p>
                  <span className="shrink-0 text-[11px] text-zinc-500">Block {c.block}</span>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <div className="flex -space-x-1.5">
                    {c.on.slice(0, 5).map((m) => (
                      <span key={m.userId} title={m.displayName} className="rounded-full ring-2 ring-white dark:ring-zinc-900">
                        <Avatar name={m.displayName} className="size-6 text-[11px]" />
                      </span>
                    ))}
                  </div>
                  <span className={`text-xs ${c.on.length ? "text-zinc-600 dark:text-zinc-400" : "text-zinc-400"}`}>
                    {c.on.length ? c.on.map((m) => m.displayName.split(" ")[0]).join(", ") : "Nobody yet"}
                  </span>
                </div>
                {team.canSeeAll && !c.build && (
                  <div className="mt-2.5 flex items-center gap-2">
                    <Meter value={p} className="flex-1" />
                    <span className={`w-20 text-right text-xs tabular-nums ${accTone(p)}`}>{p == null ? "no practice" : `${p}% · ${c.answered}`}</span>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

function MineCard({ s, eventName, chosen }: { s: MemberStats | undefined; eventName: Record<string, string>; chosen: string[] }) {
  if (!s) return <p className="card p-5 text-sm text-zinc-500">No practice yet.</p>;
  const wAcc = pct(s.weekCorrect, s.week);
  const aAcc = pct(s.correct, s.answered);
  return (
    <div className="card space-y-5 p-5">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          ["Last 7 days", s.week.toLocaleString(), wAcc == null ? "" : `${wAcc}% correct`, accTone(wAcc)],
          ["All time", s.answered.toLocaleString(), aAcc == null ? "" : `${aAcc}% correct`, accTone(aAcc)],
          ["Streak", `${s.streak} day${s.streak === 1 ? "" : "s"}`, `best ${s.bestStreak}`, ""],
          ["Real tests", String(s.official.count), Object.keys(s.official.best).length ? `best ${Math.max(...Object.values(s.official.best))}%` : "", ""],
        ].map(([label, value, sub, tone]) => (
          <div key={label}>
            <p className="text-xs text-zinc-500">{label}</p>
            <p className="text-xl font-semibold tabular-nums">{value}</p>
            <p className={`text-xs ${tone || "text-zinc-500"}`}>{sub}</p>
          </div>
        ))}
      </div>
      <div className="flex items-center gap-3">
        <span className="text-xs text-zinc-500">Last 14 days</span>
        <Sparkline values={s.days14} label={`${s.days14.reduce((a, b) => a + b, 0)} questions in the last 14 days`} className="h-7 w-40" />
      </div>
      <MemberDetail s={s} eventName={eventName} chosen={chosen} />
    </div>
  );
}

export function MemberDetail({ s, eventName, chosen }: { s: MemberStats; eventName: Record<string, string>; chosen: string[] }) {
  const evs = [...s.byEvent];
  for (const slug of chosen) if (!evs.some((e) => e.event === slug)) evs.push({ event: slug, answered: 0, correct: 0, lastAt: null });
  return (
    <div className="grid gap-5 md:grid-cols-3">
      <div className="space-y-2 md:col-span-1">
        <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">By event</p>
        {evs.length === 0 ? (
          <p className="text-sm text-zinc-500">No practice yet.</p>
        ) : (
          <ul className="space-y-2">
            {evs.map((e) => {
              const p = pct(e.correct, e.answered);
              return (
                <li key={e.event}>
                  <div className="flex justify-between gap-2 text-sm">
                    <span className="truncate">
                      {eventName[e.event] ?? e.event}
                      {chosen.includes(e.event) && <span className="ml-1 text-[10px] text-brand-600 dark:text-brand-300">●</span>}
                    </span>
                    <span className={`shrink-0 tabular-nums ${accTone(p)}`}>{p == null ? "—" : `${p}%`}</span>
                  </div>
                  <div className="mt-1 flex items-center gap-2">
                    <Meter value={p} className="flex-1" />
                    <span className="w-12 text-right text-[11px] tabular-nums text-zinc-500">{e.answered}</span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Weakest topics</p>
        {s.weak.length === 0 ? (
          <p className="text-sm text-zinc-500">Nothing under 80% yet (needs 3+ answers in a topic).</p>
        ) : (
          <ul className="space-y-1.5 text-sm">
            {s.weak.map((w) => (
              <li key={`${w.event}/${w.topic}`} className="flex justify-between gap-2">
                <span className="min-w-0">
                  <span className="block truncate">{w.label}</span>
                  <span className="block truncate text-xs text-zinc-500">{eventName[w.event] ?? w.event}</span>
                </span>
                <span className={`shrink-0 tabular-nums ${accTone(pct(w.correct, w.answered))}`}>
                  {w.correct}/{w.answered}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Real invitational tests</p>
        {s.official.recent.length === 0 ? (
          <p className="text-sm text-zinc-500">None taken yet.</p>
        ) : (
          <ul className="space-y-1.5 text-sm">
            {s.official.recent.map((t, i) => (
              <li key={`${t.testId}-${i}`} className="flex justify-between gap-2">
                <span className="min-w-0">
                  <span className="block truncate">{t.title}</span>
                  <span className="block truncate text-xs text-zinc-500">
                    {eventName[t.event] ?? t.event} · {ago(t.at)}
                  </span>
                </span>
                <span className={`shrink-0 font-semibold tabular-nums ${accTone(t.pct)}`}>{t.pct}%</span>
              </li>
            ))}
          </ul>
        )}
        <p className="pt-1 text-xs text-zinc-500">
          Streak {s.streak} · best {s.bestStreak} · {s.activeDays} active day{s.activeDays === 1 ? "" : "s"}
        </p>
      </div>
    </div>
  );
}
