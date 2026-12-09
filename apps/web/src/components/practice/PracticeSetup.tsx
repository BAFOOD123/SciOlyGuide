"use client";

import { useMemo, useState } from "react";
import { encodeShare, LEVEL_NAMES, topicCount, type Catalog, type Format, type Level, type QuizConfig } from "@sciolyguide/qbank";

export type RunKind = "practice" | "test" | "unlimited";

export interface SetupResult {
  mode: RunKind;
  config: QuizConfig;
  minutes: number;
  title?: string;
}

export interface SetupInitial {
  mode?: RunKind;
  events?: string[];
  topics?: string[];
  count?: number;
  level?: Level;
  format?: Format;
  minutes?: number;
}

const MODES: { id: RunKind; label: string; hint: string }[] = [
  { id: "practice", label: "Practice", hint: "See the answer and explanation after each question." },
  { id: "test", label: "Timed test", hint: "Tournament conditions: a clock, no feedback until you submit, then a full review." },
  { id: "unlimited", label: "Unlimited", hint: "Keep going as long as you like. Questions don't repeat until you've seen them all." },
];

const FORMATS: { id: Format; label: string; hint: string }[] = [
  { id: "mc", label: "Multiple choice", hint: "Calculation problems show four choices." },
  { id: "mixed", label: "Mixed", hint: "Multiple choice plus typed answers for calculations and short answers." },
  { id: "fr", label: "Free response", hint: "Only typed answers: numbers (with tolerance) and short terms." },
];

const COUNTS: Record<RunKind, number[]> = { practice: [5, 10, 20, 30], test: [10, 25, 50, 100], unlimited: [] };
const MINUTES = [0, 10, 15, 25, 50];

function defaultMinutes(count: number) {
  return count >= 50 ? 50 : count >= 25 ? 25 : count >= 15 ? 15 : 10;
}

export function PracticeSetup({
  catalogs,
  initial,
  multiEvent,
  onStart,
  busy,
}: {
  catalogs: Catalog[];
  initial?: SetupInitial;
  /** Show the event picker (global practice page). */
  multiEvent?: boolean;
  onStart: (r: SetupResult) => void;
  busy?: boolean;
}) {
  const [mode, setMode] = useState<RunKind>(initial?.mode ?? "practice");
  const [events, setEvents] = useState<string[]>(initial?.events?.length ? initial.events : catalogs.length === 1 ? [catalogs[0]!.event] : []);
  const [topics, setTopics] = useState<Set<string>>(new Set(initial?.topics ?? []));
  const [count, setCount] = useState(initial?.count ?? (initial?.mode === "test" ? 25 : 10));
  const [minutes, setMinutes] = useState(initial?.minutes ?? defaultMinutes(initial?.count ?? 25));
  const [level, setLevel] = useState<Level>(initial?.level ?? 3);
  const [format, setFormat] = useState<Format>(initial?.format ?? "mc");
  const [generated, setGenerated] = useState(true);
  const [title, setTitle] = useState("");
  const [share, setShare] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const chosen = catalogs.filter((c) => events.includes(c.event));
  const hasGenerators = chosen.some((c) => c.topics.some((t) => t.generators > 0 && t.level <= level && (!topics.size || topics.has(`${c.event}:${t.slug}`))));

  const available = useMemo(() => {
    let n = 0;
    for (const c of chosen) {
      const mine = [...topics].filter((t) => t.startsWith(c.event + ":"));
      for (const t of c.topics) if (!mine.length || mine.includes(`${c.event}:${t.slug}`)) n += topicCount(t, level, format);
    }
    return n;
  }, [chosen, topics, level, format]);

  const unlimitedGen = generated && hasGenerators;
  const tooFew = mode !== "unlimited" && !unlimitedGen && available < 1;

  const switchMode = (m: RunKind) => {
    setMode(m);
    if (m === "test") {
      setCount((c) => (COUNTS.test.includes(c) ? c : 25));
      setMinutes((x) => x || 25);
    } else if (m === "practice") setCount((c) => (COUNTS.practice.includes(c) ? c : 10));
    setShare(null);
  };

  const toggleTopic = (key: string) => {
    const next = new Set(topics);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setTopics(next);
    setShare(null);
  };

  const toggleGroup = (keys: string[]) => {
    const allOn = keys.every((k) => topics.has(k));
    const next = new Set(topics);
    for (const k of keys) (allOn ? next.delete(k) : next.add(k));
    setTopics(next);
    setShare(null);
  };

  const toggleEvent = (slug: string) => {
    setEvents((cur) => (cur.includes(slug) ? cur.filter((e) => e !== slug) : [...cur, slug]));
    setTopics((cur) => new Set([...cur].filter((t) => !t.startsWith(slug + ":") || events.includes(slug) === false)));
    setShare(null);
  };

  const result = (seed: number): SetupResult => ({
    mode,
    minutes: mode === "test" ? minutes : 0,
    title: title.trim() || undefined,
    config: {
      events,
      topics: [...topics].filter((t) => events.some((e) => t.startsWith(e + ":"))),
      count: mode === "unlimited" ? 10 : count,
      level,
      format,
      seed,
      generated: generated ? undefined : false,
    },
  });

  const makeShare = () => {
    const r = result((Math.random() * 2 ** 32) >>> 0 || 1);
    const code = encodeShare({ ...r.config, minutes: r.minutes, title: r.title });
    setShare(code);
    setCopied(false);
  };

  const shareUrl = share ? shareLink(share) : "";

  return (
    <div className="space-y-5">
      <section className="card p-5">
        <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Mode">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              role="radio"
              aria-checked={mode === m.id}
              onClick={() => switchMode(m.id)}
              className={`rounded-xl border p-3 text-left transition ${
                mode === m.id ? "border-brand-500 bg-brand-50 ring-1 ring-brand-500 dark:bg-brand-950/40" : "border-zinc-300 hover:border-brand-400 dark:border-zinc-700"
              }`}
            >
              <span className="block font-semibold">{m.label}</span>
              <span className="mt-0.5 block text-xs text-zinc-600 dark:text-zinc-400">{m.hint}</span>
            </button>
          ))}
        </div>
      </section>

      {multiEvent && (
        <section className="card space-y-3 p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-semibold">Events</h3>
            <span className="text-xs text-zinc-500">{events.length ? `${events.length} selected · questions are split evenly` : "Pick one or more"}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {catalogs.map((c) => {
              const on = events.includes(c.event);
              return (
                <button
                  key={c.event}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleEvent(c.event)}
                  className={`rounded-full border px-3 py-1.5 text-sm transition ${
                    on ? "border-brand-500 bg-brand-600 text-white" : "border-zinc-300 hover:border-brand-400 dark:border-zinc-700"
                  }`}
                >
                  {c.name}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {chosen.map((c) => {
        const groups = new Map<string, typeof c.topics>();
        for (const t of c.topics) {
          const g = t.group ?? "Topics";
          (groups.get(g) ?? groups.set(g, []).get(g)!).push(t);
        }
        const selectedHere = [...topics].filter((t) => t.startsWith(c.event + ":")).length;
        return (
          <section key={c.event} className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-semibold">{chosen.length > 1 ? `${c.name} topics` : "Topics"}</h3>
              <span className="flex items-center gap-3 text-xs text-zinc-500">
                {selectedHere ? `${selectedHere} selected` : "All topics"}
                {selectedHere > 0 && (
                  <button
                    type="button"
                    className="font-medium text-brand-700 hover:underline dark:text-brand-300"
                    onClick={() => setTopics(new Set([...topics].filter((t) => !t.startsWith(c.event + ":"))))}
                  >
                    Clear
                  </button>
                )}
              </span>
            </div>
            <div className={`grid gap-3 ${groups.size > 1 ? "lg:grid-cols-2" : ""}`}>
              {[...groups].map(([g, ts]) => {
                const keys = ts.map((t) => `${c.event}:${t.slug}`);
                return (
                  <div key={g} className="card p-4">
                    <div className="mb-2.5 flex items-center justify-between gap-2">
                      <h4 className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">{g}</h4>
                      <button type="button" onClick={() => toggleGroup(keys)} className="text-xs font-medium text-brand-700 hover:underline dark:text-brand-300">
                        {keys.every((k) => topics.has(k)) ? "Deselect all" : "Select all"}
                      </button>
                    </div>
                    <div className="grid gap-1.5 sm:grid-cols-2">
                      {ts.map((t) => {
                        const key = `${c.event}:${t.slug}`;
                        const on = topics.has(key);
                        const n = topicCount(t, level, format);
                        const locked = t.level > level;
                        return (
                          <label
                            key={t.slug}
                            className={`flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 text-sm transition ${
                              on ? "border-brand-500 bg-brand-50 dark:bg-brand-950/40" : "border-zinc-200 hover:border-brand-400 dark:border-zinc-800"
                            } ${locked ? "opacity-50" : ""}`}
                            title={locked ? `${LEVEL_NAMES[t.level]} and above only` : undefined}
                          >
                            <input type="checkbox" className="size-4 accent-brand-600" checked={on} onChange={() => toggleTopic(key)} />
                            <span className="min-w-0 flex-1 leading-tight">{t.label}</span>
                            <span className="shrink-0 text-[11px] tabular-nums text-zinc-400">
                              {t.generators > 0 && generated && !locked ? "∞" : n}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}

      {chosen.length > 0 && (
        <section className="card grid gap-5 p-5 md:grid-cols-2">
          {mode !== "unlimited" && (
            <fieldset>
              <legend className="mb-1.5 text-sm font-semibold">Questions</legend>
              <div className="flex flex-wrap gap-1.5">
                {COUNTS[mode].map((n) => (
                  <button
                    key={n}
                    type="button"
                    aria-pressed={count === n}
                    onClick={() => {
                      setCount(n);
                      if (mode === "test") setMinutes(defaultMinutes(n));
                      setShare(null);
                    }}
                    className={`min-w-12 rounded-lg border px-3 py-1.5 text-sm tabular-nums ${count === n ? "border-brand-500 bg-brand-600 text-white" : "border-zinc-300 dark:border-zinc-700"}`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </fieldset>
          )}
          {mode === "test" && (
            <fieldset>
              <legend className="mb-1.5 text-sm font-semibold">Time limit</legend>
              <div className="flex flex-wrap gap-1.5">
                {MINUTES.map((m) => (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={minutes === m}
                    onClick={() => {
                      setMinutes(m);
                      setShare(null);
                    }}
                    className={`rounded-lg border px-3 py-1.5 text-sm ${minutes === m ? "border-brand-500 bg-brand-600 text-white" : "border-zinc-300 dark:border-zinc-700"}`}
                  >
                    {m ? `${m} min` : "Untimed"}
                  </button>
                ))}
              </div>
            </fieldset>
          )}
          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold">Tournament level</legend>
            <div className="flex flex-wrap gap-1.5">
              {([1, 2, 3] as const).map((l) => (
                <button
                  key={l}
                  type="button"
                  aria-pressed={level === l}
                  onClick={() => {
                    setLevel(l);
                    setShare(null);
                  }}
                  className={`rounded-lg border px-3 py-1.5 text-sm ${level === l ? "border-brand-500 bg-brand-600 text-white" : "border-zinc-300 dark:border-zinc-700"}`}
                >
                  {LEVEL_NAMES[l]}
                </button>
              ))}
            </div>
            <p className="mt-1 text-xs text-zinc-500">
              {level === 3 ? "Every topic, including National-only material." : `Only topics in the ${LEVEL_NAMES[level]} rules.`}
            </p>
          </fieldset>
          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold">Answer format</legend>
            <div className="flex flex-wrap gap-1.5">
              {FORMATS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={format === f.id}
                  title={f.hint}
                  onClick={() => {
                    setFormat(f.id);
                    setShare(null);
                  }}
                  className={`rounded-lg border px-3 py-1.5 text-sm ${format === f.id ? "border-brand-500 bg-brand-600 text-white" : "border-zinc-300 dark:border-zinc-700"}`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <p className="mt-1 text-xs text-zinc-500">{FORMATS.find((f) => f.id === format)!.hint}</p>
          </fieldset>
          {chosen.some((c) => c.generators > 0) && (
            <label className="flex items-start gap-2.5 text-sm md:col-span-2">
              <input type="checkbox" className="mt-0.5 size-4 accent-brand-600" checked={generated} onChange={(e) => setGenerated(e.target.checked)} />
              <span>
                <span className="font-semibold">Include worked calculation problems</span>
                <span className="block text-xs text-zinc-500">Fresh numbers every time, each with a step-by-step solution the app has checked.</span>
              </span>
            </label>
          )}
        </section>
      )}

      {chosen.length > 0 && (
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            className="btn btn-primary px-6 py-2.5 text-base"
            disabled={busy || tooFew || !events.length}
            onClick={() => onStart(result((Date.now() ^ Math.floor(Math.random() * 2 ** 31)) >>> 0 || 1))}
          >
            {busy ? "Building…" : mode === "test" ? "Start the test" : mode === "unlimited" ? "Start unlimited" : "Start practice"}
          </button>
          <span className="text-sm text-zinc-500">
            {tooFew
              ? "No questions match. Try another format or level."
              : mode === "unlimited"
                ? unlimitedGen
                  ? `${available} questions + unlimited worked problems`
                  : `${available} questions`
                : `${Math.min(count, unlimitedGen ? count : available)} of ${available}${unlimitedGen ? "+" : ""} matching questions${mode === "test" && minutes ? ` · ${minutes} min` : ""}`}
          </span>
          {mode !== "unlimited" && !tooFew && (
            <button type="button" className="ml-auto text-sm font-medium text-brand-700 hover:underline dark:text-brand-300" onClick={makeShare}>
              Share as a test code
            </button>
          )}
        </div>
      )}

      {share && (
        <div className="card space-y-3 border-brand-200 p-4 dark:border-brand-900">
          <p className="text-sm">
            Anyone with this link gets <strong>exactly the same {mode === "test" ? "test" : "questions"}</strong> — handy for a team quiz or a study group.
          </p>
          <label className="block text-xs font-medium text-zinc-500">
            Title (optional)
            <input className="input mt-1" maxLength={80} placeholder="e.g. Week 3 respiratory quiz" value={title} onChange={(e) => setTitle(e.target.value)} onBlur={makeShare} />
          </label>
          <div className="flex gap-2">
            <input className="input font-mono text-xs" readOnly value={shareUrl} onFocus={(e) => e.target.select()} aria-label="Share link" />
            <button
              type="button"
              className="btn btn-secondary shrink-0"
              onClick={() => {
                void navigator.clipboard?.writeText(shareUrl).then(() => setCopied(true));
              }}
            >
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/** Link that opens a share code (the demo uses hash routes). */
export function shareLink(code: string): string {
  if (typeof window === "undefined") return `/practice?code=${code}`;
  if ((window as unknown as { __SOG_DEMO?: boolean }).__SOG_DEMO) return `${location.href.split("#")[0]}#practice-code-${code}`;
  return `${location.origin}/practice?code=${code}`;
}
