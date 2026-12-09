"use client";

import { useMemo, useState } from "react";
import { isAnswered } from "@sciolyguide/qbank";
import { QuestionCard, topicName, type Labels } from "./QuestionCard";
import type { RunResult } from "./QuizRunner";

type Filter = "all" | "missed" | "flagged" | "correct";

const fmtDur = (ms: number) => {
  const s = Math.round(ms / 1000);
  return s >= 3600 ? `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m` : `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, "0")}s`;
};

function Ring({ pct }: { pct: number }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  const color = pct >= 80 ? "text-emerald-500" : pct >= 60 ? "text-amber-500" : "text-red-500";
  return (
    <svg viewBox="0 0 80 80" className="size-24 shrink-0" aria-hidden>
      <circle cx="40" cy="40" r={r} fill="none" strokeWidth="8" className="stroke-zinc-200 dark:stroke-zinc-800" />
      <circle
        cx="40"
        cy="40"
        r={r}
        fill="none"
        strokeWidth="8"
        strokeLinecap="round"
        stroke="currentColor"
        className={color}
        strokeDasharray={`${(pct / 100) * c} ${c}`}
        transform="rotate(-90 40 40)"
      />
      <text x="40" y="45" textAnchor="middle" className="fill-zinc-900 text-[17px] font-bold dark:fill-zinc-100">
        {pct}%
      </text>
    </svg>
  );
}

export function QuizReview({
  result,
  labels,
  bookmarks,
  onToggleBookmark,
  onRetryMissed,
  onAgain,
  onShare,
  backHref,
  backLabel,
}: {
  result: RunResult;
  labels: Labels;
  bookmarks: ReadonlySet<string>;
  onToggleBookmark: (qid: string) => void;
  onRetryMissed?: (qids: string[]) => void;
  onAgain: () => void;
  onShare?: () => void;
  backHref?: string;
  backLabel?: string;
}) {
  const { items, responses, correct, flags, meta } = result;
  const [filter, setFilter] = useState<Filter>(() => (correct.some((c) => !c) ? "missed" : "all"));
  const isTest = meta.mode === "test";
  const answered = items.map((it, i) => isAnswered(it, responses[i]));
  const total = isTest ? items.length : answered.filter(Boolean).length;
  const score = correct.filter((c, i) => c && (isTest || answered[i])).length;
  const pct = total ? Math.round((score / total) * 100) : 0;
  const skipped = answered.filter((a) => !a).length;

  const byTopic = useMemo(() => {
    const m = new Map<string, { label: string; n: number; ok: number }>();
    items.forEach((it, i) => {
      if (!isTest && !answered[i]) return;
      const key = `${it.event}:${it.topic}`;
      const t = m.get(key) ?? m.set(key, { label: (meta.events.length > 1 ? `${labels.events[it.event] ?? it.event} · ` : "") + topicName(labels, it), n: 0, ok: 0 }).get(key)!;
      t.n++;
      if (correct[i]) t.ok++;
    });
    return [...m.values()].sort((a, b) => a.ok / a.n - b.ok / b.n);
  }, [items, answered, correct, isTest, labels, meta.events.length]);

  const missedIds = items.filter((_, i) => !correct[i]).map((it) => it.qid);
  const visible = items
    .map((it, i) => ({ it, i }))
    .filter(({ i }) => (filter === "all" ? true : filter === "missed" ? !correct[i] : filter === "flagged" ? flags[i] : correct[i]));

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <section className="card flex flex-wrap items-center gap-6 p-6">
        <Ring pct={pct} />
        <div className="min-w-0 flex-1 space-y-1">
          <p className="text-sm font-medium text-brand-700 dark:text-brand-300">
            {meta.title ?? (isTest ? "Timed test" : meta.mode === "unlimited" ? "Unlimited session" : meta.mode === "review" ? "Review" : "Practice set")} complete
          </p>
          <h2 className="text-2xl font-bold tracking-tight">
            {score} of {total} correct
          </h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {fmtDur(result.durationMs)}
            {skipped ? ` · ${skipped} ${isTest ? "left blank" : "skipped"}` : ""} · saved to your progress
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {pct >= 90 ? "Excellent — you're tournament-ready on this material." : pct >= 75 ? "Solid. Review the misses below and you'll lock these in." : pct >= 50 ? "Good start. Re-drill the weak topics below." : "Tough set — read the explanations, then retry the ones you missed."}
          </p>
        </div>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto sm:flex-col">
          {onRetryMissed && missedIds.length > 0 && (
            <button type="button" className="btn btn-primary" onClick={() => onRetryMissed(missedIds)}>
              Retry {missedIds.length} missed
            </button>
          )}
          <button type="button" className="btn btn-secondary" onClick={onAgain}>
            New {isTest ? "test" : "set"}
          </button>
          {onShare && (
            <button type="button" className="btn btn-ghost" onClick={onShare}>
              Share this test
            </button>
          )}
          {backHref && (
            <a href={backHref} className="btn btn-ghost">
              {backLabel ?? "Back"}
            </a>
          )}
        </div>
      </section>

      {byTopic.length > 1 && (
        <section className="card p-5">
          <h3 className="mb-3 font-semibold">By topic</h3>
          <ul className="space-y-2">
            {byTopic.map((t) => {
              const p = Math.round((t.ok / t.n) * 100);
              return (
                <li key={t.label} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 text-sm sm:grid-cols-[14rem_1fr_auto]">
                  <span className="truncate">{t.label}</span>
                  <span className="order-3 col-span-2 h-2 overflow-hidden rounded-full bg-zinc-200 sm:order-none sm:col-span-1 dark:bg-zinc-800">
                    <span className={`block h-full rounded-full ${p >= 80 ? "bg-emerald-500" : p >= 60 ? "bg-amber-500" : "bg-red-500"}`} style={{ width: `${p}%` }} />
                  </span>
                  <span className="tabular-nums text-zinc-500">
                    {t.ok}/{t.n}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="mr-auto font-semibold">Questions</h3>
          {(
            [
              ["missed", `Missed (${items.filter((_, i) => !correct[i]).length})`],
              ["correct", `Correct (${score})`],
              ...(flags.some(Boolean) ? [["flagged", `Flagged (${flags.filter(Boolean).length})`] as const] : []),
              ["all", `All (${items.length})`],
            ] as const
          ).map(([f, l]) => (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => setFilter(f as Filter)}
              className={`rounded-full border px-3 py-1 text-xs font-medium ${filter === f ? "border-brand-500 bg-brand-600 text-white" : "border-zinc-300 dark:border-zinc-700"}`}
            >
              {l}
            </button>
          ))}
        </div>
        {visible.length === 0 && <p className="card p-5 text-sm text-zinc-500">Nothing here — nice.</p>}
        {visible.map(({ it, i }) => (
          <QuestionCard
            key={it.qid + i}
            item={it}
            index={i}
            total={items.length}
            labels={labels}
            response={responses[i] ?? null}
            reveal
            correct={correct[i]}
            bookmarked={bookmarks.has(it.qid)}
            onBookmark={() => onToggleBookmark(it.qid)}
            showEvent={meta.events.length > 1}
          />
        ))}
      </section>
    </div>
  );
}
