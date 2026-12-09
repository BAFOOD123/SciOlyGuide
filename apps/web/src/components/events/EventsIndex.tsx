"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { BUILD_BLOCK, CATEGORIES, DIV_C_EVENTS } from "@/lib/events";

export const CATEGORY_STYLE: Record<string, string> = {
  "Life, Personal & Social Science": "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200",
  "Earth & Space Science": "bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-200",
  "Physical Science & Chemistry": "bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200",
  "Technology & Engineering": "bg-rose-100 text-rose-800 dark:bg-rose-900/50 dark:text-rose-200",
  "Inquiry & Nature of Science": "bg-violet-100 text-violet-800 dark:bg-violet-900/50 dark:text-violet-200",
};

export interface EventCounts {
  questions: number;
  generators: number;
  tools: number;
  /** Official invitational tests indexed for the event. */
  tests: number;
}

/** Every Division C event, searchable and grouped by category. */
export function EventsIndex({ mine, counts }: { mine: string[]; counts: Record<string, EventCounts> }) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "mine" | "study" | "build">("all");
  const query = q.trim().toLowerCase();
  const list = useMemo(
    () =>
      DIV_C_EVENTS.filter((e) => {
        if (filter === "mine" && !mine.includes(e.slug)) return false;
        if (filter === "build" && !e.build) return false;
        if (filter === "study" && e.build) return false;
        return !query || [e.name, e.description, e.category].some((s) => s.toLowerCase().includes(query));
      }),
    [query, filter, mine],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <input
          className="input max-w-sm"
          type="search"
          placeholder="Search events…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Search events"
        />
        {(
          [
            ["all", `All ${DIV_C_EVENTS.length}`],
            ["mine", `My events (${mine.length})`],
            ["study", "Study events"],
            ["build", "Build events"],
          ] as const
        ).map(([f, l]) => (
          <button
            key={f}
            type="button"
            aria-pressed={filter === f}
            onClick={() => setFilter(f)}
            className={`rounded-full border px-3 py-1.5 text-sm ${filter === f ? "border-brand-500 bg-brand-600 text-white" : "border-zinc-300 dark:border-zinc-700"}`}
          >
            {l}
          </button>
        ))}
      </div>

      {CATEGORIES.map((cat) => {
        const es = list.filter((e) => e.category === cat);
        if (!es.length) return null;
        return (
          <section key={cat} className="space-y-3">
            <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-zinc-500">
              <span className={`size-2.5 rounded-full ${CATEGORY_STYLE[cat]?.split(" ")[0]}`} aria-hidden />
              {cat}
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {es.map((e) => {
                const c = counts[e.slug];
                return (
                  <Link key={e.slug} href={e.href} className="card group flex flex-col gap-2 p-4 transition hover:border-brand-400 hover:shadow">
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold leading-tight group-hover:text-brand-700 dark:group-hover:text-brand-300">{e.name}</span>
                      {mine.includes(e.slug) && <span className="chip shrink-0 bg-brand-100 text-brand-800 dark:bg-brand-900/60 dark:text-brand-200">Mine</span>}
                    </div>
                    <p className="line-clamp-2 text-sm text-zinc-600 dark:text-zinc-400">{e.description}</p>
                    <div className="mt-auto flex flex-wrap gap-1.5 pt-1 text-[11px]">
                      <span className="chip bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                        {e.block === BUILD_BLOCK ? "Build" : `Block ${e.block}`}
                      </span>
                      {c?.questions ? <span className="chip bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">{c.questions} questions</span> : null}
                      {c?.generators ? <span className="chip bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200">∞ worked problems</span> : null}
                      {c?.tools ? <span className="chip bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">{c.tools} tools</span> : null}
                      {c?.tests ? <span className="chip bg-violet-50 text-violet-800 dark:bg-violet-950/50 dark:text-violet-200">{c.tests} real tests</span> : null}
                      {e.block === BUILD_BLOCK ? <span className="chip bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">Rules & build guide</span> : null}
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        );
      })}
      {!list.length && <p className="card p-6 text-sm text-zinc-500">No events match.</p>}
    </div>
  );
}
