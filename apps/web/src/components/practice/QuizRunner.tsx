"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { grade, isAnswered, type QuizItem, type Response } from "@sciolyguide/qbank";
import { QuestionCard, type Labels } from "./QuestionCard";
import { saveProgress } from "@/app/practice/actions";

export type RunMode = "practice" | "test" | "unlimited" | "review";

export interface RunMeta {
  runId: string;
  mode: RunMode;
  events: string[];
  /** Share code (or a description) so the run can be retaken. */
  config: string;
  title?: string;
  assignmentId?: string;
  startedAt: number;
  /** Test deadline (ms), or null when untimed. */
  endsAt: number | null;
}

export interface RunSnapshot {
  meta: RunMeta;
  items: QuizItem[];
  responses: (Response | null)[];
  revealed: boolean[];
  overrides: boolean[];
  flags: boolean[];
  idx: number;
  /** Indexes already sent to the server. */
  saved: number[];
}

export interface RunResult {
  meta: RunMeta;
  items: QuizItem[];
  responses: (Response | null)[];
  correct: boolean[];
  flags: boolean[];
  durationMs: number;
}

const ACTIVE_KEY = "sog-active-run-v1";

export function loadActiveRun(): RunSnapshot | null {
  try {
    const raw = localStorage.getItem(ACTIVE_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as RunSnapshot;
    // Drop stale runs (over 12 hours old).
    if (!s?.meta || Date.now() - s.meta.startedAt > 12 * 3600_000) return null;
    return s;
  } catch {
    return null;
  }
}

export function clearActiveRun() {
  try {
    localStorage.removeItem(ACTIVE_KEY);
  } catch {}
}

const fmtClock = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${r}` : `${m}:${r}`;
};

function isTyping(t: EventTarget | null) {
  const el = t as HTMLElement | null;
  return !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable);
}

export function QuizRunner({
  initial,
  labels,
  bookmarks,
  onToggleBookmark,
  onFinish,
  onExit,
  fetchMore,
}: {
  initial: RunSnapshot;
  labels: Labels;
  bookmarks: ReadonlySet<string>;
  onToggleBookmark: (qid: string) => void;
  onFinish: (r: RunResult) => void;
  onExit: () => void;
  /** Unlimited mode: load the next batch (excluding ids already seen). */
  fetchMore?: (seen: string[]) => Promise<QuizItem[]>;
}) {
  const meta = initial.meta;
  const isTest = meta.mode === "test";
  const [items, setItems] = useState<QuizItem[]>(initial.items);
  const [responses, setResponses] = useState<(Response | null)[]>(initial.responses);
  const [revealed, setRevealed] = useState<boolean[]>(initial.revealed);
  const [overrides, setOverrides] = useState<boolean[]>(initial.overrides);
  const [flags, setFlags] = useState<boolean[]>(initial.flags);
  const [idx, setIdx] = useState(initial.idx);
  const [now, setNow] = useState(() => Date.now());
  const [confirming, setConfirming] = useState(false);
  const [exhausted, setExhausted] = useState(false);
  const saved = useRef(new Set(initial.saved));
  const pending = useRef<{ key: string; qid: string; correct: boolean }[]>([]);
  const flushTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const loadingMore = useRef(false);
  const finished = useRef(false);

  const correctness = useMemo(() => items.map((it, i) => overrides[i] || grade(it, responses[i])), [items, responses, overrides]);

  /* ------------------------------ Persistence ------------------------------ */

  const totals = useCallback(() => {
    if (isTest) return { total: items.length, score: correctness.filter(Boolean).length };
    const done = items.map((_, i) => saved.current.has(i) || pending.current.some((p) => p.key === String(i)));
    let total = 0;
    let score = 0;
    done.forEach((d, i) => {
      if (d) {
        total++;
        if (correctness[i]) score++;
      }
    });
    return { total, score };
  }, [isTest, items, correctness]);

  const flush = useCallback(() => {
    if (flushTimer.current) clearTimeout(flushTimer.current);
    flushTimer.current = null;
    const batch = pending.current.splice(0);
    if (!batch.length && !isTest) return;
    const t = totals();
    void saveProgress({
      runId: meta.runId,
      events: meta.events,
      mode: meta.mode,
      config: meta.config,
      title: meta.title ?? null,
      assignmentId: meta.assignmentId ?? null,
      startedAt: meta.startedAt,
      durationMs: Math.max(0, Date.now() - meta.startedAt),
      total: t.total,
      score: t.score,
      answers: batch,
    }).catch(() => {
      // Keep them for the next try.
      pending.current.unshift(...batch);
    });
  }, [meta, isTest, totals]);

  /** Queue a finished (answered + revealed) question for saving. */
  const commit = useCallback(
    (i: number) => {
      if (isTest || saved.current.has(i) || !isAnswered(items[i]!, responses[i])) return;
      saved.current.add(i);
      pending.current.push({ key: String(i), qid: items[i]!.qid, correct: !!correctness[i] });
      if (flushTimer.current) clearTimeout(flushTimer.current);
      flushTimer.current = setTimeout(flush, 2500);
    },
    [isTest, items, responses, correctness, flush],
  );

  // Autosave the in-progress run locally so a refresh doesn't lose it.
  useEffect(() => {
    if (finished.current) return;
    try {
      const snap: RunSnapshot = { meta, items, responses, revealed, overrides, flags, idx, saved: [...saved.current] };
      localStorage.setItem(ACTIVE_KEY, JSON.stringify(snap));
    } catch {}
  }, [meta, items, responses, revealed, overrides, flags, idx]);

  useEffect(() => {
    const onHide = () => flush();
    window.addEventListener("pagehide", onHide);
    return () => window.removeEventListener("pagehide", onHide);
  }, [flush]);

  /* -------------------------------- Actions -------------------------------- */

  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    if (isTest) {
      items.forEach((it, i) => {
        if (isAnswered(it, responses[i])) pending.current.push({ key: String(i), qid: it.qid, correct: !!correctness[i] });
      });
    } else {
      items.forEach((it, i) => {
        if (revealed[i] && !saved.current.has(i) && isAnswered(it, responses[i])) {
          saved.current.add(i);
          pending.current.push({ key: String(i), qid: it.qid, correct: !!correctness[i] });
        }
      });
    }
    flush();
    clearActiveRun();
    // Practice-style runs only review what was reached.
    const upto = isTest ? items.length : Math.max(idx + (revealed[idx] ? 1 : 0), revealed.lastIndexOf(true) + 1);
    onFinish({
      meta,
      items: items.slice(0, upto),
      responses: responses.slice(0, upto),
      correct: correctness.slice(0, upto),
      flags: flags.slice(0, upto),
      durationMs: Date.now() - meta.startedAt,
    });
  }, [isTest, items, responses, correctness, revealed, flags, idx, meta, flush, onFinish]);

  const setResponse = (i: number, r: Response) => {
    setResponses((cur) => cur.map((x, j) => (j === i ? r : x)));
    // Practice: a single-choice click checks immediately.
    if (!isTest && items[i]!.kind === "choice" && r.choice != null) setRevealed((cur) => cur.map((x, j) => (j === i ? true : x)));
  };

  const check = () => {
    if (isTest || revealed[idx] || !isAnswered(items[idx]!, responses[idx])) return;
    setRevealed((cur) => cur.map((x, j) => (j === idx ? true : x)));
  };

  const next = useCallback(() => {
    if (!isTest) commit(idx);
    if (idx < items.length - 1) setIdx(idx + 1);
    else if (meta.mode === "unlimited") {
      if (!exhausted) setIdx(idx + 1);
    } else if (!isTest) finish();
  }, [isTest, commit, idx, items.length, meta.mode, exhausted, finish]);

  const skip = () => {
    if (idx < items.length - 1 || meta.mode === "unlimited") setIdx(idx + 1);
    else finish();
  };

  // Unlimited: fetch the next batch before running out.
  useEffect(() => {
    if (meta.mode !== "unlimited" || !fetchMore || loadingMore.current || exhausted) return;
    if (idx < items.length - 3) return;
    loadingMore.current = true;
    fetchMore(items.map((i) => i.qid))
      .then((more) => {
        const fresh = more.filter((m) => !items.some((i) => i.qid === m.qid));
        if (!fresh.length) setExhausted(true);
        else {
          setItems((cur) => [...cur, ...fresh]);
          setResponses((cur) => [...cur, ...fresh.map(() => null)]);
          setRevealed((cur) => [...cur, ...fresh.map(() => false)]);
          setOverrides((cur) => [...cur, ...fresh.map(() => false)]);
          setFlags((cur) => [...cur, ...fresh.map(() => false)]);
        }
      })
      .catch(() => {})
      .finally(() => {
        loadingMore.current = false;
      });
  }, [meta.mode, fetchMore, idx, items, exhausted]);

  // Test clock.
  useEffect(() => {
    if (!meta.endsAt && !isTest) return;
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [meta.endsAt, isTest]);
  useEffect(() => {
    if (meta.endsAt && now >= meta.endsAt) finish();
  }, [now, meta.endsAt, finish]);

  // Keyboard shortcuts.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target) || confirming) return;
      const item = items[idx];
      if (!item) return;
      const k = e.key.toLowerCase();
      const choiceIdx = /^[1-8]$/.test(k) ? Number(k) - 1 : /^[a-h]$/.test(k) && k !== "b" && k !== "f" ? k.charCodeAt(0) - 97 : -1;
      if (choiceIdx >= 0 && item.choices && choiceIdx < item.choices.length && !(revealed[idx] && !isTest)) {
        e.preventDefault();
        if (item.kind === "multi") {
          const cur = new Set(responses[idx]?.multi ?? []);
          if (cur.has(choiceIdx)) cur.delete(choiceIdx);
          else cur.add(choiceIdx);
          setResponse(idx, { multi: [...cur].sort((a, b) => a - b) });
        } else setResponse(idx, { choice: choiceIdx });
      } else if (k === "enter") {
        e.preventDefault();
        if (isTest) setIdx(Math.min(items.length - 1, idx + 1));
        else if (revealed[idx]) next();
        else check();
      } else if (k === "arrowright") {
        if (isTest || revealed[idx]) setIdx(Math.min(items.length - 1, idx + 1));
      } else if (k === "arrowleft") {
        setIdx(Math.max(0, idx - 1));
      } else if (k === "f" && isTest) {
        setFlags((cur) => cur.map((x, j) => (j === idx ? !x : x)));
      } else if (k === "b") {
        onToggleBookmark(item.qid);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  /* --------------------------------- Render --------------------------------- */

  const item = items[idx];
  const answeredCount = items.filter((it, i) => isAnswered(it, responses[i])).length;
  const reviewedCorrect = items.filter((_, i) => revealed[i] && correctness[i] && isAnswered(items[i]!, responses[i])).length;
  const reviewedCount = items.filter((it, i) => revealed[i] && isAnswered(it, responses[i])).length;
  let streak = 0;
  for (let i = idx - (revealed[idx] ? 0 : 1); i >= 0; i--) {
    if (revealed[i] && correctness[i]) streak++;
    else break;
  }
  const remaining = meta.endsAt ? meta.endsAt - now : null;
  const unanswered = items.length - answeredCount;
  const flagged = flags.filter(Boolean).length;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      {/* Status bar */}
      <div className="sticky top-14 z-30 -mx-4 border-b border-zinc-200 bg-zinc-50/90 px-4 py-2.5 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/90">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <button type="button" onClick={onExit} className="text-sm text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100" title="Leave (your progress is kept)">
            ← Exit
          </button>
          {meta.title && <span className="hidden truncate text-sm font-semibold sm:inline">{meta.title}</span>}
          <div className="flex min-w-40 flex-1 items-center gap-2">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800" aria-hidden>
              <div
                className="h-full rounded-full bg-brand-600 transition-all"
                style={{ width: `${meta.mode === "unlimited" ? 100 : Math.round(((isTest ? answeredCount : reviewedCount) / Math.max(1, items.length)) * 100)}%` }}
              />
            </div>
            <span className="text-xs tabular-nums text-zinc-500">
              {isTest ? `${answeredCount}/${items.length} answered` : meta.mode === "unlimited" ? `${reviewedCount} done` : `${idx + 1}/${items.length}`}
            </span>
          </div>
          {!isTest && reviewedCount > 0 && (
            <span className="text-sm tabular-nums">
              <span className="font-semibold text-emerald-700 dark:text-emerald-300">{reviewedCorrect}</span>
              <span className="text-zinc-500">/{reviewedCount} correct</span>
              {streak >= 3 && <span className="ml-2 text-amber-600 dark:text-amber-400">{streak} in a row</span>}
            </span>
          )}
          {remaining != null && (
            <span
              className={`rounded-lg px-2 py-0.5 font-mono text-sm font-semibold tabular-nums ${
                remaining < 60_000 ? "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300" : remaining < 300_000 ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200" : "bg-zinc-200/70 dark:bg-zinc-800"
              }`}
              role="timer"
              aria-label="Time remaining"
            >
              {fmtClock(remaining)}
            </span>
          )}
          {isTest ? (
            <button type="button" className="btn btn-primary px-3 py-1.5" onClick={() => (unanswered || flagged ? setConfirming(true) : finish())}>
              Submit
            </button>
          ) : (
            <button type="button" className="btn btn-secondary px-3 py-1.5" onClick={finish}>
              {meta.mode === "unlimited" ? "End session" : "Finish"}
            </button>
          )}
        </div>
      </div>

      {confirming && (
        <div className="card space-y-3 border-amber-300 p-4 dark:border-amber-800" role="alertdialog" aria-labelledby="confirm-h">
          <p id="confirm-h" className="font-semibold">Submit now?</p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {unanswered ? `${unanswered} question${unanswered === 1 ? " is" : "s are"} unanswered. ` : ""}
            {flagged ? `${flagged} flagged for review. ` : ""}Blank answers count as wrong.
          </p>
          <div className="flex gap-2">
            <button type="button" className="btn btn-primary" onClick={finish}>
              Submit test
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => setConfirming(false)}>
              Keep working
            </button>
          </div>
        </div>
      )}

      {item ? (
        <QuestionCard
          key={item.qid + idx}
          item={item}
          index={idx}
          total={meta.mode === "unlimited" ? undefined : items.length}
          labels={labels}
          response={responses[idx] ?? null}
          onResponse={(r) => setResponse(idx, r)}
          onSubmit={isTest ? () => setIdx(Math.min(items.length - 1, idx + 1)) : revealed[idx] ? next : check}
          reveal={!isTest && !!revealed[idx]}
          correct={correctness[idx]}
          overridden={overrides[idx]}
          onOverride={() => setOverrides((cur) => cur.map((x, j) => (j === idx ? true : x)))}
          bookmarked={bookmarks.has(item.qid)}
          onBookmark={() => onToggleBookmark(item.qid)}
          flagged={flags[idx]}
          onFlag={isTest ? () => setFlags((cur) => cur.map((x, j) => (j === idx ? !x : x))) : undefined}
          showEvent={meta.events.length > 1}
          autoFocus
        />
      ) : meta.mode === "unlimited" && !exhausted ? (
        <div className="card p-6 text-center text-sm text-zinc-500">Loading more questions…</div>
      ) : (
        <div className="card space-y-3 p-6 text-center">
          <p className="font-semibold">You&apos;ve answered every question in this selection.</p>
          <button type="button" className="btn btn-primary" onClick={finish}>
            See your results
          </button>
        </div>
      )}

      {/* Controls */}
      {item &&
        (isTest ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <button type="button" className="btn btn-secondary" disabled={idx === 0} onClick={() => setIdx(idx - 1)}>
                Previous
              </button>
              <button type="button" className="btn btn-secondary" disabled={idx === items.length - 1} onClick={() => setIdx(idx + 1)}>
                Next
              </button>
            </div>
            <nav aria-label="Questions" className="card p-3">
              <ol className="flex flex-wrap gap-1.5">
                {items.map((it, i) => {
                  const done = isAnswered(it, responses[i]);
                  return (
                    <li key={i}>
                      <button
                        type="button"
                        onClick={() => setIdx(i)}
                        aria-current={i === idx ? "step" : undefined}
                        aria-label={`Question ${i + 1}${done ? ", answered" : ""}${flags[i] ? ", flagged" : ""}`}
                        className={`relative size-9 rounded-lg border text-xs font-semibold tabular-nums transition ${
                          i === idx ? "ring-2 ring-brand-500 ring-offset-1 dark:ring-offset-zinc-950" : ""
                        } ${done ? "border-brand-600 bg-brand-600 text-white" : "border-black/[0.1] text-zinc-600 hover:bg-black/[0.04] dark:border-white/[0.12] dark:text-zinc-300 dark:hover:bg-white/[0.06]"}`}
                      >
                        {i + 1}
                        {flags[i] && <span className="absolute -right-1 -top-1 size-2.5 rounded-full bg-amber-500" aria-hidden />}
                      </button>
                    </li>
                  );
                })}
              </ol>
              <p className="mt-2 text-xs text-zinc-500">
                Keys: 1–4 or A–D to answer · ←/→ to move · F to flag · B to bookmark
              </p>
            </nav>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            {revealed[idx] ? (
              <button type="button" className="btn btn-primary" onClick={next} autoFocus>
                {idx < items.length - 1 || meta.mode === "unlimited" ? "Next question" : "See results"}
              </button>
            ) : (
              <>
                {item.kind !== "choice" && (
                  <button type="button" className="btn btn-primary" disabled={!isAnswered(item, responses[idx])} onClick={check}>
                    Check answer
                  </button>
                )}
                <button type="button" className="btn btn-ghost" onClick={skip}>
                  Skip
                </button>
              </>
            )}
            {idx > 0 && (
              <button type="button" className="btn btn-ghost ml-auto" onClick={() => setIdx(idx - 1)}>
                ← Back
              </button>
            )}
            <p className="w-full text-xs text-zinc-500">Keys: 1–4 or A–D to answer · Enter to check / continue · B to bookmark</p>
          </div>
        ))}
    </div>
  );
}
