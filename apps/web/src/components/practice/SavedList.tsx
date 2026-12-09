"use client";

import { useMemo, useState } from "react";
import type { Catalog, QuizItem } from "@sciolyguide/qbank";
import { toggleBookmark } from "@/app/practice/actions";
import { QuestionCard } from "./QuestionCard";
import { labelsFor, PracticeApp } from "./PracticeApp";

/**
 * Bookmarked (or missed) questions, grouped by event: browse with answers
 * hidden or shown, remove bookmarks, or practice them as a set.
 */
export function SavedList({
  title,
  items,
  catalogs,
  bookmarked,
  removable,
  emptyText,
}: {
  title: string;
  items: QuizItem[];
  catalogs: Catalog[];
  bookmarked: string[];
  /** Bookmarks page: the star removes items from the list. */
  removable?: boolean;
  emptyText: string;
}) {
  const labels = useMemo(() => labelsFor(catalogs), [catalogs]);
  const [marks, setMarks] = useState(() => new Set(bookmarked));
  const [event, setEvent] = useState<string>("all");
  const [showAnswers, setShowAnswers] = useState(false);
  const [practicing, setPracticing] = useState<string[] | null>(null);
  const [q, setQ] = useState("");

  const events = [...new Set(items.map((i) => i.event))];
  const visible = items.filter(
    (i) => (!removable || marks.has(i.qid)) && (event === "all" || i.event === event) && (!q.trim() || i.prompt.toLowerCase().includes(q.trim().toLowerCase())),
  );

  const toggle = (qid: string) => {
    setMarks((cur) => {
      const n = new Set(cur);
      if (n.has(qid)) n.delete(qid);
      else n.add(qid);
      return n;
    });
    void toggleBookmark(qid).catch(() => {});
  };

  if (practicing)
    return (
      <div className="space-y-4">
        <button type="button" className="text-sm text-zinc-500 hover:underline" onClick={() => setPracticing(null)}>
          ← Back to the list
        </button>
        <PracticeApp catalogs={catalogs} preset={{ title, ids: practicing }} bookmarked={[...marks]} />
      </div>
    );

  if (!items.length) return <p className="card p-6 text-zinc-600 dark:text-zinc-400">{emptyText}</p>;

  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-center gap-3 p-4">
        <select className="input w-auto" value={event} onChange={(e) => setEvent(e.target.value)} aria-label="Event">
          <option value="all">All events ({items.length})</option>
          {events.map((e) => (
            <option key={e} value={e}>
              {labels.events[e] ?? e} ({items.filter((i) => i.event === e).length})
            </option>
          ))}
        </select>
        <input className="input w-auto min-w-40 flex-1" placeholder="Search questions…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="size-4 accent-brand-600" checked={showAnswers} onChange={(e) => setShowAnswers(e.target.checked)} />
          Show answers
        </label>
        <button type="button" className="btn btn-primary" disabled={!visible.length} onClick={() => setPracticing(visible.map((i) => i.qid))}>
          Practice {visible.length}
        </button>
      </div>
      {visible.map((it, i) => (
        <QuestionCard
          key={it.qid}
          item={it}
          index={i}
          labels={labels}
          response={null}
          reveal={showAnswers}
          browse
          bookmarked={marks.has(it.qid)}
          onBookmark={() => toggle(it.qid)}
          showEvent
        />
      ))}
      {!visible.length && <p className="card p-5 text-sm text-zinc-500">No questions match.</p>}
    </div>
  );
}
