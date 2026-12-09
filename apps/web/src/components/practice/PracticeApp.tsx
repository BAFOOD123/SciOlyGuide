"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { decodeShare, encodeShare, LEVEL_NAMES, type Catalog, type QuizItem, type SharedTest } from "@sciolyguide/qbank";
import { buildQuizAction, itemsForIds, toggleBookmark } from "@/app/practice/actions";
import type { Labels } from "./QuestionCard";
import { PracticeSetup, shareLink, type SetupInitial, type SetupResult } from "./PracticeSetup";
import { clearActiveRun, loadActiveRun, QuizRunner, type RunMeta, type RunResult, type RunSnapshot } from "./QuizRunner";
import { QuizReview } from "./QuizReview";

function uuid(): string {
  try {
    return crypto.randomUUID();
  } catch {
    const h = () => Math.floor(Math.random() * 0x10000).toString(16).padStart(4, "0");
    return `${h()}${h()}-${h()}-4${h().slice(1)}-8${h().slice(1)}-${h()}${h()}${h()}`;
  }
}

const newSeed = () => (Date.now() ^ Math.floor(Math.random() * 2 ** 31)) >>> 0 || 1;

export function labelsFor(catalogs: readonly Catalog[]): Labels {
  const events: Record<string, string> = {};
  const topics: Record<string, string> = {};
  for (const c of catalogs) {
    events[c.event] = c.name;
    for (const t of c.topics) topics[`${c.event}:${t.slug}`] = t.label;
  }
  return { events, topics };
}

function freshSnapshot(meta: RunMeta, items: QuizItem[]): RunSnapshot {
  return {
    meta,
    items,
    responses: items.map(() => null),
    revealed: items.map(() => false),
    overrides: items.map(() => false),
    flags: items.map(() => false),
    idx: 0,
    saved: [],
  };
}

export interface Preset {
  title: string;
  ids: string[];
  /** Shown when the list is empty. */
  empty?: string;
}

export function PracticeApp({
  catalogs,
  initial,
  multiEvent,
  shareCode,
  preset,
  bookmarked = [],
  assignmentId,
  backHref,
  backLabel,
}: {
  catalogs: Catalog[];
  initial?: SetupInitial;
  multiEvent?: boolean;
  /** Open a shared test (from ?code=). */
  shareCode?: string | null;
  /** Practice a fixed list (bookmarks, mistakes). */
  preset?: Preset;
  bookmarked?: string[];
  assignmentId?: string;
  backHref?: string;
  backLabel?: string;
}) {
  const labels = useMemo(() => labelsFor(catalogs), [catalogs]);
  const [stage, setStage] = useState<"setup" | "run" | "review">("setup");
  const [snap, setSnap] = useState<RunSnapshot | null>(null);
  const [result, setResult] = useState<RunResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [marks, setMarks] = useState<Set<string>>(() => new Set(bookmarked));
  const [resume, setResume] = useState<RunSnapshot | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [lastSetup, setLastSetup] = useState<SetupResult | null>(null);
  const shared: SharedTest | null = useMemo(() => (shareCode ? decodeShare(shareCode) : null), [shareCode]);
  const known = new Set(catalogs.map((c) => c.event));
  const sharedOk = shared && shared.events.every((e) => known.has(e));

  useEffect(() => {
    const s = loadActiveRun();
    if (s && s.meta.events.every((e) => known.has(e)) && (multiEvent || s.meta.events.length === 1)) setResume(s);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2500);
    return () => clearTimeout(t);
  }, [toast]);

  const onToggleBookmark = useCallback((qid: string) => {
    setMarks((cur) => {
      const next = new Set(cur);
      if (next.has(qid)) next.delete(qid);
      else next.add(qid);
      return next;
    });
    void toggleBookmark(qid).catch(() => {});
  }, []);

  const begin = (meta: RunMeta, items: QuizItem[]) => {
    if (!items.length) {
      setError("No questions matched those settings.");
      return;
    }
    clearActiveRun();
    setResume(null);
    setSnap(freshSnapshot(meta, items));
    setStage("run");
    window.scrollTo({ top: 0 });
  };

  const start = async (r: SetupResult) => {
    setBusy(true);
    setError(null);
    setLastSetup(r);
    try {
      const items = await buildQuizAction(r.config);
      const now = Date.now();
      begin(
        {
          runId: uuid(),
          mode: r.mode,
          events: r.config.events,
          config: encodeShare({ ...r.config, minutes: r.minutes, title: r.title }),
          title: r.title,
          assignmentId,
          startedAt: now,
          endsAt: r.mode === "test" && r.minutes ? now + r.minutes * 60_000 : null,
        },
        items,
      );
    } catch {
      setError("Couldn't build the quiz. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  const startShared = () => {
    if (!shared) return;
    void start({ mode: "test", minutes: shared.minutes, title: shared.title, config: shared });
  };

  const startList = async (title: string, ids: string[]) => {
    setBusy(true);
    setError(null);
    try {
      const items = await itemsForIds(ids, "mixed", newSeed());
      begin(
        { runId: uuid(), mode: "review", events: [...new Set(items.map((i) => i.event))], config: `list:${title}`, title, startedAt: Date.now(), endsAt: null },
        items,
      );
    } catch {
      setError("Couldn't load those questions.");
    } finally {
      setBusy(false);
    }
  };

  const fetchMore = useCallback(
    async (seen: string[]) => {
      if (!snap || snap.meta.mode !== "unlimited") return [];
      const cfg = decodeShare(snap.meta.config);
      if (!cfg) return [];
      return buildQuizAction({ ...cfg, count: 10, seed: newSeed() }, seen);
    },
    [snap],
  );

  const shareResult = () => {
    const code = result?.meta.config;
    if (!code || !decodeShare(code)) return;
    const url = shareLink(code);
    void navigator.clipboard?.writeText(url).then(
      () => setToast("Link copied — anyone with it gets the same questions."),
      () => setToast(url),
    );
  };

  /* --------------------------------- Stages --------------------------------- */

  if (stage === "run" && snap)
    return (
      <QuizRunner
        key={snap.meta.runId}
        initial={snap}
        labels={labels}
        bookmarks={marks}
        onToggleBookmark={onToggleBookmark}
        fetchMore={snap.meta.mode === "unlimited" ? fetchMore : undefined}
        onExit={() => {
          setStage("setup");
          setResume(loadActiveRun());
        }}
        onFinish={(r) => {
          setResult(r);
          setStage("review");
          window.scrollTo({ top: 0 });
        }}
      />
    );

  if (stage === "review" && result)
    return (
      <>
        <QuizReview
          result={result}
          labels={labels}
          bookmarks={marks}
          onToggleBookmark={onToggleBookmark}
          onRetryMissed={(ids) => void startList("Retry missed questions", ids)}
          onAgain={() => {
            setStage("setup");
            setResult(null);
          }}
          onShare={result.meta.mode === "test" && decodeShare(result.meta.config) ? shareResult : undefined}
          backHref={backHref}
          backLabel={backLabel}
        />
        {toast && <Toast text={toast} />}
      </>
    );

  return (
    <div className="space-y-5">
      {resume && (
        <div className="card flex flex-wrap items-center gap-3 border-brand-300 p-4 dark:border-brand-800">
          <div className="min-w-0 flex-1">
            <p className="font-semibold">Pick up where you left off?</p>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              {resume.meta.title ?? (resume.meta.mode === "test" ? "Timed test" : resume.meta.mode === "unlimited" ? "Unlimited session" : "Practice set")} ·{" "}
              {resume.responses.filter(Boolean).length} of {resume.items.length} answered
              {resume.meta.endsAt ? (resume.meta.endsAt > Date.now() ? ` · ${Math.ceil((resume.meta.endsAt - Date.now()) / 60000)} min left` : " · time is up") : ""}
            </p>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setSnap(resume);
              setStage("run");
            }}
          >
            Resume
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              clearActiveRun();
              setResume(null);
            }}
          >
            Discard
          </button>
        </div>
      )}

      {error && (
        <p className="rounded-xl border border-red-300 bg-red-50 px-4 py-2 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200" role="alert">
          {error}
        </p>
      )}

      {shareCode && !sharedOk && (
        <p className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          That test code isn&apos;t valid (or is for an event without a question bank yet). You can build your own below.
        </p>
      )}

      {shared && sharedOk && (
        <section className="card space-y-3 border-brand-300 p-5 dark:border-brand-800">
          <p className="text-sm font-medium text-brand-700 dark:text-brand-300">Shared test</p>
          <h2 className="text-xl font-bold">{shared.title ?? "A test someone shared with you"}</h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {shared.events.map((e) => labels.events[e] ?? e).join(", ")} · {shared.count} questions · {shared.minutes ? `${shared.minutes} minutes` : "untimed"} ·{" "}
            {LEVEL_NAMES[shared.level]} level{shared.topics.length ? ` · ${shared.topics.length} topics` : ""}
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">Everyone who opens this code gets exactly the same questions, so you can compare scores.</p>
          <button type="button" className="btn btn-primary" disabled={busy} onClick={startShared}>
            {busy ? "Building…" : "Start the test"}
          </button>
        </section>
      )}

      {preset ? (
        <section className="card space-y-3 p-5">
          <h2 className="text-lg font-semibold">{preset.title}</h2>
          {preset.ids.length ? (
            <>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                {preset.ids.length} question{preset.ids.length === 1 ? "" : "s"}. You&apos;ll see the answer after each one.
              </p>
              <button type="button" className="btn btn-primary" disabled={busy} onClick={() => void startList(preset.title, preset.ids)}>
                {busy ? "Loading…" : "Start"}
              </button>
            </>
          ) : (
            <p className="text-sm text-zinc-600 dark:text-zinc-400">{preset.empty ?? "Nothing here yet."}</p>
          )}
        </section>
      ) : (
        <PracticeSetup catalogs={catalogs} initial={lastSetup ? { ...lastSetup.config, mode: lastSetup.mode, minutes: lastSetup.minutes } : initial} multiEvent={multiEvent} onStart={start} busy={busy} />
      )}
      {toast && <Toast text={toast} />}
    </div>
  );
}

function Toast({ text }: { text: string }) {
  return (
    <div role="status" className="fixed bottom-20 left-1/2 z-50 sm:bottom-5 max-w-[90vw] -translate-x-1/2 rounded-xl bg-zinc-900 px-4 py-2.5 text-sm text-white shadow-lg dark:bg-zinc-100 dark:text-zinc-900">
      {text}
    </div>
  );
}
