"use client";

import Link from "next/link";
import { Fragment, useMemo, useState, useTransition } from "react";
import { deleteUser, resetUserPassword, setReportStatus, setUserAdmin } from "@/app/admin/actions";
import type { AdminOverview, AdminUser } from "@/lib/admin";
import { Avatar, DailyBars, Sparkline, Stat, accTone, ago, downloadCsv, pct } from "@/components/stats/bits";
import { MemberDetail } from "@/components/teams/TeamStats";

type Tab = "users" | "teams" | "reports";
type UserFilter = "all" | "admins" | "active" | "inactive";
type SortKey = "name" | "joined" | "week" | "acc" | "answered" | "last";

const REASON: Record<string, string> = { "wrong-answer": "Wrong answer", unclear: "Unclear", typo: "Typo", outdated: "Outdated", other: "Other" };
const ROLE: Record<string, string> = { owner: "Captain", coach: "Coach", member: "Member" };

export function AdminView({ data, meId, eventNames }: { data: AdminOverview; meId: string; eventNames: Record<string, string> }) {
  const [tab, setTab] = useState<Tab>("users");
  const t = data.totals;
  const acc7 = pct(t.correct7, t.answered7);

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-sm font-medium text-brand-700 dark:text-brand-300">Site admin</p>
          <h1 className="text-3xl font-bold tracking-tight">Admin dashboard</h1>
          <p className="text-sm text-zinc-500">Every account, team and question report. Updated {new Date(data.generatedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/teams" className="btn btn-secondary">
            Create or join a team
          </Link>
          <a href="/admin" className="btn btn-ghost">
            Refresh
          </a>
        </div>
      </header>

      <section aria-label="Site totals" className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Accounts" value={t.users.toLocaleString()} sub={`+${t.newUsers7} this week`} />
        <Stat label="Active this week" value={t.active7.toLocaleString()} sub={`${t.active30} in the last 30 days`} />
        <Stat label="Questions this week" value={t.answered7.toLocaleString()} sub={acc7 == null ? "no answers yet" : `${acc7}% correct`} />
        <Stat label="Questions all time" value={t.answered.toLocaleString()} sub="practice, Codebusters, R&M" />
        <Stat label="Teams" value={t.teams.toLocaleString()} />
        <Stat label="Real tests taken" value={t.official.toLocaleString()} sub="invitational sittings" />
        <Stat label="Open reports" value={t.openReports} tone={t.openReports ? "text-amber-700 dark:text-amber-400" : undefined} sub="question problems" />
        <div className="card p-4">
          <p className="text-xs font-medium text-zinc-500">Sign-ups, 30 days</p>
          <p className="mt-1 text-2xl font-bold tabular-nums">{data.daily.signups.reduce((a, b) => a + b, 0)}</p>
          <Sparkline values={data.daily.signups} label="Sign-ups per day over 30 days" className="mt-1 h-6 w-full" />
        </div>
      </section>

      <section className="card p-5" aria-labelledby="activity-h">
        <div className="mb-4 flex items-baseline justify-between gap-3">
          <h2 id="activity-h" className="font-semibold">
            Site activity
          </h2>
          <span className="text-xs text-zinc-500">questions answered per day, last 30 days (UTC)</span>
        </div>
        <DailyBars values={data.daily.answers} endDay={data.daily.endDay} height={140} label={`Questions answered per day for 30 days: ${data.daily.answers.join(", ")}`} />
      </section>

      <div role="tablist" aria-label="Admin sections" className="flex gap-1 border-b border-zinc-200 dark:border-zinc-800">
        {(
          [
            ["users", `Users`, data.users.length],
            ["teams", "Teams", data.teams.length],
            ["reports", "Reports", t.openReports],
          ] as const
        ).map(([id, label, n]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors ${
              tab === id ? "border-brand-600 text-brand-700 dark:border-brand-400 dark:text-brand-300" : "border-transparent text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
            }`}
          >
            {label}
            <span className="ml-1.5 rounded-full bg-zinc-100 px-1.5 text-xs text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">{n}</span>
          </button>
        ))}
      </div>

      <div className="animate-fade-in" key={tab}>
        {tab === "users" && <Users users={data.users} meId={meId} eventNames={eventNames} />}
        {tab === "teams" && <Teams data={data} />}
        {tab === "reports" && <Reports data={data} eventNames={eventNames} />}
      </div>
    </div>
  );
}

function Users({ users, meId, eventNames }: { users: AdminUser[]; meId: string; eventNames: Record<string, string> }) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<UserFilter>("all");
  const [sort, setSort] = useState<{ key: SortKey; desc: boolean }>({ key: "last", desc: true });
  const [open, setOpen] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ kind: "ok" | "err"; text: string; secret?: string } | null>(null);
  const [pending, start] = useTransition();

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = users.filter((u) => {
      if (needle && !u.displayName.toLowerCase().includes(needle) && !u.username.includes(needle) && !u.teams.some((t) => t.name.toLowerCase().includes(needle))) return false;
      if (filter === "admins") return u.isAdmin;
      if (filter === "active") return u.stats.week > 0;
      if (filter === "inactive") return u.stats.week === 0;
      return true;
    });
    const val = (u: AdminUser): number | string => {
      switch (sort.key) {
        case "name":
          return u.displayName.toLowerCase();
        case "joined":
          return u.createdAt;
        case "week":
          return u.stats.week;
        case "acc":
          return pct(u.stats.correct, u.stats.answered) ?? -1;
        case "answered":
          return u.stats.answered;
        case "last":
          return u.stats.lastAt ?? 0;
      }
    };
    return list.sort((a, b) => {
      const x = val(a);
      const y = val(b);
      const c = typeof x === "string" ? x.localeCompare(String(y)) : x - (y as number);
      return sort.desc ? -c : c;
    });
  }, [users, q, filter, sort]);

  const head = (key: SortKey, label: string, cls = "") => (
    <th scope="col" className={`px-3 py-2.5 font-medium ${cls}`} aria-sort={sort.key === key ? (sort.desc ? "descending" : "ascending") : undefined}>
      <button type="button" className="inline-flex items-center gap-1 hover:text-zinc-900 dark:hover:text-zinc-100" onClick={() => setSort((s) => ({ key, desc: s.key === key ? !s.desc : key !== "name" }))}>
        {label}
        <span aria-hidden className={sort.key === key ? "" : "opacity-0"}>
          {sort.desc ? "↓" : "↑"}
        </span>
      </button>
    </th>
  );

  const act = (fn: () => Promise<string | null>, ok: string) =>
    start(async () => {
      const err = await fn();
      setNotice(err ? { kind: "err", text: err } : { kind: "ok", text: ok });
    });

  const exportCsv = () =>
    downloadCsv(`sciolyguide-users-${new Date().toISOString().slice(0, 10)}.csv`, [
      ["Display name", "Username", "Admin", "Joined", "Teams", "Events", "Answered (7 days)", "Accuracy (7 days) %", "Answered (all time)", "Accuracy %", "Streak", "Official tests", "Last active"],
      ...rows.map((u) => [
        u.displayName,
        u.username,
        u.isAdmin ? "yes" : "",
        new Date(u.createdAt).toISOString().slice(0, 10),
        u.teams.map((t) => t.name).join("; "),
        u.events.map((e) => eventNames[e] ?? e).join("; "),
        u.stats.week,
        pct(u.stats.weekCorrect, u.stats.week),
        u.stats.answered,
        pct(u.stats.correct, u.stats.answered),
        u.stats.streak,
        u.stats.official.count,
        u.stats.lastAt ? new Date(u.stats.lastAt).toISOString().slice(0, 16).replace("T", " ") : "",
      ]),
    ]);

  return (
    <section className="space-y-3" aria-label="Users">
      <div className="flex flex-wrap items-center gap-2">
        <input className="input max-w-xs" type="search" placeholder="Search name, username or team" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search users" />
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ["all", "All"],
              ["active", "Active this week"],
              ["inactive", "Inactive"],
              ["admins", "Admins"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={filter === id}
              onClick={() => setFilter(id)}
              className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${filter === id ? "border-brand-600 bg-brand-600 text-white" : "border-zinc-300 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"}`}
            >
              {label}
            </button>
          ))}
        </div>
        <button type="button" className="btn btn-secondary ml-auto py-1.5" onClick={exportCsv}>
          Export CSV
        </button>
      </div>

      {notice && (
        <div
          role="status"
          className={`flex flex-wrap items-center gap-3 rounded-xl border px-3 py-2 text-sm ${
            notice.kind === "ok" ? "border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200" : "border-red-300 bg-red-50 text-red-900 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200"
          }`}
        >
          <span>{notice.text}</span>
          {notice.secret && (
            <>
              <code className="rounded-md bg-white px-2 py-0.5 font-mono font-semibold text-zinc-900 dark:bg-zinc-900 dark:text-zinc-100">{notice.secret}</code>
              <button type="button" className="text-xs font-semibold underline" onClick={() => void navigator.clipboard?.writeText(notice.secret!)}>
                Copy
              </button>
            </>
          )}
          <button type="button" className="ml-auto text-xs opacity-70 hover:opacity-100" onClick={() => setNotice(null)} aria-label="Dismiss">
            ✕
          </button>
        </div>
      )}

      <p className="text-xs text-zinc-500">
        Showing {rows.length} of {users.length} accounts.
      </p>
      <div className="card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-zinc-200 bg-zinc-50/80 text-xs text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900/60">
            <tr>
              {head("name", "User", "pl-4")}
              {head("joined", "Joined", "hidden lg:table-cell")}
              <th scope="col" className="hidden px-3 py-2.5 font-medium md:table-cell">
                Teams
              </th>
              {head("week", "7 days")}
              {head("acc", "Accuracy", "hidden sm:table-cell")}
              {head("answered", "All time", "hidden md:table-cell")}
              {head("last", "Last active", "hidden sm:table-cell")}
              <th scope="col" className="px-3 py-2.5 text-right font-medium">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {rows.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-zinc-500">
                  No accounts match.
                </td>
              </tr>
            )}
            {rows.map((u) => {
              const isOpen = open === u.id;
              const acc = pct(u.stats.correct, u.stats.answered);
              return (
                <Fragment key={u.id}>
                  <tr className={`transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/40 ${isOpen ? "bg-zinc-50 dark:bg-zinc-800/40" : ""}`}>
                    <td className="py-2.5 pl-4 pr-3">
                      <button type="button" aria-expanded={isOpen} className="flex min-w-0 items-center gap-2.5 text-left" onClick={() => setOpen(isOpen ? null : u.id)}>
                        <Avatar name={u.displayName} />
                        <span className="min-w-0">
                          <span className="flex items-center gap-1.5 font-medium">
                            <span className="truncate">{u.displayName}</span>
                            {u.isAdmin && <span className="chip bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200">Admin</span>}
                            {u.id === meId && <span className="text-xs font-normal text-zinc-500">(you)</span>}
                          </span>
                          <span className="block truncate text-xs text-zinc-500">@{u.username}</span>
                        </span>
                      </button>
                    </td>
                    <td className="hidden whitespace-nowrap px-3 py-2.5 text-zinc-500 lg:table-cell">{new Date(u.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}</td>
                    <td className="hidden max-w-[14rem] px-3 py-2.5 md:table-cell">
                      {u.teams.length ? (
                        <span className="flex flex-wrap gap-1">
                          {u.teams.map((t) => (
                            <Link key={t.id} href={`/teams/${t.id}#stats`} className="chip bg-zinc-100 text-zinc-700 hover:bg-brand-100 hover:text-brand-800 dark:bg-zinc-800 dark:text-zinc-300" title={ROLE[t.role]}>
                              {t.name}
                            </Link>
                          ))}
                        </span>
                      ) : (
                        <span className="text-zinc-400">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 font-semibold tabular-nums">{u.stats.week}</td>
                    <td className={`hidden px-3 py-2.5 tabular-nums sm:table-cell ${accTone(acc)}`}>{acc == null ? "—" : `${acc}%`}</td>
                    <td className="hidden px-3 py-2.5 tabular-nums md:table-cell">{u.stats.answered.toLocaleString()}</td>
                    <td className="hidden whitespace-nowrap px-3 py-2.5 text-zinc-500 sm:table-cell">{ago(u.stats.lastAt)}</td>
                    <td className="px-3 py-2.5 text-right">
                      <RowMenu
                        label={`Actions for ${u.displayName}`}
                        items={[
                          u.envAdmin
                            ? null
                            : {
                                label: u.isAdmin ? "Remove admin" : "Make admin",
                                disabled: pending || (u.id === meId && u.isAdmin),
                                run: () => act(() => setUserAdmin(u.id, !u.isAdmin), u.isAdmin ? `${u.displayName} is no longer an admin.` : `${u.displayName} is now an admin.`),
                              },
                          {
                            label: "Reset password",
                            disabled: pending,
                            run: () => {
                              if (!confirm(`Give ${u.displayName} a new password? They'll be signed out everywhere.`)) return;
                              start(async () => {
                                const r = await resetUserPassword(u.id);
                                setNotice(r.error ? { kind: "err", text: r.error } : { kind: "ok", text: `New password for @${u.username} (shown once):`, secret: r.password });
                              });
                            },
                          },
                          {
                            label: "Delete account",
                            danger: true,
                            disabled: pending || u.id === meId,
                            run: () => {
                              const typed = prompt(`This permanently deletes @${u.username} and all their practice history. Type their username to confirm.`);
                              if (typed?.trim().toLowerCase() === u.username) act(() => deleteUser(u.id), `@${u.username} was deleted.`);
                            },
                          },
                        ]}
                      />
                    </td>
                  </tr>
                  {isOpen && (
                    <tr className="bg-zinc-50/60 dark:bg-zinc-900/40">
                      <td colSpan={8} className="px-4 pb-5 pt-2">
                        <MemberDetail s={u.stats} eventName={eventNames} chosen={u.events} />
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function RowMenu({ label, items }: { label: string; items: ({ label: string; run: () => void; disabled?: boolean; danger?: boolean } | null)[] }) {
  return (
    <details className="relative inline-block text-left [&[open]>summary]:bg-zinc-100 dark:[&[open]>summary]:bg-zinc-800">
      <summary aria-label={label} className="grid size-8 cursor-pointer list-none place-items-center rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 [&::-webkit-details-marker]:hidden">
        <svg viewBox="0 0 20 20" className="size-4" fill="currentColor" aria-hidden>
          <circle cx="4" cy="10" r="1.6" />
          <circle cx="10" cy="10" r="1.6" />
          <circle cx="16" cy="10" r="1.6" />
        </svg>
      </summary>
      <div className="card absolute right-0 z-20 mt-1 w-44 p-1 shadow-lg">
        {items.filter(Boolean).map((it) => (
          <button
            key={it!.label}
            type="button"
            disabled={it!.disabled}
            onClick={(e) => {
              (e.currentTarget.closest("details") as HTMLDetailsElement | null)?.removeAttribute("open");
              it!.run();
            }}
            className={`block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-zinc-100 disabled:opacity-40 dark:hover:bg-zinc-800 ${it!.danger ? "text-red-600 dark:text-red-400" : ""}`}
          >
            {it!.label}
          </button>
        ))}
      </div>
    </details>
  );
}

function Teams({ data }: { data: AdminOverview }) {
  if (!data.teams.length)
    return (
      <p className="card p-6 text-sm text-zinc-600 dark:text-zinc-400">
        No teams yet.{" "}
        <Link href="/teams" className="font-medium text-brand-700 underline dark:text-brand-300">
          Start one
        </Link>{" "}
        and share its join code.
      </p>
    );
  return (
    <div className="card overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-zinc-200 bg-zinc-50/80 text-xs text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900/60">
          <tr>
            <th className="py-2.5 pl-4 pr-3 font-medium">Team</th>
            <th className="px-3 py-2.5 font-medium">Members</th>
            <th className="px-3 py-2.5 font-medium">Active</th>
            <th className="hidden px-3 py-2.5 font-medium sm:table-cell">7 days</th>
            <th className="hidden px-3 py-2.5 font-medium md:table-cell">Accuracy</th>
            <th className="hidden px-3 py-2.5 font-medium lg:table-cell">Assignments</th>
            <th className="hidden px-3 py-2.5 font-medium lg:table-cell">Code</th>
            <th className="px-3 py-2.5" />
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
          {data.teams.map((t) => {
            const p = pct(t.weekCorrect, t.week);
            return (
              <tr key={t.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
                <td className="py-2.5 pl-4 pr-3">
                  <span className="block font-medium">{t.name}</span>
                  <span className="block text-xs text-zinc-500">
                    Captain {t.owner} · since {new Date(t.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                  </span>
                </td>
                <td className="px-3 py-2.5 tabular-nums">{t.members}</td>
                <td className="px-3 py-2.5 tabular-nums">
                  {t.activeWeek}/{t.members}
                </td>
                <td className="hidden px-3 py-2.5 tabular-nums sm:table-cell">{t.week}</td>
                <td className={`hidden px-3 py-2.5 tabular-nums md:table-cell ${accTone(p)}`}>{p == null ? "—" : `${p}%`}</td>
                <td className="hidden px-3 py-2.5 tabular-nums lg:table-cell">{t.assignments}</td>
                <td className="hidden px-3 py-2.5 font-mono text-xs tracking-widest lg:table-cell">{t.code}</td>
                <td className="px-3 py-2.5 text-right">
                  <Link href={`/teams/${t.id}#stats`} className="btn btn-secondary px-3 py-1 text-xs">
                    View stats
                  </Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function Reports({ data, eventNames }: { data: AdminOverview; eventNames: Record<string, string> }) {
  const [show, setShow] = useState<"open" | "all">("open");
  const [pending, start] = useTransition();
  const list = data.reports.filter((r) => show === "all" || r.status === "open");
  return (
    <section className="space-y-3" aria-label="Question reports">
      <div className="flex items-center gap-1.5">
        {(["open", "all"] as const).map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={show === s}
            onClick={() => setShow(s)}
            className={`rounded-full border px-3 py-1.5 text-xs font-medium ${show === s ? "border-brand-600 bg-brand-600 text-white" : "border-zinc-300 dark:border-zinc-700"}`}
          >
            {s === "open" ? "Open" : "All"}
          </button>
        ))}
      </div>
      {list.length === 0 ? (
        <p className="card p-6 text-sm text-zinc-600 dark:text-zinc-400">{show === "open" ? "No open reports. Nice." : "No reports yet."}</p>
      ) : (
        <ul className="space-y-3">
          {list.map((r) => (
            <li key={r.id} className="card space-y-2 p-4">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="chip bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200">{REASON[r.reason] ?? r.reason}</span>
                {r.event && <span className="chip bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">{eventNames[r.event] ?? r.event}</span>}
                <span className="text-zinc-500">
                  {r.reporter ?? "Deleted user"} · {ago(r.createdAt)}
                </span>
                {r.status !== "open" && <span className="chip bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200">{r.status}</span>}
                <code className="ml-auto text-[11px] text-zinc-400">{r.qid}</code>
              </div>
              <p className="text-sm">{r.prompt ?? <span className="italic text-zinc-500">This question is no longer in the bank.</span>}</p>
              {r.answer && (
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                  Key: <span className="font-medium text-zinc-900 dark:text-zinc-100">{r.answer}</span>
                </p>
              )}
              {r.detail && <p className="rounded-lg bg-zinc-50 px-3 py-2 text-sm text-zinc-700 dark:bg-zinc-800/60 dark:text-zinc-300">“{r.detail}”</p>}
              <div className="flex gap-2 pt-1">
                {r.status === "open" ? (
                  <>
                    <button type="button" className="btn btn-primary px-3 py-1 text-xs" disabled={pending} onClick={() => start(() => setReportStatus(r.id, "fixed"))}>
                      Mark fixed
                    </button>
                    <button type="button" className="btn btn-ghost px-3 py-1 text-xs" disabled={pending} onClick={() => start(() => setReportStatus(r.id, "dismissed"))}>
                      Dismiss
                    </button>
                  </>
                ) : (
                  <button type="button" className="btn btn-ghost px-3 py-1 text-xs" disabled={pending} onClick={() => start(() => setReportStatus(r.id, "open"))}>
                    Reopen
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
