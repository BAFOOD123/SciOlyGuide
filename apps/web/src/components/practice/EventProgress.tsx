import Link from "next/link";
import type { EventStats } from "@sciolyguide/qbank";

const pct = (c: number, n: number) => (n ? Math.round((c / n) * 100) : 0);
/** One accent for every bar; the number beside it carries the meaning. */
const bar = (_p: number) => "bg-brand-600";

const MODE_LABEL: Record<string, string> = { practice: "Practice", test: "Timed test", unlimited: "Unlimited", review: "Review" };

function ago(ms: number): string {
  const s = Math.max(0, (Date.now() - ms) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  const d = Math.floor(s / 86400);
  return d === 1 ? "yesterday" : `${d} days ago`;
}

/** Progress card for one event's question bank (no data fetching; app + demo). */
export function EventProgress({ stats, practiceHref, mistakesHref }: { stats: EventStats; practiceHref: string; mistakesHref?: string }) {
  if (!stats.answered)
    return (
      <section className="card p-5 text-sm text-zinc-600 dark:text-zinc-400">
        <h2 className="mb-1 text-base font-semibold text-zinc-900 dark:text-zinc-100">Your progress</h2>
        Answer a few questions and your accuracy by topic, weak spots and history will show up here.
      </section>
    );

  const rows = stats.byGroup.length > 1 ? stats.byGroup.map((g) => ({ key: g.group, label: g.group, n: g.answered, c: g.correct })) : null;
  const topicRows = stats.byTopic.filter((t) => t.answered > 0).sort((a, b) => a.correct / a.answered - b.correct / b.answered);
  const coverage = stats.byTopic.length ? Math.round(((stats.byTopic.length - stats.untouched.length) / stats.byTopic.length) * 100) : 0;

  return (
    <section className="card space-y-5 p-5" aria-labelledby="progress-h">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="progress-h" className="text-lg font-semibold">
          Your progress
        </h2>
        {stats.lastAt && <span className="text-xs text-zinc-500">Last practiced {ago(stats.lastAt)}</span>}
      </div>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["Answered", String(stats.answered)],
          ["Accuracy", `${Math.round(stats.accuracy * 100)}%`],
          ["Best test", stats.bestTestPct == null ? "—" : `${stats.bestTestPct}%`],
          ["Topics covered", `${coverage}%`],
        ].map(([k, v]) => (
          <div key={k} className="rounded-xl bg-zinc-50 p-3 dark:bg-zinc-800/50">
            <dt className="text-xs text-zinc-500">{k}</dt>
            <dd className="text-2xl font-semibold tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-5 md:grid-cols-2">
        <div>
          <h3 className="mb-2 text-sm font-semibold">{rows ? "Accuracy by area" : "Accuracy by topic"}</h3>
          <ul className="space-y-2">
            {(rows ?? topicRows.slice(0, 8).map((t) => ({ key: t.topic, label: t.label, n: t.answered, c: t.correct }))).map((r) => {
              const p = pct(r.c, r.n);
              return (
                <li key={r.key} className="text-sm">
                  <div className="mb-1 flex justify-between gap-2">
                    <span className="truncate">{r.label}</span>
                    <span className="shrink-0 tabular-nums text-zinc-500">{r.n ? `${p}% · ${r.n}` : "—"}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                    <div className={`h-full rounded-full ${bar(p)}`} style={{ width: `${r.n ? p : 0}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="space-y-4">
          {stats.weakest.length > 0 && (
            <div>
              <h3 className="mb-2 text-sm font-semibold">Focus next</h3>
              <div className="flex flex-wrap gap-1.5">
                {stats.weakest.map((t) => (
                  <Link
                    key={t.topic}
                    href={`${practiceHref}${practiceHref.includes("?") ? "&" : "?"}topics=${encodeURIComponent(t.topic)}`}
                    className="chip bg-black/[0.05] py-1 text-zinc-800 transition-colors hover:bg-black/[0.09] dark:bg-white/[0.08] dark:text-zinc-200 dark:hover:bg-white/[0.12]"
                  >
                    {t.label}
                    <span className="tabular-nums text-red-600 dark:text-red-400">{pct(t.correct, t.answered)}%</span>
                  </Link>
                ))}
              </div>
            </div>
          )}
          {stats.untouched.length > 0 && (
            <div>
              <h3 className="mb-2 text-sm font-semibold">Not tried yet</h3>
              <div className="flex flex-wrap gap-1.5">
                {stats.untouched.slice(0, 8).map((t) => (
                  <Link
                    key={t.topic}
                    href={`${practiceHref}${practiceHref.includes("?") ? "&" : "?"}topics=${encodeURIComponent(t.topic)}`}
                    className="chip py-1 text-zinc-600 ring-1 ring-inset ring-black/[0.08] transition-colors hover:bg-black/[0.04] dark:text-zinc-300 dark:ring-white/[0.12] dark:hover:bg-white/[0.06]"
                  >
                    {t.label}
                  </Link>
                ))}
                {stats.untouched.length > 8 && <span className="chip text-zinc-500">+{stats.untouched.length - 8} more</span>}
              </div>
            </div>
          )}
          {stats.mistakes > 0 && mistakesHref && (
            <Link href={mistakesHref} className="flex items-center justify-between rounded-xl bg-black/[0.04] px-3 py-2.5 text-sm transition-colors hover:bg-black/[0.07] dark:bg-white/[0.06] dark:hover:bg-white/[0.09]">
              <span>
                <strong>{stats.mistakes}</strong> question{stats.mistakes === 1 ? "" : "s"} to re-learn
              </span>
              <span className="font-medium text-brand-700 dark:text-brand-300">Review mistakes ›</span>
            </Link>
          )}
        </div>
      </div>

      {stats.recent.length > 0 && (
        <div>
          <h3 className="mb-2 text-sm font-semibold">Recent</h3>
          <ul className="divide-y divide-zinc-200 text-sm dark:divide-zinc-800">
            {stats.recent.slice(0, 6).map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 py-2">
                <span className="min-w-0 truncate">
                  {r.title ?? MODE_LABEL[r.mode]}
                  {r.events.length > 1 && <span className="text-zinc-500"> · {r.events.length} events</span>}
                </span>
                <span className="flex shrink-0 items-center gap-3 text-zinc-500">
                  <span className="tabular-nums font-medium text-zinc-800 dark:text-zinc-200">
                    {r.score}/{r.total}
                  </span>
                  <span className="hidden sm:inline">{ago(r.finishedAt)}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
