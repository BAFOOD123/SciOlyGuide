"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { encodeShare, LEVEL_NAMES, type Catalog, type Level } from "@sciolyguide/qbank";
import { createAssignment, deleteAssignment, leaveTeam, newJoinCode, setMemberRole } from "@/app/teams/actions";
import type { TeamDetail } from "@/lib/teams-types";
import { Avatar } from "@/components/stats/bits";
import { TeamStats, type EventMeta } from "./TeamStats";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "stats", label: "Stats" },
  { id: "roster", label: "Roster" },
] as const;
type Tab = (typeof TABS)[number]["id"];

const ROLE: Record<string, string> = { owner: "Captain", coach: "Coach", member: "Member" };

function when(ms: number | null) {
  if (!ms) return "Never";
  const d = Math.floor((Date.now() - ms) / 86_400_000);
  return d <= 0 ? "Today" : d === 1 ? "Yesterday" : `${d} days ago`;
}

export function TeamView({
  team,
  meId,
  catalogs,
  eventNames,
  events,
  practiceBase = "/practice",
}: {
  team: TeamDetail;
  meId: string;
  catalogs: Catalog[];
  eventNames: Record<string, string>;
  events: EventMeta[];
  practiceBase?: string;
}) {
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();
  const [tab, setTab] = useState<Tab>("overview");
  useEffect(() => {
    const fromHash = () => {
      const h = window.location.hash.slice(1);
      if (TABS.some((t) => t.id === h)) setTab(h as Tab);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, []);
  const pick = (t: Tab) => {
    setTab(t);
    history.replaceState(null, "", t === "overview" ? window.location.pathname : `#${t}`);
  };
  const staff = team.myRole === "owner" || team.myRole === "coach";
  const board = [...team.members].sort((a, b) => b.weekCorrect - a.weekCorrect || b.week - a.week);

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <nav className="text-sm text-zinc-500">
            <Link href="/teams" className="hover:underline">
              Teams
            </Link>{" "}
            / <span className="text-zinc-800 dark:text-zinc-200">{team.name}</span>
          </nav>
          <h1 className="text-3xl font-bold tracking-tight">{team.name}</h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {team.members.length} member{team.members.length === 1 ? "" : "s"} ·{" "}
            {team.myRole ? <>you&apos;re {ROLE[team.myRole]?.toLowerCase()}</> : <span className="chip bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200">viewing as site admin</span>}
          </p>
        </div>
        <div className="card flex items-center gap-3 px-4 py-3">
          <div>
            <p className="text-xs text-zinc-500">Join code</p>
            <p className="font-mono text-xl font-bold tracking-[0.2em]">{team.code}</p>
          </div>
          <button
            type="button"
            className="btn btn-secondary px-3 py-1.5"
            onClick={() => void navigator.clipboard?.writeText(team.code).then(() => setCopied(true))}
          >
            {copied ? "Copied" : "Copy"}
          </button>
          {team.myRole === "owner" && (
            <button type="button" className="btn btn-ghost px-2 py-1.5 text-xs" disabled={pending} onClick={() => start(() => newJoinCode(team.id))} title="Make a new code (the old one stops working)">
              New code
            </button>
          )}
        </div>
      </header>

      <div role="tablist" aria-label="Team sections" className="flex gap-1 border-b border-zinc-200 dark:border-zinc-800">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`panel-${t.id}`}
            onClick={() => pick(t.id)}
            className={`relative -mb-px border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors ${
              tab === t.id ? "border-brand-600 text-brand-700 dark:border-brand-400 dark:text-brand-300" : "border-transparent text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
            }`}
          >
            {t.label}
            {t.id === "roster" && <span className="ml-1.5 rounded-full bg-zinc-100 px-1.5 text-xs text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">{team.members.length}</span>}
          </button>
        ))}
      </div>

      {tab === "stats" && (
        <div role="tabpanel" id="panel-stats" aria-labelledby="tab-stats" className="animate-fade-in">
          <TeamStats team={team} meId={meId} events={events} />
        </div>
      )}

      {tab === "roster" && (
        <div role="tabpanel" id="panel-roster" aria-labelledby="tab-roster" className="animate-fade-in">
          <Roster team={team} meId={meId} eventNames={eventNames} pending={pending} start={start} />
        </div>
      )}

      {tab === "overview" && (
      <div role="tabpanel" id="panel-overview" aria-labelledby="tab-overview" className="animate-fade-in grid gap-8 lg:grid-cols-[1fr_20rem]">
        <div className="min-w-0 space-y-8">
          <section className="space-y-3" aria-labelledby="assign-h">
            <h2 id="assign-h" className="text-xl font-semibold">
              Assignments
            </h2>
            {staff && <AssignmentForm teamId={team.id} catalogs={catalogs} />}
            {team.assignments.length === 0 ? (
              <p className="card p-5 text-sm text-zinc-600 dark:text-zinc-400">
                {staff ? "Assign a test above. Everyone gets exactly the same questions, so you can compare results." : "No assignments yet. Your captain or coach can assign tests here."}
              </p>
            ) : (
              <ul className="space-y-3">
                {team.assignments.map((a) => {
                  const mine = a.results[meId];
                  const done = Object.keys(a.results).length;
                  const overdue = a.dueAt && a.dueAt < Date.now() && !mine;
                  return (
                    <li key={a.id} className="card space-y-3 p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-semibold">{a.title}</p>
                          <p className="text-sm text-zinc-600 dark:text-zinc-400">
                            {a.events.map((e) => eventNames[e] ?? e).join(", ")} · {a.count} questions · {a.minutes ? `${a.minutes} min` : "untimed"}
                            {a.dueAt && (
                              <span className={overdue ? " font-medium text-red-600 dark:text-red-400" : ""}>
                                {" "}
                                · due {new Date(a.dueAt).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}
                              </span>
                            )}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          {mine ? (
                            <span className="chip bg-emerald-100 py-1 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200">
                              ✓ {mine.score}/{mine.total}
                            </span>
                          ) : null}
                          <Link href={`${practiceBase}?code=${a.share}&assignment=${a.id}`} className={`btn ${mine ? "btn-secondary" : "btn-primary"} py-1.5`}>
                            {mine ? "Retake" : "Start"}
                          </Link>
                          {staff && (
                            <button type="button" className="btn btn-ghost px-2 py-1.5 text-xs" disabled={pending} onClick={() => start(() => deleteAssignment(team.id, a.id))}>
                              Delete
                            </button>
                          )}
                        </div>
                      </div>
                      <div>
                        <div className="mb-1 flex justify-between text-xs text-zinc-500">
                          <span>
                            {done} of {team.members.length} done
                          </span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                          <div className="h-full rounded-full bg-brand-600" style={{ width: `${Math.round((done / Math.max(1, team.members.length)) * 100)}%` }} />
                        </div>
                      </div>
                      {staff && done > 0 && (
                        <details className="text-sm">
                          <summary className="cursor-pointer text-xs font-medium text-brand-700 dark:text-brand-300">Results by member</summary>
                          <ul className="mt-2 grid gap-1 sm:grid-cols-2">
                            {team.members.map((m) => {
                              const r = a.results[m.userId];
                              return (
                                <li key={m.userId} className="flex justify-between gap-2 rounded-lg bg-zinc-50 px-2.5 py-1 dark:bg-zinc-800/60">
                                  <span className="truncate">{m.displayName}</span>
                                  <span className="tabular-nums text-zinc-500">{r ? `${r.score}/${r.total} · ${Math.round((r.score / Math.max(1, r.total)) * 100)}%` : "—"}</span>
                                </li>
                              );
                            })}
                          </ul>
                        </details>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

        </div>

        <aside className="space-y-4">
          <section className="card p-4" aria-labelledby="board-h">
            <h2 id="board-h" className="mb-1 font-semibold">
              This week
            </h2>
            <p className="mb-3 text-xs text-zinc-500">Correct answers in the last 7 days</p>
            <ol className="space-y-1.5">
              {board.map((m, i) => (
                <li key={m.userId} className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm ${m.userId === meId ? "bg-brand-50 dark:bg-brand-950/40" : ""}`}>
                  <span className="w-5 text-center font-bold tabular-nums text-zinc-500">{i < 3 && m.weekCorrect ? ["🥇", "🥈", "🥉"][i] : i + 1}</span>
                  <span className="min-w-0 flex-1 truncate">{m.displayName}</span>
                  <span className="tabular-nums font-semibold">{m.weekCorrect}</span>
                  <span className="w-10 text-right text-xs tabular-nums text-zinc-500">{m.week ? `${Math.round((m.weekCorrect / m.week) * 100)}%` : ""}</span>
                </li>
              ))}
            </ol>
          </section>
          <section className="card space-y-2 p-4 text-sm text-zinc-600 dark:text-zinc-400">
            <p>
              Share the join code with teammates. They enter it on the <Link href="/teams" className="font-medium text-brand-700 underline dark:text-brand-300">Teams</Link> page.
            </p>
            <p>Members see their own results; the captain and coaches see everyone&apos;s.</p>
            {team.myRole && (
              <button
                type="button"
                className="text-xs text-red-600 hover:underline"
                onClick={() => {
                  if (confirm(team.myRole === "owner" ? "Leave the team? The captain role passes to a coach or the longest-standing member." : "Leave this team?"))
                    start(() => leaveTeam(team.id));
                }}
              >
                Leave team
              </button>
            )}
          </section>
        </aside>
      </div>
      )}
    </div>
  );
}

function Roster({
  team,
  meId,
  eventNames,
  pending,
  start,
}: {
  team: TeamDetail;
  meId: string;
  eventNames: Record<string, string>;
  pending: boolean;
  start: (fn: () => Promise<void>) => void;
}) {
  return (
          <section className="space-y-3" aria-labelledby="roster-h">
            <h2 id="roster-h" className="text-xl font-semibold">
              Roster
            </h2>
            <ul className="card divide-y divide-zinc-100 dark:divide-zinc-800">
              {team.members.map((m) => (
                <li key={m.userId} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
                  <Avatar name={m.displayName} className="size-9" />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">
                      {m.displayName}
                      {m.userId === meId && <span className="text-zinc-500"> (you)</span>}{" "}
                      <span className="chip ml-1 bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">{ROLE[m.role]}</span>
                    </p>
                    <p className="text-xs text-zinc-500">
                      {m.events.length ? m.events.map((e) => eventNames[e] ?? e).join(" · ") : "No events chosen"} · active {when(m.lastAt).toLowerCase()}
                    </p>
                  </div>
                  {team.myRole === "owner" && m.userId !== meId && (
                    <div className="flex gap-1">
                      <button
                        type="button"
                        className="btn btn-ghost px-2 py-1 text-xs"
                        disabled={pending}
                        onClick={() => start(() => setMemberRole(team.id, m.userId, m.role === "coach" ? "member" : "coach"))}
                      >
                        {m.role === "coach" ? "Make member" : "Make coach"}
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost px-2 py-1 text-xs text-red-600"
                        disabled={pending}
                        onClick={() => {
                          if (confirm(`Remove ${m.displayName} from the team?`)) start(() => setMemberRole(team.id, m.userId, "remove"));
                        }}
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </section>
  );
}

function AssignmentForm({ teamId, catalogs }: { teamId: string; catalogs: Catalog[] }) {
  const [open, setOpen] = useState(false);
  const [events, setEvents] = useState<string[]>([]);
  const [count, setCount] = useState(25);
  const [minutes, setMinutes] = useState(25);
  const [level, setLevel] = useState<Level>(3);
  const [title, setTitle] = useState("");
  const [due, setDue] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();

  if (!open)
    return (
      <button type="button" className="btn btn-primary" onClick={() => setOpen(true)}>
        + Assign a test
      </button>
    );

  return (
    <form
      className="card space-y-4 p-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!events.length) return setMsg("Pick at least one event.");
        const share = encodeShare({ events, topics: [], count, level, format: "mc", seed: (Math.random() * 2 ** 32) >>> 0 || 1, minutes, title: title.trim() || undefined });
        start(async () => {
          const err = await createAssignment({ teamId, title: title || `${events.length === 1 ? catalogs.find((c) => c.event === events[0])?.name : "Mixed"} test`, share, dueAt: due ? new Date(due + "T23:59").getTime() : null });
          if (err) setMsg(err);
          else {
            setOpen(false);
            setEvents([]);
            setTitle("");
            setDue("");
            setMsg(null);
          }
        });
      }}
    >
      <div className="flex flex-wrap gap-1.5">
        {catalogs.map((c) => (
          <button
            key={c.event}
            type="button"
            aria-pressed={events.includes(c.event)}
            onClick={() => setEvents((cur) => (cur.includes(c.event) ? cur.filter((x) => x !== c.event) : [...cur, c.event]))}
            className={`rounded-full border px-2.5 py-1 text-xs ${events.includes(c.event) ? "border-brand-500 bg-brand-600 text-white" : "border-zinc-300 dark:border-zinc-700"}`}
          >
            {c.name}
          </button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">
          Title
          <input className="input mt-1" maxLength={100} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Week 4 practice test" />
        </label>
        <label className="text-sm">
          Due (optional)
          <input className="input mt-1" type="date" value={due} onChange={(e) => setDue(e.target.value)} />
        </label>
        <label className="text-sm">
          Questions
          <select className="input mt-1" value={count} onChange={(e) => setCount(Number(e.target.value))}>
            {[10, 15, 20, 25, 30, 40, 50, 75, 100].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          Time limit
          <select className="input mt-1" value={minutes} onChange={(e) => setMinutes(Number(e.target.value))}>
            {[0, 10, 15, 20, 25, 30, 40, 50].map((n) => (
              <option key={n} value={n}>
                {n ? `${n} minutes` : "Untimed"}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          Level
          <select className="input mt-1" value={level} onChange={(e) => setLevel(Number(e.target.value) as Level)}>
            {([1, 2, 3] as const).map((l) => (
              <option key={l} value={l}>
                {LEVEL_NAMES[l]}
              </option>
            ))}
          </select>
        </label>
      </div>
      {msg && <p className="text-sm text-red-600">{msg}</p>}
      <div className="flex gap-2">
        <button className="btn btn-primary" disabled={pending}>
          {pending ? "Assigning…" : "Assign"}
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>
          Cancel
        </button>
      </div>
    </form>
  );
}
