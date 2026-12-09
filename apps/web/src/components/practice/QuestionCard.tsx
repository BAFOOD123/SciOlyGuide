"use client";

import { useEffect, useRef, useState } from "react";
import { LEVEL_NAMES, type QuizItem, type Response } from "@sciolyguide/qbank";
import { FigureView, RichText, TableView } from "./RichText";
import { reportQuestion } from "@/app/practice/actions";

export interface Labels {
  events: Record<string, string>;
  topics: Record<string, string>;
}

const LETTERS = "ABCDEFGH";

export function topicName(labels: Labels, item: Pick<QuizItem, "event" | "topic">): string {
  return labels.topics[`${item.event}:${item.topic}`] ?? item.topic;
}

/**
 * One question. `reveal` shows the answer and explanation (practice feedback or
 * the post-test review); otherwise the student can change their answer.
 */
export function QuestionCard({
  item,
  index,
  total,
  labels,
  response,
  onResponse,
  onSubmit,
  reveal,
  correct,
  overridden,
  onOverride,
  bookmarked,
  onBookmark,
  flagged,
  onFlag,
  showEvent,
  autoFocus,
  browse,
}: {
  item: QuizItem;
  index: number;
  total?: number;
  labels: Labels;
  response: Response | null;
  onResponse?: (r: Response) => void;
  /** Enter in a text field. */
  onSubmit?: () => void;
  reveal: boolean;
  correct?: boolean;
  overridden?: boolean;
  onOverride?: () => void;
  bookmarked?: boolean;
  onBookmark?: () => void;
  flagged?: boolean;
  onFlag?: () => void;
  showEvent?: boolean;
  autoFocus?: boolean;
  /** Browsing a saved list: reveal shows the answer without right/wrong styling. */
  browse?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [reporting, setReporting] = useState(false);
  useEffect(() => {
    if (autoFocus && !reveal && (item.kind === "numeric" || item.kind === "text")) inputRef.current?.focus();
  }, [autoFocus, reveal, item.qid, item.kind]);

  const pick = (i: number) => {
    if (reveal || !onResponse) return;
    if (item.kind === "multi") {
      const cur = new Set(response?.multi ?? []);
      if (cur.has(i)) cur.delete(i);
      else cur.add(i);
      onResponse({ multi: [...cur].sort((a, b) => a - b) });
    } else onResponse({ choice: i });
  };

  const answerSet = new Set(item.answer ?? []);
  const chosen = new Set(item.kind === "multi" ? (response?.multi ?? []) : response?.choice != null ? [response.choice] : []);
  const isRight = browse || overridden || correct;

  return (
    <article className="card overflow-hidden" aria-labelledby={`q-${item.qid}`}>
      <div className="flex flex-wrap items-center gap-2 border-b border-zinc-200 px-5 py-3 text-xs dark:border-zinc-800">
        <span className="font-semibold text-zinc-700 dark:text-zinc-300">
          Question {index + 1}
          {total ? <span className="font-normal text-zinc-500"> of {total}</span> : null}
        </span>
        {showEvent && <span className="chip bg-brand-50 text-brand-800 dark:bg-brand-950/60 dark:text-brand-200">{labels.events[item.event] ?? item.event}</span>}
        <span className="chip bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">{topicName(labels, item)}</span>
        {item.level > 1 && <span className="chip bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-200">{LEVEL_NAMES[item.level]}+</span>}
        {item.source === "generated" && (
          <span className="chip bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200" title="A calculation problem with fresh numbers each time, solved and checked by the app">
            Worked problem
          </span>
        )}
        <span className="ml-auto flex items-center gap-1">
          {onFlag && (
            <button
              type="button"
              onClick={onFlag}
              aria-pressed={!!flagged}
              className={`rounded-lg px-2 py-1 font-medium transition ${flagged ? "bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200" : "text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"}`}
              title="Flag for review (F)"
            >
              {flagged ? "⚑ Flagged" : "⚐ Flag"}
            </button>
          )}
          {onBookmark && (
            <button
              type="button"
              onClick={onBookmark}
              aria-pressed={!!bookmarked}
              className={`rounded-lg px-2 py-1 font-medium transition ${bookmarked ? "text-brand-700 dark:text-brand-300" : "text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"}`}
              title={bookmarked ? "Remove bookmark (B)" : "Bookmark (B)"}
            >
              {bookmarked ? "★ Saved" : "☆ Save"}
            </button>
          )}
        </span>
      </div>

      <div className="space-y-4 p-5">
        <div id={`q-${item.qid}`} className="text-[15px] leading-relaxed text-zinc-900 dark:text-zinc-100">
          <RichText text={item.prompt} />
        </div>
        {item.figure && <FigureView figure={item.figure} />}
        {item.table && <TableView table={item.table} />}

        {(item.kind === "choice" || item.kind === "multi") && (
          <div role={item.kind === "multi" ? "group" : "radiogroup"} aria-labelledby={`q-${item.qid}`} className="grid gap-2">
            {item.kind === "multi" && !reveal && <p className="text-xs font-medium text-zinc-500">Select all that apply.</p>}
            {item.choices!.map((c, i) => {
              const sel = chosen.has(i);
              const isAns = answerSet.has(i);
              let tone = "border-zinc-300 hover:border-brand-400 hover:bg-brand-50/50 dark:border-zinc-700 dark:hover:bg-brand-950/30";
              if (!reveal && sel) tone = "border-brand-500 bg-brand-50 ring-1 ring-brand-500 dark:bg-brand-950/50";
              if (reveal && isAns) tone = "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40";
              else if (reveal && sel) tone = "border-red-500 bg-red-50 dark:bg-red-950/40";
              else if (reveal) tone = "border-zinc-200 opacity-70 dark:border-zinc-800";
              return (
                <button
                  key={i}
                  type="button"
                  role={item.kind === "multi" ? "checkbox" : "radio"}
                  aria-checked={sel}
                  disabled={reveal || !onResponse}
                  onClick={() => pick(i)}
                  className={`flex w-full items-start gap-3 rounded-xl border px-3.5 py-2.5 text-left text-[15px] transition disabled:cursor-default ${tone}`}
                >
                  <span
                    className={`mt-0.5 grid size-6 shrink-0 place-items-center ${item.kind === "multi" ? "rounded-md" : "rounded-full"} border text-xs font-bold ${
                      sel ? "border-brand-600 bg-brand-600 text-white" : "border-zinc-300 text-zinc-500 dark:border-zinc-600"
                    } ${reveal && isAns ? "!border-emerald-600 !bg-emerald-600 !text-white" : ""}`}
                    aria-hidden
                  >
                    {LETTERS[i]}
                  </span>
                  <span className="min-w-0 flex-1">
                    <RichText text={c} />
                  </span>
                  {reveal && isAns && <span className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">✓</span>}
                  {reveal && sel && !isAns && <span className="text-sm font-semibold text-red-600 dark:text-red-400">✗</span>}
                </button>
              );
            })}
          </div>
        )}

        {(item.kind === "numeric" || item.kind === "text") && (
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-500" htmlFor={`in-${item.qid}`}>
              {item.kind === "numeric" ? "Your answer (a number; 4.2e5 or 4.2×10^5 both work)" : "Your answer"}
            </label>
            <div className="flex items-center gap-2">
              <input
                ref={inputRef}
                id={`in-${item.qid}`}
                className={`input max-w-sm text-base ${reveal ? (isRight ? "border-emerald-500" : "border-red-500") : ""}`}
                value={response?.text ?? ""}
                disabled={reveal || !onResponse}
                inputMode={item.kind === "numeric" ? "decimal" : "text"}
                autoComplete="off"
                spellCheck={false}
                onChange={(e) => onResponse?.({ text: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    onSubmit?.();
                  }
                }}
              />
              {item.numeric?.unit && <span className="text-sm text-zinc-600 dark:text-zinc-400">{item.numeric.unit}</span>}
            </div>
            {item.kind === "numeric" && !reveal && <p className="text-xs text-zinc-400">Within ±{Math.round((item.numeric?.tol ?? 0.02) * 100)}% counts as correct.</p>}
          </div>
        )}

        {reveal && (
          <div
            className={`rounded-xl border p-4 text-sm ${
              isRight ? "border-emerald-200 bg-emerald-50/70 dark:border-emerald-900 dark:bg-emerald-950/30" : "border-red-200 bg-red-50/70 dark:border-red-900 dark:bg-red-950/30"
            }`}
            role="status"
          >
            <p className={`font-semibold ${isRight ? "text-emerald-800 dark:text-emerald-200" : "text-red-800 dark:text-red-200"}`}>
              {browse ? "Answer" : isRight ? (overridden ? "Counted as correct" : "Correct") : response && (response.choice != null || response.multi?.length || response.text?.trim()) ? "Not quite" : "Not answered"}
            </p>
            {browse || !isRight || item.kind === "numeric" || item.kind === "text" ? (
              <p className="mt-1 text-zinc-800 dark:text-zinc-200">
                <span className="text-zinc-500">Answer:</span> <strong>{item.answerText}</strong>
              </p>
            ) : null}
            <div className="mt-2 text-zinc-700 dark:text-zinc-300">
              <RichText text={item.explanation} />
            </div>
            {!isRight && onOverride && (item.kind === "numeric" || item.kind === "text") && response?.text?.trim() && (
              <button type="button" onClick={onOverride} className="mt-3 text-xs font-medium text-brand-700 underline-offset-2 hover:underline dark:text-brand-300">
                My answer means the same thing — count it as correct
              </button>
            )}
            {item.credit && <p className="mt-2 text-xs text-zinc-500">{item.credit}</p>}
            <div className="mt-3 border-t border-zinc-200/70 pt-2 dark:border-zinc-800">
              {reporting ? (
                <ReportForm qid={item.qid} onDone={() => setReporting(false)} />
              ) : (
                <button type="button" onClick={() => setReporting(true)} className="text-xs text-zinc-500 hover:text-zinc-800 hover:underline dark:hover:text-zinc-200">
                  Report a problem with this question
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </article>
  );
}

function ReportForm({ qid, onDone }: { qid: string; onDone: () => void }) {
  const [reason, setReason] = useState<"wrong-answer" | "unclear" | "typo" | "outdated" | "other">("wrong-answer");
  const [detail, setDetail] = useState("");
  const [sent, setSent] = useState(false);
  if (sent) return <p className="text-xs text-emerald-700 dark:text-emerald-300">Thanks — we review every report and fix the question.</p>;
  return (
    <form
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        void reportQuestion({ qid, reason, detail }).catch(() => {});
        setSent(true);
      }}
    >
      <div className="flex flex-wrap gap-1.5 text-xs">
        {(
          [
            ["wrong-answer", "Wrong answer"],
            ["unclear", "Unclear"],
            ["typo", "Typo"],
            ["outdated", "Not on 2027 rules"],
            ["other", "Other"],
          ] as const
        ).map(([v, l]) => (
          <button
            key={v}
            type="button"
            onClick={() => setReason(v)}
            aria-pressed={reason === v}
            className={`rounded-full border px-2.5 py-1 ${reason === v ? "border-brand-500 bg-brand-50 text-brand-800 dark:bg-brand-950/50 dark:text-brand-200" : "border-zinc-300 dark:border-zinc-700"}`}
          >
            {l}
          </button>
        ))}
      </div>
      <textarea
        className="input min-h-16 text-xs"
        placeholder="What's wrong? (optional, but a source helps)"
        value={detail}
        maxLength={1000}
        onChange={(e) => setDetail(e.target.value)}
      />
      <div className="flex gap-2">
        <button className="btn btn-primary px-3 py-1 text-xs">Send report</button>
        <button type="button" className="btn btn-ghost px-3 py-1 text-xs" onClick={onDone}>
          Cancel
        </button>
      </div>
    </form>
  );
}
