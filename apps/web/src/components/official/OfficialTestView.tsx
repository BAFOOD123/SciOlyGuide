"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { canOverride, choiceLetters, gradeSheet, itemPoints, type AnswerKey, type KeyItem, type SheetResult } from "@sciolyguide/qbank";
import { deleteOfficialAttempt, saveOfficialAttempt } from "@/app/tests/actions";
import { KIND_LABEL, SOURCE_LABEL, hasKey, seasonLabel, type OfficialAttempt, type OfficialFile, type OfficialTest } from "@/lib/official-tests-shared";
import { RelevanceChip } from "./TestRow";

type Mode = "sheet" | "timer";
interface Sitting {
  mode: Mode;
  startedAt: number;
  minutes: number;
  responses: Record<string, string>;
  /** Set when time ran out or the student handed in. */
  endedAt?: number;
}

const store = {
  key: (id: string) => `sog-sitting-${id}`,
  load(id: string): Sitting | null {
    try {
      const raw = localStorage.getItem(this.key(id));
      return raw ? (JSON.parse(raw) as Sitting) : null;
    } catch {
      return null;
    }
  },
  save(id: string, s: Sitting | null) {
    try {
      if (s) localStorage.setItem(this.key(id), JSON.stringify(s));
      else localStorage.removeItem(this.key(id));
    } catch {}
  },
};

const fmtClock = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
};
const fmtMinutes = (ms: number | null) => (ms ? `${Math.max(1, Math.round(ms / 60000))} min` : "—");
const pct = (a: number, b: number) => (b ? Math.round((100 * a) / b) : 0);

export function OfficialTestView({
  test,
  eventName,
  eventHref,
  answerKey,
  attempts: initialAttempts,
  topic,
}: {
  test: OfficialTest;
  eventName: string;
  eventHref: string;
  answerKey?: AnswerKey;
  attempts: OfficialAttempt[];
  topic?: string;
}) {
  const [sitting, setSitting] = useState<Sitting | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [attempts, setAttempts] = useState(initialAttempts);
  useEffect(() => setAttempts(initialAttempts), [initialAttempts]);

  // Resume a sitting left open in this browser.
  useEffect(() => {
    const s = store.load(test.id);
    if (s && (s.mode === "timer" || answerKey)) setSitting(s);
  }, [test.id, answerKey]);

  const update = (s: Sitting | null) => {
    setSitting(s);
    store.save(test.id, s);
  };

  const running = !!sitting && !sitting.endedAt;
  const deadline = sitting ? sitting.startedAt + sitting.minutes * 60_000 : 0;
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [running]);
  useEffect(() => {
    if (running && sitting && now >= deadline) update({ ...sitting, endedAt: deadline });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now, running, deadline]);

  const start = (mode: Mode, minutes: number) => {
    setNow(Date.now());
    update({ mode, startedAt: Date.now(), minutes, responses: {} });
    window.scrollTo({ top: 0 });
  };

  const onSaved = (a: OfficialAttempt) => {
    setAttempts((xs) => [a, ...xs.filter((x) => x.id !== a.id)]);
    update(null);
  };

  if (sitting && !sitting.endedAt) {
    return (
      <Running
        test={test}
        answerKey={sitting.mode === "sheet" ? answerKey : undefined}
        sitting={sitting}
        remaining={deadline - now}
        onChange={(responses) => update({ ...sitting, responses })}
        onEnd={() => update({ ...sitting, endedAt: Date.now() })}
        onAbandon={() => update(null)}
      />
    );
  }

  if (sitting?.endedAt) {
    return sitting.mode === "sheet" && answerKey ? (
      <GradedReview test={test} answerKey={answerKey} sitting={sitting} onSaved={onSaved} onDiscard={() => update(null)} />
    ) : (
      <SelfScore test={test} sitting={sitting} onSaved={onSaved} onDiscard={() => update(null)} />
    );
  }

  return <Intro test={test} eventName={eventName} eventHref={eventHref} answerKey={answerKey} attempts={attempts} setAttempts={setAttempts} topic={topic} onStart={start} />;
}

/* ------------------------------------ intro ------------------------------------ */

function Intro({
  test,
  eventName,
  eventHref,
  answerKey,
  attempts,
  setAttempts,
  topic,
  onStart,
}: {
  test: OfficialTest;
  eventName: string;
  eventHref: string;
  answerKey?: AnswerKey;
  attempts: OfficialAttempt[];
  setAttempts: (f: (xs: OfficialAttempt[]) => OfficialAttempt[]) => void;
  topic?: string;
  onStart: (mode: Mode, minutes: number) => void;
}) {
  const [minutes, setMinutes] = useState(answerKey?.minutes ?? 50);
  const external = test.source === "tx" && !test.files.length;
  const points = answerKey?.items.reduce((s, i) => s + itemPoints(i), 0) ?? 0;
  const files = test.files;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <nav className="text-sm text-zinc-500" aria-label="Breadcrumb">
        <Link href="/tests" className="hover:underline">
          Tests
        </Link>{" "}
        /{" "}
        <Link href={eventHref} className="hover:underline">
          {eventName}
        </Link>{" "}
        / <span className="text-zinc-800 dark:text-zinc-200">{test.tournament}</span>
      </nav>

      <header className="space-y-2">
        <p className="text-sm font-medium text-brand-700 dark:text-brand-300">
          {eventName} · {seasonLabel(test.season)} season
        </p>
        <h1 className="text-3xl font-bold tracking-tight [text-wrap:balance]">{test.tournament}</h1>
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <RelevanceChip r={test.relevance} />
          {answerKey && <span className="chip bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-200">Auto-graded</span>}
          <span className="chip bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">{SOURCE_LABEL[test.source]}</span>
          {test.author && <span className="text-zinc-500">by {test.author}</span>}
          {test.rating ? (
            <span className="text-zinc-500">
              ★ {test.rating.toFixed(1)} ({test.ratings} {test.ratings === 1 ? "rating" : "ratings"})
            </span>
          ) : null}
        </div>
        {test.topics && <p className="text-sm text-zinc-600 dark:text-zinc-400">Topics: {test.topics}</p>}
        {topic && test.relevance === "older" && (
          <p className="text-sm text-amber-700 dark:text-amber-300">Written for an earlier topic; this season covers {topic}. Still good for skills and format.</p>
        )}
      </header>

      <section className="card space-y-4 p-5" aria-labelledby="take-h">
        <h2 id="take-h" className="text-lg font-semibold">
          Take this test
        </h2>
        {answerKey ? (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Read the official packet on screen and answer on a digital answer sheet ({answerKey.items.length} answers, {points} points). The app grades it against the
            tournament&apos;s key when you hand in, and you mark any free-response answers yourself against the model answer.
          </p>
        ) : external ? (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            This test is on the Scioly.org Test Exchange: open it there (a free Scioly.org account is needed to download), then start the clock here. When time is up, score it
            with the key and log your score.
          </p>
        ) : (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Sit it like the tournament: the packet opens beside a countdown, the key stays hidden until time is up, then you score it with the official key and log your score.
          </p>
        )}
        {answerKey?.note && <p className="rounded-lg bg-zinc-50 p-3 text-sm text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400">{answerKey.note}</p>}
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-sm">
            <span className="mb-1 block text-zinc-500">Time limit</span>
            <select className="input h-10 py-0 pr-8" value={minutes} onChange={(e) => setMinutes(Number(e.target.value))}>
              {[...new Set([answerKey?.minutes ?? 50, 30, 40, 50, 60, 90, 120])]
                .sort((a, b) => a - b)
                .map((m) => (
                  <option key={m} value={m}>
                    {m} minutes
                  </option>
                ))}
            </select>
          </label>
          {answerKey && (
            <button className="btn btn-primary h-10" onClick={() => onStart("sheet", minutes)}>
              Start on the answer sheet
            </button>
          )}
          <button className={`btn h-10 ${answerKey ? "btn-secondary" : "btn-primary"}`} onClick={() => onStart("timer", minutes)}>
            {answerKey ? "Paper + timer instead" : "Start the timer"}
          </button>
          {external && test.page && (
            <a className="btn btn-secondary h-10" href={test.page} target="_blank" rel="noreferrer">
              Open on Test Exchange ↗
            </a>
          )}
        </div>
      </section>

      {files.length > 0 && (
        <section aria-labelledby="files-h" className="space-y-2">
          <h2 id="files-h" className="text-lg font-semibold">
            Files
          </h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {files.map((f) => (
              <li key={f.url}>
                <a href={f.url} target="_blank" rel="noreferrer" className="card flex items-center gap-3 p-3 text-sm transition hover:border-brand-400">
                  <span className="chip shrink-0 bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">{KIND_LABEL[f.kind]}</span>
                  <span className="min-w-0 truncate" title={f.name}>
                    {f.name}
                  </span>
                  <span className="ml-auto shrink-0 text-zinc-400" aria-hidden>
                    ↗
                  </span>
                </a>
              </li>
            ))}
          </ul>
          <p className="text-xs text-zinc-500">
            Files open from {test.source === "set" ? "the tournament's own shared folder" : "Scioly.org"}.
            {test.page && test.source === "set" ? (
              <>
                {" "}
                <a className="underline" href={test.page} target="_blank" rel="noreferrer">
                  Open the folder ↗
                </a>
              </>
            ) : null}
            {test.exchange ? (
              <>
                {" "}
                Also on the{" "}
                <a className="underline" href={test.exchange} target="_blank" rel="noreferrer">
                  Scioly.org Test Exchange ↗
                </a>
              </>
            ) : null}
          </p>
        </section>
      )}

      <section aria-labelledby="hist-h" className="space-y-2">
        <h2 id="hist-h" className="text-lg font-semibold">
          Your sittings
        </h2>
        {attempts.length ? (
          <ul className="divide-y divide-zinc-200 overflow-hidden rounded-xl border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
            {attempts.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2.5 text-sm">
                <span className="w-28 text-zinc-500">{new Date(a.finishedAt).toLocaleDateString()}</span>
                <span className="font-semibold tabular-nums">
                  {a.score} / {a.maxScore}
                </span>
                <span className="tabular-nums text-zinc-500">{pct(a.score, a.maxScore)}%</span>
                <span className="text-zinc-500">{fmtMinutes(a.durationMs)}</span>
                <span className="chip bg-zinc-100 text-[11px] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">{a.kind === "graded" ? "Auto-graded" : "Self-scored"}</span>
                <button
                  className="ml-auto text-xs text-zinc-400 hover:text-red-600"
                  onClick={async () => {
                    if (!confirm("Delete this sitting?")) return;
                    await deleteOfficialAttempt(a.id);
                    setAttempts((xs) => xs.filter((x) => x.id !== a.id));
                  }}
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-zinc-500">No sittings yet. Your scores show up here and on the {eventName} page.</p>
        )}
      </section>
    </div>
  );
}

/* ------------------------------------ running ------------------------------------ */

function viewable(test: OfficialTest, showKey: boolean): OfficialFile[] {
  return test.files.filter((f) => f.embed && f.kind !== "other" && (showKey || f.kind !== "key"));
}

function Viewer({ files, className = "", links = [] }: { files: OfficialFile[]; className?: string; links?: { label: string; url: string }[] }) {
  const [i, setI] = useState(0);
  const f = files[Math.min(i, files.length - 1)];
  if (!f) {
    // Nothing embeddable (a Test Exchange listing or a Word file): a compact card with the links.
    return (
      <div className="card space-y-3 p-5 text-sm">
        <p className="font-medium">Open the test in another tab (or print it) — your clock{links.length ? "" : " and answer sheet"} stays here.</p>
        <div className="flex flex-wrap gap-2">
          {links.map((l) => (
            <a key={l.url} className="btn btn-secondary" href={l.url} target="_blank" rel="noreferrer">
              {l.label} ↗
            </a>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className={`card flex flex-col overflow-hidden ${className}`}>
      {files.length > 0 && (
        <div className="flex gap-1 overflow-x-auto border-b border-zinc-200 p-1.5 dark:border-zinc-800" role="tablist" aria-label="Test files">
          {files.map((x, k) => (
            <button
              key={x.url}
              role="tab"
              aria-selected={x === f}
              onClick={() => setI(k)}
              title={x.name}
              className={`shrink-0 rounded-md px-2.5 py-1 text-xs ${x === f ? "bg-brand-600 text-white" : "hover:bg-zinc-100 dark:hover:bg-zinc-800"}`}
            >
              {KIND_LABEL[x.kind]}
              {files.filter((y) => y.kind === x.kind).length > 1 ? ` ${files.filter((y) => y.kind === x.kind).indexOf(x) + 1}` : ""}
            </button>
          ))}
          <a href={f.url} target="_blank" rel="noreferrer" className="ml-auto shrink-0 rounded-md px-2.5 py-1 text-xs text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800">
            Open ↗
          </a>
        </div>
      )}
      <iframe key={f.url} src={f.embed} title={f.name} className="min-h-0 w-full flex-1 bg-white" allow="fullscreen" referrerPolicy="no-referrer" />
    </div>
  );
}

function Running({
  test,
  answerKey,
  sitting,
  remaining,
  onChange,
  onEnd,
  onAbandon,
}: {
  test: OfficialTest;
  answerKey?: AnswerKey;
  sitting: Sitting;
  remaining: number;
  onChange: (r: Record<string, string>) => void;
  onEnd: () => void;
  onAbandon: () => void;
}) {
  const [pane, setPane] = useState<"test" | "sheet">("test");
  const files = viewable(test, false);
  const openLinks = test.files.length
    ? test.files.filter((f) => f.kind !== "key").map((f) => ({ label: `${KIND_LABEL[f.kind]}: ${f.name}`, url: f.url }))
    : test.page
      ? [{ label: "Open on the Scioly.org Test Exchange", url: test.page }]
      : [];
  const answered = answerKey ? answerKey.items.filter((i) => (sitting.responses[i.n] ?? "").trim()).length : 0;
  const low = remaining < 5 * 60_000;
  const veryLow = remaining < 60_000;

  return (
    <div className="space-y-3">
      <div className="sticky top-0 z-30 -mx-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-zinc-200 bg-white/95 px-4 py-2.5 backdrop-blur sm:mx-0 sm:rounded-xl sm:border dark:border-zinc-800 dark:bg-zinc-950/95">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{test.tournament}</p>
          <p className="text-xs text-zinc-500">{answerKey ? `${answered} of ${answerKey.items.length} answered` : "Timed sitting · key hidden until time is up"}</p>
        </div>
        <p
          className={`font-mono text-2xl font-semibold tabular-nums ${veryLow ? "text-red-600" : low ? "text-amber-600" : ""}`}
          role="timer"
          aria-live={low ? "polite" : "off"}
          aria-label={`Time left ${fmtClock(remaining)}`}
        >
          {fmtClock(remaining)}
        </p>
        <div className="flex gap-2">
          <button
            className="btn btn-ghost text-sm"
            onClick={() => {
              if (confirm("Leave this sitting? Your answers will be discarded.")) onAbandon();
            }}
          >
            Quit
          </button>
          <button
            className="btn btn-primary text-sm"
            onClick={() => {
              const blank = answerKey ? answerKey.items.length - answered : 0;
              if (confirm(blank ? `Hand in with ${blank} unanswered?` : "Hand in now?")) onEnd();
            }}
          >
            Hand in
          </button>
        </div>
      </div>

      {answerKey && (
        <div className="flex gap-1 rounded-lg bg-zinc-100 p-1 text-sm lg:hidden dark:bg-zinc-900" role="tablist" aria-label="View">
          {(["test", "sheet"] as const).map((p) => (
            <button key={p} role="tab" aria-selected={pane === p} onClick={() => setPane(p)} className={`flex-1 rounded-md py-1.5 ${pane === p ? "bg-white shadow-sm dark:bg-zinc-800" : ""}`}>
              {p === "test" ? "Test packet" : `Answer sheet (${answered}/${answerKey.items.length})`}
            </button>
          ))}
        </div>
      )}

      <div className="gap-4 lg:flex">
        <Viewer
          files={files}
          links={openLinks}
          className={`h-[calc(100dvh-12rem)] lg:flex-1 ${answerKey && pane !== "test" ? "hidden lg:flex" : ""}`}
        />
        {answerKey ? (
          <div className={`lg:w-[22rem] lg:shrink-0 ${pane !== "sheet" ? "hidden lg:block" : ""}`}>
            <AnswerSheet answerKey={answerKey} responses={sitting.responses} onChange={onChange} />
          </div>
        ) : files.length ? (
          <aside className="mt-4 space-y-2 text-sm text-zinc-600 lg:mt-0 lg:w-64 lg:shrink-0 dark:text-zinc-400">
            <p className="font-medium text-zinc-800 dark:text-zinc-200">Files</p>
            <ul className="space-y-1">
              {openLinks.map((l) => (
                <li key={l.url}>
                  <a className="underline" href={l.url} target="_blank" rel="noreferrer">
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
            <p className="pt-2 text-xs">Work on paper or in the PDF. When the clock runs out, the key unlocks and you log your score.</p>
          </aside>
        ) : null}
      </div>
    </div>
  );
}

/* ------------------------------------ answer sheet ------------------------------------ */

function AnswerSheet({ answerKey, responses, onChange }: { answerKey: AnswerKey; responses: Record<string, string>; onChange: (r: Record<string, string>) => void }) {
  const sections = new Map((answerKey.sections ?? []).map((s) => [s.start, s.title]));
  const set = (n: string, v: string) => onChange({ ...responses, [n]: v });
  /** Labels run from "1" to "P3.2b.ii"; size the column to the longest. */
  const labelWidth = `${Math.max(2, ...answerKey.items.map((i) => i.n.length)) + 1.5}ch`;
  return (
    <div className="card h-[calc(100dvh-12rem)] overflow-y-auto p-3">
      <ol className="space-y-1">
        {answerKey.items.map((item) => (
          <li key={item.n}>
            {sections.has(item.n) && <p className="mb-1 mt-3 px-1 text-xs font-semibold uppercase tracking-wide text-zinc-500 first:mt-0">{sections.get(item.n)}</p>}
            <SheetItem item={item} labelWidth={labelWidth} value={responses[item.n] ?? ""} onChange={(v) => set(item.n, v)} />
          </li>
        ))}
      </ol>
    </div>
  );
}

function SheetItem({ item, labelWidth, value, onChange }: { item: KeyItem; labelWidth: string; value: string; onChange: (v: string) => void }) {
  const label = (
    <span className="shrink-0 whitespace-nowrap pt-1.5 text-right text-sm font-semibold tabular-nums text-zinc-500" style={{ width: labelWidth }} id={`q-${item.n}`}>
      {/^\d+$/.test(item.n) ? `${item.n}.` : item.n}
    </span>
  );
  const pts = itemPoints(item) !== 1 ? <span className="shrink-0 pt-2 text-[11px] text-zinc-400">{itemPoints(item)} pt</span> : null;
  const btn = (on: boolean) =>
    `size-8 rounded-full border text-sm font-medium transition ${on ? "border-brand-600 bg-brand-600 text-white" : "border-zinc-300 hover:border-brand-400 dark:border-zinc-700"}`;
  if (item.t === "mc" || item.t === "tf" || item.t === "multi") {
    const opts = item.t === "tf" ? ["T", "F"] : choiceLetters(item);
    const chosen = new Set(value.split(""));
    return (
      <div className="flex items-start gap-2 rounded-lg px-1 py-1 hover:bg-zinc-50 dark:hover:bg-zinc-900">
        {label}
        <div className="flex flex-wrap gap-1.5" role={item.t === "multi" ? "group" : "radiogroup"} aria-labelledby={`q-${item.n}`}>
          {opts.map((o) => {
            const on = chosen.has(o);
            return (
              <button
                key={o}
                type="button"
                role={item.t === "multi" ? "checkbox" : "radio"}
                aria-checked={on}
                className={btn(on)}
                onClick={() => {
                  if (item.t === "multi") onChange(opts.filter((x) => (x === o ? !on : chosen.has(x))).join(""));
                  else onChange(on ? "" : o);
                }}
              >
                {o}
              </button>
            );
          })}
          {item.t === "multi" && <span className="self-center text-[11px] text-zinc-400">all that apply</span>}
        </div>
        {pts}
      </div>
    );
  }
  return (
    <div className="flex items-start gap-2 rounded-lg px-1 py-1 hover:bg-zinc-50 dark:hover:bg-zinc-900">
      {label}
      {item.t === "fr" ? (
        <textarea aria-labelledby={`q-${item.n}`} className="input min-h-16 w-full text-sm" value={value} onChange={(e) => onChange(e.target.value)} placeholder="Your answer" />
      ) : (
        <input
          aria-labelledby={`q-${item.n}`}
          className="input h-9 w-full text-sm"
          value={value}
          inputMode={item.t === "num" ? "decimal" : "text"}
          onChange={(e) => onChange(e.target.value)}
          placeholder={item.t === "num" ? "Number" : "Answer"}
          autoComplete="off"
        />
      )}
      {pts}
    </div>
  );
}

/* ------------------------------------ review ------------------------------------ */

const STATUS_STYLE = {
  right: "text-emerald-700 dark:text-emerald-400",
  partial: "text-amber-700 dark:text-amber-400",
  wrong: "text-red-600 dark:text-red-400",
  blank: "text-zinc-400",
  self: "text-violet-700 dark:text-violet-300",
} as const;
const STATUS_MARK = { right: "✓", partial: "½", wrong: "✗", blank: "–", self: "?" } as const;

function GradedReview({ test, answerKey, sitting, onSaved, onDiscard }: { test: OfficialTest; answerKey: AnswerKey; sitting: Sitting; onSaved: (a: OfficialAttempt) => void; onDiscard: () => void }) {
  const [marks, setMarks] = useState<Record<string, number>>({});
  const [onlyMissed, setOnlyMissed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const result: SheetResult = useMemo(() => gradeSheet(answerKey, sitting.responses, marks), [answerKey, sitting.responses, marks]);
  const byN = new Map(answerKey.items.map((i) => [i.n, i]));
  const fr = answerKey.items.filter((i) => i.t === "fr" && (sitting.responses[i.n] ?? "").trim());
  const duration = (sitting.endedAt ?? Date.now()) - sitting.startedAt;
  const keyFiles = test.files.filter((f) => f.kind === "key");

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      const r = await saveOfficialAttempt({ testId: test.id, durationMs: Math.round(duration), responses: sitting.responses, selfMarks: marks });
      onSaved({ id: r.id, testId: test.id, event: test.event, score: r.score, maxScore: r.maxScore, durationMs: Math.round(duration), kind: "graded", finishedAt: Date.now() });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save. Try again.");
      setSaving(false);
    }
  };

  const shown = result.items.filter((r) => !onlyMissed || r.status === "wrong" || r.status === "blank" || r.status === "partial");
  const counts = { right: 0, wrong: 0, blank: 0 } as Record<string, number>;
  for (const r of result.items) counts[r.status] = (counts[r.status] ?? 0) + 1;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="card flex flex-wrap items-center gap-6 p-5">
        <div>
          <p className="text-sm text-zinc-500">{test.tournament}</p>
          <p className="text-4xl font-bold tabular-nums">
            {result.earned} <span className="text-xl font-medium text-zinc-400">/ {result.max}</span>
          </p>
          <p className="text-sm text-zinc-500">
            {pct(result.earned, result.max)}% · {fmtMinutes(duration)} · {counts.right ?? 0} right, {counts.wrong ?? 0} wrong, {counts.blank ?? 0} blank
          </p>
        </div>
        <div className="ml-auto flex flex-wrap gap-2">
          <button className="btn btn-ghost" onClick={() => confirm("Discard this sitting without saving?") && onDiscard()}>
            Discard
          </button>
          <button className="btn btn-primary" disabled={saving || result.pending > 0} onClick={save} title={result.pending ? "Mark the free-response answers first" : undefined}>
            {saving ? "Saving…" : result.pending ? `Mark ${result.pending} written answer${result.pending > 1 ? "s" : ""} to save` : "Save score"}
          </button>
        </div>
        {error && <p className="w-full text-sm text-red-600">{error}</p>}
      </header>

      {fr.length > 0 && (
        <section className="space-y-3" aria-labelledby="fr-h">
          <h2 id="fr-h" className="text-lg font-semibold">
            Mark your written answers
          </h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">Compare with the key&apos;s answer and award the points a grader would.</p>

          {fr.map((i) => (
            <div key={i.n} className="card space-y-2 p-4 text-sm">
              <p className="font-semibold">Question {i.n}</p>
              <p className="whitespace-pre-wrap rounded-lg bg-zinc-50 p-2 dark:bg-zinc-900">{sitting.responses[i.n]}</p>
              <p>
                <span className="font-medium text-emerald-700 dark:text-emerald-400">Key: </span>
                {i.a.join(" / ")}
              </p>
              {i.k && <p className="text-zinc-500">{i.k}</p>}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-zinc-500">Points:</span>
                {Array.from({ length: itemPoints(i) + 1 }, (_, p) => (
                  <button
                    key={p}
                    className={`size-8 rounded-full border text-sm ${marks[i.n] === p ? "border-brand-600 bg-brand-600 text-white" : "border-zinc-300 dark:border-zinc-700"}`}
                    onClick={() => setMarks({ ...marks, [i.n]: p })}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </section>
      )}

      <section className="space-y-2" aria-labelledby="items-h">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="items-h" className="text-lg font-semibold">
            Question by question
          </h2>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={onlyMissed} onChange={(e) => setOnlyMissed(e.target.checked)} className="accent-brand-600" /> Only missed
          </label>
        </div>
        {answerKey.items.some(canOverride) && (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">Typed answers are checked against the key&apos;s wording. If yours says the same thing another way, use Count it.</p>
        )}
        <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
          <table className="w-full text-sm">
            <thead className="bg-zinc-50 text-left text-xs uppercase tracking-wide text-zinc-500 dark:bg-zinc-900">
              <tr>
                <th className="px-3 py-2">#</th>
                <th className="px-3 py-2">Yours</th>
                <th className="px-3 py-2">Key</th>
                <th className="px-3 py-2 text-right">Points</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {shown.map((r) => {
                const item = byN.get(r.n)!;
                return (
                  <tr key={r.n}>
                    <td className="px-3 py-1.5 font-medium tabular-nums">
                      <span className={`mr-1.5 ${STATUS_STYLE[r.status]}`} aria-label={r.status}>
                        {STATUS_MARK[r.status]}
                      </span>
                      {r.n}
                    </td>
                    <td className="max-w-48 truncate px-3 py-1.5" title={sitting.responses[r.n]}>
                      {sitting.responses[r.n] || <span className="text-zinc-400">blank</span>}
                    </td>
                    <td className="px-3 py-1.5">
                      {item.t === "tf" ? (
                        item.a[0] === "T" ? "True" : "False"
                      ) : item.t === "fr" ? (
                        <span className="text-zinc-500">model answer above</span>
                      ) : item.t === "text" ? (
                        <>
                          {item.a[0]}
                          {item.a.length > 1 && <span className="block text-xs text-zinc-500">also: {item.a.slice(1).join(", ")}</span>}
                        </>
                      ) : (
                        item.a.join(" or ")
                      )}
                      {item.k && item.t !== "fr" ? <span className="block text-xs text-zinc-500">{item.k}</span> : null}
                    </td>
                    <td className="px-3 py-1.5 text-right tabular-nums">
                      <span className="whitespace-nowrap">
                        {r.earned}/{r.max}
                      </span>
                      {canOverride(item) && (sitting.responses[r.n] ?? "").trim() && (marks[r.n] !== undefined || r.status === "wrong") && (
                        <Override item={item} mark={marks[r.n]} onMark={(m) => setMarks(withMark(marks, r.n, m))} />
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {keyFiles.length > 0 && (
          <p className="text-sm text-zinc-500">
            Official key:{" "}
            {keyFiles.map((f, i) => (
              <span key={f.url}>
                {i ? ", " : ""}
                <a className="underline" href={f.url} target="_blank" rel="noreferrer">
                  {f.name}
                </a>
              </span>
            ))}
          </p>
        )}
      </section>
    </div>
  );
}

const withMark = (marks: Record<string, number>, n: string, m: number | undefined) => {
  const next = { ...marks };
  if (m === undefined) delete next[n];
  else next[n] = m;
  return next;
};

/** Credit a typed answer the checker didn't recognise (a synonym, a spelling the key didn't list). */
function Override({ item, mark, onMark }: { item: KeyItem; mark: number | undefined; onMark: (m: number | undefined) => void }) {
  const max = itemPoints(item);
  if (max === 1)
    return (
      <button
        type="button"
        aria-pressed={mark !== undefined}
        className={`mt-1 block w-full whitespace-nowrap rounded-md border px-1.5 py-0.5 text-[11px] ${mark !== undefined ? "border-brand-600 bg-brand-600 text-white" : "border-zinc-300 text-zinc-600 hover:border-brand-400 dark:border-zinc-700 dark:text-zinc-300"}`}
        onClick={() => onMark(mark === undefined ? 1 : undefined)}
      >
        {mark !== undefined ? "Counted" : "Count it"}
      </button>
    );
  return (
    <span className="mt-1 flex justify-end gap-1" role="group" aria-label={`Credit question ${item.n}`}>
      {Array.from({ length: max }, (_, k) => k + 1).map((p) => (
        <button
          key={p}
          type="button"
          aria-pressed={mark === p}
          title={`Give ${p} of ${max}`}
          className={`size-6 rounded-full border text-[11px] ${mark === p ? "border-brand-600 bg-brand-600 text-white" : "border-zinc-300 text-zinc-600 hover:border-brand-400 dark:border-zinc-700 dark:text-zinc-300"}`}
          onClick={() => onMark(mark === p ? undefined : p)}
        >
          {p}
        </button>
      ))}
    </span>
  );
}

function SelfScore({ test, sitting, onSaved, onDiscard }: { test: OfficialTest; sitting: Sitting; onSaved: (a: OfficialAttempt) => void; onDiscard: () => void }) {
  const [score, setScore] = useState("");
  const [max, setMax] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const files = viewable(test, true);
  const keyFirst = [...files.filter((f) => f.kind === "key"), ...files.filter((f) => f.kind !== "key")];
  const duration = (sitting.endedAt ?? Date.now()) - sitting.startedAt;
  const ranOut = (sitting.endedAt ?? 0) >= sitting.startedAt + sitting.minutes * 60_000;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const s = Number(score),
      m = Number(max);
    if (!(m > 0) || !(s >= 0) || s > m) return setError("Enter your score and the test's total (score can't exceed the total).");
    setSaving(true);
    setError("");
    try {
      const r = await saveOfficialAttempt({ testId: test.id, durationMs: Math.round(duration), score: s, maxScore: m });
      onSaved({ id: r.id, testId: test.id, event: test.event, score: s, maxScore: m, durationMs: Math.round(duration), kind: "self", finishedAt: Date.now() });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save. Try again.");
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <header className="card flex flex-wrap items-end gap-4 p-5">
        <div className="min-w-0 flex-1 basis-64">
          <p className="text-sm text-zinc-500">{test.tournament}</p>
          <h1 className="text-2xl font-bold">{ranOut ? "Time!" : "Handed in"}</h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {fmtMinutes(duration)} used. {hasKey(test) ? "Score it with the official key, then log your score." : "This test has no posted key; log your score if you can check it."}
          </p>
        </div>
        <form onSubmit={save} className="flex flex-wrap items-end gap-2">
          <label className="text-sm">
            <span className="mb-1 block text-zinc-500">Score</span>
            <input className="input h-10 w-24" inputMode="decimal" value={score} onChange={(e) => setScore(e.target.value)} required />
          </label>
          <span className="pb-2 text-zinc-400">/</span>
          <label className="text-sm">
            <span className="mb-1 block text-zinc-500">Out of</span>
            <input className="input h-10 w-24" inputMode="decimal" value={max} onChange={(e) => setMax(e.target.value)} required />
          </label>
          <button className="btn btn-primary h-10" disabled={saving}>
            {saving ? "Saving…" : "Log score"}
          </button>
          <button type="button" className="btn btn-ghost h-10" onClick={() => confirm("Discard this sitting?") && onDiscard()}>
            Discard
          </button>
        </form>
        {error && <p className="w-full text-sm text-red-600">{error}</p>}
      </header>
      {keyFirst.length > 0 ? (
        <Viewer files={keyFirst} className="h-[calc(100dvh-14rem)]" />
      ) : (
        <p className="text-sm text-zinc-500">
          {test.page ? (
            <a className="underline" href={test.page} target="_blank" rel="noreferrer">
              Open the test and key on the Test Exchange ↗
            </a>
          ) : (
            "Open the key from the test's page."
          )}
        </p>
      )}
    </div>
  );
}
