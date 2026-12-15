"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Segmented } from "@/components/ui/controls";
import { BUILD_BLOCK, CATEGORIES, DIV_C_EVENTS } from "@/lib/events";

export const CATEGORY_STYLE: Record<string, string> = {
  "Life, Personal & Social Science": "bg-black/[0.05] text-zinc-700 dark:bg-white/[0.08] dark:text-zinc-300",
  "Earth & Space Science": "bg-black/[0.05] text-zinc-700 dark:bg-white/[0.08] dark:text-zinc-300",
  "Physical Science & Chemistry": "bg-black/[0.05] text-zinc-700 dark:bg-white/[0.08] dark:text-zinc-300",
  "Technology & Engineering": "bg-black/[0.05] text-zinc-700 dark:bg-white/[0.08] dark:text-zinc-300",
  "Inquiry & Nature of Science": "bg-black/[0.05] text-zinc-700 dark:bg-white/[0.08] dark:text-zinc-300",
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
      <div className="flex flex-wrap items-center gap-3">
        <input
          className="input max-w-sm"
          type="search"
          placeholder="Search events…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Search events"
        />
        <Segmented
          label="Show"
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: `All ${DIV_C_EVENTS.length}` },
            { value: "mine", label: `Mine (${mine.length})` },
            { value: "study", label: "Study" },
            { value: "build", label: "Build" },
          ]}
        />
      </div>

      {CATEGORIES.map((cat) => {
        const es = list.filter((e) => e.category === cat);
        if (!es.length) return null;
        return (
          <section key={cat} className="space-y-3">
            <h2 className="text-xl font-semibold">{cat}</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {es.map((e) => {
                const c = counts[e.slug];
                return (
                  <Link key={e.slug} href={e.href} className="card card-hover group flex flex-col gap-2 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold leading-tight">{e.name}</span>
                      {mine.includes(e.slug) && <span className="chip shrink-0 bg-brand-600/10 text-brand-700 dark:bg-brand-400/15 dark:text-brand-300">Mine</span>}
                    </div>
                    <p className="line-clamp-2 text-sm text-zinc-600 dark:text-zinc-400">{e.description}</p>
                    <p className="mt-auto pt-1 text-[13px] text-zinc-500">{meta(e.block, c)}</p>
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

/** "184 questions · 127 tests · Block 1" — one quiet line instead of a row of chips. */
function meta(block: number, c: EventCounts | undefined): string {
  if (block === BUILD_BLOCK) return "Build event · rules & design guide";
  const parts: string[] = [];
  if (c?.questions) parts.push(`${c.questions} questions${c.generators ? " + worked problems" : ""}`);
  else if (c?.generators) parts.push("Worked problems");
  if (c?.tools) parts.push(`${c.tools} tools`);
  if (c?.tests) parts.push(`${c.tests} tests`);
  parts.push(`Block ${block}`);
  return parts.join(" · ");
}
