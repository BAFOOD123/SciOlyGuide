import { useEffect, useState, useSyncExternalStore } from "react";
import { CIPHERS, EVENT_DESCRIPTION, SCORING, cipherInfo, generate, grade, isCipherType, specialBonus, timedBonus, type CipherType } from "@sciolyguide/codebusters";
import type { AttemptState } from "@/lib/codebusters-types";
import { PracticeClient } from "@/components/codebusters/PracticeClient";
import { TimedClient } from "@/components/codebusters/TimedClient";
import { TestClient, TestReview } from "@/components/codebusters/TestClient";
import { ConfirmButton } from "@/components/codebusters/common";
import { LearnContent } from "@/components/codebusters/LearnContent";
import { HomeView } from "@/components/home/HomeView";
import { RmHub } from "@/components/rocks/RmHub";
import { QuizReview, QuizRunner } from "@/components/rocks/QuizRunner";
import { Flashcards } from "@/components/rocks/Flashcards";
import { SpecimenGallery } from "@/components/rocks/SpecimenGallery";
import { ReferenceTables } from "@/components/rocks/ReferenceTables";
import { BUILD_BLOCK, DIV_C_EVENTS, eventBySlug } from "@/lib/events";
import { guideFor } from "@/lib/guides.generated";
import { labelSetBySlug } from "@/lib/anatomy";
import { LabelDrill } from "@/components/anatomy/LabelDrill";
import { buildDeck, buildSessionView, weightedPhotoPool } from "@/lib/rocks-core";
import { PhotoDrill } from "@/components/rocks/PhotoDrill";
import { CreditsList } from "@/components/rocks/CreditsList";
import { masteryOf } from "@/lib/rocks-types";
import { SPECIMENS, specimensFor, type Focus } from "@sciolyguide/rocks-minerals";
import { present } from "@sciolyguide/qbank";
import { allCatalogs, catalogFor, questionById } from "@sciolyguide/qbank/banks";
import { PracticeApp } from "@/components/practice/PracticeApp";
import { SavedList } from "@/components/practice/SavedList";
import { EventHub } from "@/components/events/EventHub";
import { AddEventButton } from "@/components/events/AddEventButton";
import { EventsIndex } from "@/components/events/EventsIndex";
import { eventCounts } from "@/lib/event-counts";
import { drillFor, toolsFor } from "@/lib/event-tools";
import { PowderLab } from "@/components/drills/PowderLab";
import { OutbreakDrill } from "@/components/drills/OutbreakDrill";
import { GeneticsDrill } from "@/components/drills/GeneticsDrill";
import { ResistorDrill } from "@/components/drills/ResistorDrill";
import { setupFromParams } from "@/lib/practice-params";
import { demoRmStats, finishRm } from "./rocks-actions";
import { createPracticeAttempt, createTest, startTimed, submitTest, testQuestions } from "./actions";
import { computeStats, revealOf, toPublic } from "./helpers";
import { demoBookmarkIds, demoDashboard, demoEventStats, demoMistakeIds } from "./qbank-demo";
import { toView } from "./Link";
import { EventOfficialTests } from "@/components/official/EventOfficialTests";
import { TestLibrary } from "@/components/official/TestLibrary";
import { OfficialTestView } from "@/components/official/OfficialTestView";
import { filterFromParams, filterTests, filterToQuery, officialTest, officialTestCounts, officialTests, officialTestsFor, SYNCED_ON, topicRule, type OfficialAttempt } from "@/lib/official-tests";
import { answerKeyFor, gradedTestIds } from "@/lib/official-keys";
import { navigate, store, type DemoAttempt } from "./store";

const spToObj = (qs: string): Record<string, string> => Object.fromEntries(new URLSearchParams(qs));

const fmt = (ms: number | null) => {
  if (ms === null) return "—";
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

const FAMILY_COLOR: Record<string, string> = {
  Substitution: "bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-200",
  Polybius: "bg-violet-100 text-violet-800 dark:bg-violet-900/50 dark:text-violet-200",
  Transposition: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200",
  Polyalphabetic: "bg-rose-100 text-rose-800 dark:bg-rose-900/50 dark:text-rose-200",
  Other: "bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200",
};

function attemptState(a: DemoAttempt): AttemptState {
  const notes = a.notes as Record<string, unknown> & { _hinted?: number[] };
  return {
    id: a.id,
    status: a.status,
    response: a.response,
    notes,
    elapsedMs: a.elapsedMs,
    checks: a.checks,
    hints: a.hints,
    hinted: notes._hinted ?? [],
    score: a.score,
    errors: a.errors,
  };
}

function Crumb({ children }: { children: React.ReactNode }) {
  return (
    <nav className="text-sm text-zinc-500">
      <a href="#codebusters" className="hover:underline">
        Codebusters
      </a>{" "}
      / <span className="text-zinc-800 dark:text-zinc-200">{children}</span>
    </nav>
  );
}

/* ------------------------------------ Hub ------------------------------------ */

function HubView() {
  const stats = computeStats(store.attempts());
  const rec = stats.recommended ? cipherInfo(stats.recommended) : null;
  return (
    <div className="space-y-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <p className="text-sm font-medium text-brand-600 dark:text-brand-300">Division C · 2026–27</p>
          <h1 className="text-3xl font-semibold tracking-tight [text-wrap:balance]">Codebusters</h1>
          <blockquote className="max-w-2xl text-zinc-700 dark:text-zinc-300">
            “{EVENT_DESCRIPTION.text}”{" "}
            <a className="text-xs text-zinc-500 underline" href={EVENT_DESCRIPTION.source.url} target="_blank" rel="noreferrer">
              {EVENT_DESCRIPTION.source.label}
            </a>
          </blockquote>
          <a href="#event-codebusters" className="inline-flex text-sm font-medium text-brand-600 hover:underline dark:text-brand-300">
            Read the full event guide →
          </a>
          <p className="max-w-2xl text-sm text-zinc-600 dark:text-zinc-400">
            Unlimited generated puzzles for every 2027 cipher, scored by tournament rules ({SCORING.freeErrors} free errors, then −
            {SCORING.penaltyPerError} each).
          </p>
        </div>
        <dl className="flex gap-6 text-sm">
          {[
            ["Solved", String(stats.totalSolved)],
            ["Streak", `${stats.streakDays}d`],
            ["Best timed", fmt(stats.bestTimedMs)],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="text-zinc-500">{k}</dt>
              <dd className="text-2xl font-semibold tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
      </header>

      <section className="grid gap-4 md:grid-cols-3">
        <form action={startTimed} className="card flex flex-col gap-3 p-5">
          <h2 className="font-semibold">Timed question</h2>
          <p className="flex-1 text-sm text-zinc-600 dark:text-zinc-400">
            The test opener: an Aristocrat against the clock. Solve it in under 10 minutes for {SCORING.timedBonusPerSecond} bonus points per
            second left.
          </p>
          <button className="btn btn-primary self-start">Start the clock</button>
        </form>
        <div className="card flex flex-col gap-3 p-5">
          <h2 className="font-semibold">Full mock test</h2>
          <p className="flex-1 text-sm text-zinc-600 dark:text-zinc-400">
            {SCORING.testMinutes} minutes with a tournament question mix, a timed question and three special bonus questions.
          </p>
          <div className="flex flex-wrap gap-2">
            <form action={createTest.bind(null, "regional")}>
              <button className="btn btn-primary">Regional</button>
            </form>
            <form action={createTest.bind(null, "state")}>
              <button className="btn btn-secondary">State / Nationals</button>
            </form>
            <a href="#tests" className="btn btn-ghost">
              Past tests
            </a>
          </div>
        </div>
        <div className="card flex flex-col gap-3 p-5">
          <h2 className="font-semibold">Recommended next</h2>
          {rec && (
            <>
              <p className="flex-1 text-sm text-zinc-600 dark:text-zinc-400">
                <b className="text-zinc-900 dark:text-zinc-100">{rec.name}</b>:{" "}
                {stats.byType[rec.type].attempts === 0
                  ? "you haven't tried this one yet."
                  : `your weakest cipher (${Math.round((stats.byType[rec.type].accuracy ?? 0) * 100)}% solved).`}
              </p>
              <a href={`#practice-${rec.type}`} className="btn btn-primary self-start">
                Practice {rec.name}
              </a>
            </>
          )}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Ciphers</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CIPHERS.map((c) => {
            const s = stats.byType[c.type];
            const pct = s.accuracy === null ? 0 : Math.round(s.accuracy * 100);
            return (
              <div key={c.type} className="card flex flex-col gap-3 p-5">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-semibold">{c.name}</h3>
                  <span className={`chip ${FAMILY_COLOR[c.family]}`}>{c.family}</span>
                </div>
                <p className="flex-1 text-sm text-zinc-600 dark:text-zinc-400">{c.blurb}</p>
                <div className="space-y-1.5">
                  <div className="h-1.5 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                    <div className="h-full rounded-full bg-brand-500" style={{ width: `${pct}%` }} />
                  </div>
                  <p className="flex justify-between gap-2 text-xs text-zinc-500">
                    <span>{s.attempts ? `${s.solved}/${s.attempts} solved` : "Not started"}</span>
                    <span className="tabular-nums">
                      median {fmt(s.medianMs)} · best {fmt(s.bestMs)}
                    </span>
                  </p>
                </div>
                <div className="flex gap-2">
                  <a href={`#practice-${c.type}`} className="btn btn-primary flex-1">
                    Practice
                  </a>
                  <a href={`#learn-${c.type}`} className="btn btn-secondary">
                    Learn
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {stats.recent.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl font-semibold">Recent activity</h2>
          <div className="card divide-y divide-zinc-100 dark:divide-zinc-800">
            {stats.recent.map((a) => (
              <div key={a.id} className="flex flex-wrap items-center gap-3 px-5 py-3 text-sm">
                <span className="w-40 font-medium">{isCipherType(a.cipherType) ? cipherInfo(a.cipherType).name : a.cipherType}</span>
                <span className="chip bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">{a.kind}</span>
                <span className={a.status === "solved" ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}>{a.status}</span>
                <span className="ml-auto tabular-nums text-zinc-500">
                  {a.score ?? 0}/{a.points} pts{a.kind !== "test" && ` · ${fmt(a.elapsedMs)}`}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

/* --------------------------------- Practice ---------------------------------- */

function PracticeView({ type }: { type: CipherType }) {
  const info = cipherInfo(type);
  const mine = store
    .attempts()
    .filter((a) => a.kind === "practice" && a.cipherType === type)
    .sort((a, b) => b.startedAt - a.startedAt);
  const attempt = mine.find((a) => a.status === "active") ?? createPracticeAttempt(type, mine[0]?.spec.options ?? info.defaults);
  const puzzle = generate(attempt.spec);
  return (
    <div className="space-y-4">
      <Crumb>{info.name}</Crumb>
      <PracticeClient
        key={attempt.id}
        puzzle={toPublic(puzzle)}
        attempt={attemptState(attempt)}
        info={info}
        options={{ ...info.defaults, ...attempt.spec.options }}
      />
    </div>
  );
}

/* ----------------------------------- Learn ----------------------------------- */

function LearnView({ type }: { type: CipherType }) {
  return (
    <article className="mx-auto max-w-3xl space-y-6">
      <Crumb>Learn {cipherInfo(type).name}</Crumb>
      <LearnContent type={type} practiceHref={`#practice-${type}`} />
    </article>
  );
}

/* ----------------------------------- Timed ----------------------------------- */

function TimedView() {
  const all = store.attempts().filter((a) => a.kind === "timed");
  const active = all.filter((a) => a.status === "active").sort((a, b) => b.startedAt - a.startedAt)[0];
  if (active) {
    return (
      <div className="space-y-4">
        <Crumb>Timed question</Crumb>
        <TimedClient key={active.id} puzzle={toPublic(generate(active.spec))} startedAt={active.startedAt} attempt={{ ...attemptState(active), elapsedMs: 0 }} />
      </div>
    );
  }
  const history = all.filter((a) => a.status === "solved").sort((a, b) => b.finishedAt! - a.finishedAt!).slice(0, 10);
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="card space-y-4 p-6 text-center">
        <h1 className="text-2xl font-semibold">Timed question</h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          Every Codebusters test opens with a timed Aristocrat. The clock stops when your answer has at most {SCORING.freeErrors} errors. Each
          second under {SCORING.timedLimitSeconds / 60} minutes is worth {SCORING.timedBonusPerSecond} bonus points.
        </p>
        <form action={startTimed}>
          <button className="btn btn-primary px-6 py-3 text-base">Start the clock</button>
        </form>
      </div>
      {history.length > 0 && (
        <div className="card p-5">
          <h2 className="mb-3 font-semibold">Your recent solves</h2>
          <ul className="space-y-1 text-sm">
            {history.map((h) => (
              <li key={h.id} className="flex justify-between tabular-nums">
                <span>{new Date(h.finishedAt!).toLocaleDateString()}</span>
                <span>
                  {fmt(h.elapsedMs)} · bonus {timedBonus(h.elapsedMs / 1000)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/* ----------------------------------- Tests ----------------------------------- */

function TestsView() {
  const tests = Object.values(store.get().tests).sort((a, b) => b.startedAt - a.startedAt);
  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <Crumb>Mock tests</Crumb>
        <h1 className="text-3xl font-semibold tracking-tight">Mock tests</h1>
        <p className="max-w-2xl text-zinc-600 dark:text-zinc-400">
          A full {SCORING.testMinutes}-minute Division C test. Question 1 is the timed Aristocrat, three questions are marked ★ special bonus, and
          the mix follows what the 2027 rules allow at each level. The test submits itself when time runs out.
        </p>
      </header>
      <div className="grid gap-4 sm:grid-cols-2">
        {(["regional", "state"] as const).map((lvl) => (
          <form key={lvl} action={createTest.bind(null, lvl)} className="card space-y-3 p-5">
            <h2 className="font-semibold">{lvl === "regional" ? "Regional / Invitational" : "State / Nationals"}</h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              {lvl === "regional"
                ? "About 14–15 questions. Porta and Nihilist are decode-only, and Homophonic is cryptanalysis."
                : "About 19–20 questions, with more Xenocrypts and cryptanalysis versions of Porta, Nihilist and Checkerboard."}
            </p>
            <button className="btn btn-primary">Start {lvl === "regional" ? "Regional" : "State"} test</button>
          </form>
        ))}
      </div>
      {tests.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl font-semibold">Your tests</h2>
          <div className="card divide-y divide-zinc-100 dark:divide-zinc-800">
            {tests.map((t) => (
              <a key={t.id} href={`#test-${t.id}`} className="flex flex-wrap items-center gap-3 px-5 py-3 text-sm hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                <span className="w-44">{new Date(t.startedAt).toLocaleString()}</span>
                <span className="chip bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">{t.level}</span>
                <span className="ml-auto font-semibold tabular-nums">{t.finishedAt ? `${t.score} pts` : "In progress →"}</span>
              </a>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function TestView({ id }: { id: string }) {
  const test = store.get().tests[id];
  const expired = !!test && !test.finishedAt && Date.now() > test.endsAt + 30_000;
  useEffect(() => {
    if (expired) void submitTest(id);
  }, [expired, id]);
  if (!test) return <NotFound />;
  const rows = testQuestions(id);
  const specials = new Set(test.specials);
  const level = test.level === "state" ? "State / Nationals" : "Regional";

  if (!test.finishedAt) {
    if (expired) return <p className="text-zinc-500">Time is up. Grading…</p>;
    return (
      <div className="space-y-4">
        <Crumb>Mock test ({level})</Crumb>
        <TestClient
          key={id}
          testId={id}
          endsAt={test.endsAt}
          questions={rows.map((a) => ({
            attemptId: a.id,
            puzzle: toPublic(generate(a.spec)),
            response: a.response,
            notes: a.notes,
            special: specials.has(a.questionIndex!),
          }))}
          timed={test.timedSeconds !== null ? { seconds: test.timedSeconds, bonus: timedBonus(test.timedSeconds) } : null}
        />
      </div>
    );
  }

  const review = rows.map((a) => {
    const puzzle = generate(a.spec);
    const g = grade(puzzle, a.response);
    return {
      puzzle: toPublic(puzzle),
      response: a.response,
      reveal: revealOf(puzzle, g.wrong),
      score: g.score,
      errors: g.errors,
      special: specials.has(a.questionIndex!),
      penaltyFree: g.solved && g.penalty === 0,
    };
  });
  const base = review.reduce((s, q) => s + q.score, 0);
  const tBonus = test.timedSeconds !== null ? timedBonus(test.timedSeconds) : 0;
  const sBonus = specialBonus(review.filter((q) => q.special && q.penaltyFree).length);
  const solved = review.filter((q) => q.errors <= q.puzzle.answer.freeErrors).length;
  return (
    <div className="space-y-6">
      <Crumb>Mock test results</Crumb>
      <div className="card grid gap-6 p-6 sm:grid-cols-[auto_1fr]">
        <div>
          <p className="text-sm text-zinc-500">{level} mock test</p>
          <p className="text-5xl font-semibold tabular-nums">{test.score}</p>
          <p className="text-sm text-zinc-500">points</p>
        </div>
        <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
          {[
            ["Questions", `${base} / ${test.maxScore}`],
            ["Timed bonus", `+${tBonus}`],
            ["Special bonus", `+${sBonus}`],
            ["Solved", `${solved}/${review.length}`],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="text-zinc-500">{k}</dt>
              <dd className="text-xl font-semibold tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
      <TestReview questions={review} />
      <div className="flex flex-wrap gap-2">
        <a href="#tests" className="btn btn-primary">
          Take another test
        </a>
        <a href="#codebusters" className="btn btn-secondary">
          Back to Codebusters
        </a>
      </div>
    </div>
  );
}

function NotFound() {
  return (
    <div className="mx-auto max-w-md space-y-4 py-16 text-center">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="text-zinc-600 dark:text-zinc-400">That page doesn&apos;t exist in this demo.</p>
      <a href="#home" className="btn btn-primary">
        Go home
      </a>
    </div>
  );
}

/* ------------------------------- Home and events ------------------------------ */

function HomeDemo() {
  return <HomeView {...demoDashboard("Demo student", store.get().events)} teamsEnabled={false} />;
}

function EventsDemo() {
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <p className="text-sm font-medium text-brand-700 dark:text-brand-300">Division C · 2026–27 season</p>
        <h1 className="text-3xl font-semibold tracking-tight">All 23 events</h1>
        <p className="max-w-2xl text-zinc-600 dark:text-zinc-400">
          Every event has a study guide, practice questions and its own tools — ID drills, cipher workspaces, calculators and build logs.
        </p>
      </header>
      <EventsIndex mine={store.get().events} counts={eventCounts()} />
    </div>
  );
}

function MultiPracticeDemo({ qs }: { qs: string }) {
  const sp = spToObj(qs);
  const initial = setupFromParams(sp);
  const code = typeof sp.code === "string" ? sp.code : null;
  const mine = store.get().events;
  const catalogs = allCatalogs().sort((a, b) => Number(mine.includes(b.event)) - Number(mine.includes(a.event)) || a.name.localeCompare(b.name));
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="space-y-1">
        <h1 className="text-3xl font-semibold tracking-tight">Practice</h1>
        <p className="text-zinc-600 dark:text-zinc-400">Build a set or a timed test from one event or several. Every question has a checked answer and an explanation.</p>
      </header>
      <PracticeApp
        catalogs={catalogs}
        multiEvent
        shareCode={code}
        initial={{ level: 3, events: initial.events ?? mine.filter((m) => catalogs.some((c) => c.event === m)).slice(0, 1), ...initial }}
        bookmarked={demoBookmarkIds()}
      />
    </div>
  );
}

function ReviewDemo() {
  const ids = demoMistakeIds();
  const items = ids.slice(0, 300).flatMap((id, i) => {
    const q = questionById(id);
    return q ? [present(q, "mixed", i + 1)] : [];
  });
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="space-y-1">
        <h1 className="text-3xl font-semibold tracking-tight">Mistakes to re-learn</h1>
        <p className="text-zinc-600 dark:text-zinc-400">Every question whose latest answer was wrong, newest first. Answer one correctly and it drops off the list.</p>
      </header>
      <SavedList title="Mistakes review" items={items} catalogs={allCatalogs()} bookmarked={demoBookmarkIds()} emptyText="No mistakes to review. Questions you miss will collect here." />
    </div>
  );
}

function BookmarksDemo() {
  const ids = demoBookmarkIds();
  const items = ids.flatMap((id, i) => {
    const q = questionById(id);
    return q ? [present(q, "mixed", i + 1)] : [];
  });
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="space-y-1">
        <h1 className="text-3xl font-semibold tracking-tight">Bookmarks</h1>
        <p className="text-zinc-600 dark:text-zinc-400">Questions you starred (press B on any question). Hide the answers to quiz yourself, or practice them as a set.</p>
      </header>
      <SavedList title="Bookmarked questions" items={items} catalogs={allCatalogs()} bookmarked={ids} removable emptyText="No bookmarks yet. Tap ☆ Save on any question (or press B) to keep it here." />
    </div>
  );
}

function EventDemo({ slug }: { slug: string }) {
  const e = eventBySlug(slug);
  if (!e) return <NotFound />;
  // Codebusters and Rocks and Minerals keep their own rich hubs.
  if (slug === "codebusters") return <HubView />;
  if (slug === "rocks-and-minerals") return <RmHub stats={demoRmStats()} />;
  const guide = guideFor(slug);
  const catalog = catalogFor(slug);
  return (
    <EventHub
      event={e}
      catalog={catalog}
      stats={demoEventStats(slug)}
      guide={guide && { summary: guide.summary, toc: guide.toc, html: catalog ? undefined : guide.html }}
      tools={toolsFor(slug)}
      mine={store.get().events.includes(slug)}
      addControl={<AddEventButton slug={slug} />}
      official={(() => {
        const tests = officialTestsFor(slug);
        return (
          <EventOfficialTests
            event={e}
            tests={tests.slice(0, 6)}
            total={tests.length}
            matching={tests.filter((t) => t.relevance === "season" || t.relevance === "topics").length}
            topic={topicRule(slug)?.label}
            graded={new Set(gradedTestIds())}
            best={bestOf(store.get().officialAttempts)}
          />
        );
      })()}
    />
  );
}

/* ----------------------------- Official tests ----------------------------- */

function bestOf(attempts: OfficialAttempt[]): Record<string, { score: number; max: number }> {
  const out: Record<string, { score: number; max: number }> = {};
  for (const a of attempts) {
    const b = out[a.testId];
    if (!b || a.score / a.maxScore > b.score / b.max) out[a.testId] = { score: a.score, max: a.maxScore };
  }
  return out;
}

const LIB_PAGE = 40;

function OfficialLibraryDemo({ qs }: { qs: string }) {
  const { filter, page } = filterFromParams(Object.fromEntries(new URLSearchParams(qs)));
  const graded = gradedTestIds();
  const all = officialTests();
  const matches = filterTests(all, filter, new Set(graded));
  const counts = officialTestCounts();
  const events = DIV_C_EVENTS.filter((e) => counts[e.slug]).map((e) => ({ slug: e.slug, name: e.name, count: counts[e.slug] ?? 0 }));
  const seasons = [...new Set(all.map((t) => t.season))].sort((a, b) => b - a);
  const p = Math.min(page, Math.max(1, Math.ceil(matches.length / LIB_PAGE)));
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="space-y-2">
        <p className="text-sm font-medium text-brand-700 dark:text-brand-300">Division C · real tournament tests</p>
        <h1 className="text-3xl font-semibold tracking-tight">Official tests</h1>
        <p className="max-w-2xl text-zinc-600 dark:text-zinc-400">
          {all.length.toLocaleString()} full-length tests from invitationals and tournaments, most with the official key. Sit one on a timer with the packet on screen, then score it
          {graded.length ? " (or let the app grade it on a digital answer sheet)" : ""} and track your scores.
        </p>
      </header>
      <TestLibrary
        key={qs}
        rows={matches.slice((p - 1) * LIB_PAGE, p * LIB_PAGE)}
        total={matches.length}
        filter={filter}
        page={p}
        pageSize={LIB_PAGE}
        events={events}
        seasons={seasons}
        graded={graded}
        best={bestOf(store.get().officialAttempts)}
        syncedOn={SYNCED_ON}
        onFilter={(f) => navigate(`official${filterToQuery(f)}`)}
      />
    </div>
  );
}

function OfficialTestDemo({ id }: { id: string }) {
  const test = officialTest(id);
  const e = test && eventBySlug(test.event);
  if (!test || !e) return <NotFound />;
  return (
    <OfficialTestView
      test={test}
      eventName={e.name}
      eventHref={e.href}
      answerKey={answerKeyFor(id)}
      attempts={store.get().officialAttempts.filter((a) => a.testId === id)}
      topic={topicRule(e.slug)?.label}
    />
  );
}

function GuideDemo({ slug }: { slug: string }) {
  const e = eventBySlug(slug);
  if (!e) return <NotFound />;
  const guide = guideFor(slug);
  const sameBlock = e.block === BUILD_BLOCK ? [] : DIV_C_EVENTS.filter((o) => o.block === e.block && o.slug !== e.slug);
  return (
    <div className="mx-auto max-w-6xl">
      <nav className="mb-4 text-sm text-zinc-500">
        <a href="#events" className="hover:underline">Events</a> /{" "}
        <a href={`#event-${slug}`} className="hover:underline">{e.name}</a> /{" "}
        <span className="text-zinc-800 dark:text-zinc-200">Study guide</span>
      </nav>
      <header className="mb-6 space-y-2">
        <p className="text-sm font-medium text-brand-600 dark:text-brand-300">{e.category}</p>
        <h1 className="text-3xl font-semibold tracking-tight">{e.name}</h1>
        {guide?.summary && <p className="text-lg text-zinc-700 dark:text-zinc-300">{guide.summary}</p>}
        <div className="flex flex-wrap gap-2 pt-1">
          <a className="btn btn-primary" href={`#event-${slug}`}>{e.block === BUILD_BLOCK ? `${e.name} event page` : `Practice ${e.name}`}</a>
          <a className="btn btn-secondary" href={e.officialUrl} target="_blank" rel="noreferrer">Official rules & resources ↗</a>
        </div>
      </header>
      {guide ? (
        <div className="gap-8 lg:flex">
          {guide.toc.length > 1 && (
            <nav aria-label="Contents" className="mb-6 shrink-0 lg:sticky lg:top-6 lg:mb-0 lg:max-h-[calc(100vh-3rem)] lg:w-56 lg:self-start lg:overflow-auto">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">On this page</p>
              <ul className="space-y-1 text-sm">
                {guide.toc.map((t) => (
                  <li key={t.id}>
                    <a
                      href={`#${t.id}`}
                      onClick={(ev) => {
                        // Scroll without changing the hash (which drives demo routing).
                        ev.preventDefault();
                        document.getElementById(t.id)?.scrollIntoView({ behavior: "smooth", block: "start" });
                      }}
                      className="block rounded px-2 py-1 text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                    >
                      {t.text}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          )}
          <article className="guide-prose min-w-0 flex-1" dangerouslySetInnerHTML={{ __html: guide.html }} />
        </div>
      ) : (
        <div className="card space-y-3 p-5">
          <blockquote className="text-zinc-700 dark:text-zinc-300">“{e.description}”</blockquote>
          <p className="text-sm text-zinc-500">A full study guide for this event is coming soon.</p>
          <dl className="grid gap-4 pt-2 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-zinc-500">2027 national conflict block</dt>
              <dd className="font-semibold">{e.block === BUILD_BLOCK ? "Block 7 (build events)" : `Block ${e.block}`}</dd>
              {sameBlock.length > 0 && <dd className="mt-1 text-zinc-600 dark:text-zinc-400">Same block as {sameBlock.map((o) => o.name).join(", ")}.</dd>}
            </div>
            <div>
              <dt className="text-zinc-500">Format</dt>
              <dd className="font-semibold">{e.build ? "Built before the tournament" : "Competed on site"}</dd>
            </div>
          </dl>
        </div>
      )}
    </div>
  );
}

function EventCrumb({ slug, name, children }: { slug: string; name: string; children: React.ReactNode }) {
  return (
    <nav className="text-sm text-zinc-500" aria-label="Breadcrumb">
      <a href="#events" className="hover:underline">Events</a> /{" "}
      <a href={`#event-${slug}`} className="hover:underline">{name}</a> /{" "}
      <span className="text-zinc-800 dark:text-zinc-200">{children}</span>
    </nav>
  );
}

function PracticeDemo({ slug, qs }: { slug: string; qs: string }) {
  const e = eventBySlug(slug);
  const catalog = catalogFor(slug);
  if (!e || !catalog) return <NotFound />;
  const initial = setupFromParams(spToObj(qs), slug);
  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <EventCrumb slug={slug} name={e.name}>Practice</EventCrumb>
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{e.name} practice</h1>
      <PracticeApp
        catalogs={[catalog]}
        initial={{ level: 3, ...initial }}
        bookmarked={demoBookmarkIds(slug)}
        backHref={`#${toView(e.href)}`}
        backLabel={`Back to ${e.name}`}
      />
    </div>
  );
}

function MistakesDemo({ slug }: { slug: string }) {
  const e = eventBySlug(slug);
  const catalog = catalogFor(slug);
  if (!e || !catalog) return <NotFound />;
  const ids = demoMistakeIds(slug);
  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <EventCrumb slug={slug} name={e.name}>Mistakes</EventCrumb>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">Every question whose most recent answer was wrong. Get one right and it leaves this list.</p>
      <PracticeApp
        catalogs={[catalog]}
        preset={{ title: `${e.name}: review mistakes`, ids: ids.slice(0, 100), empty: "No mistakes to review — nice work." }}
        bookmarked={demoBookmarkIds(slug)}
        backHref={`#${toView(e.href)}`}
        backLabel={`Back to ${e.name}`}
      />
    </div>
  );
}

/* ----------------------------- Rocks and Minerals ----------------------------- */

function RmCrumb({ children }: { children: React.ReactNode }) {
  return (
    <nav className="text-sm text-zinc-500">
      <a href="#rocks" className="hover:underline">Rocks and Minerals</a> / <span className="text-zinc-800 dark:text-zinc-200">{children}</span>
    </nav>
  );
}

function RmQuizDemo({ id }: { id: string }) {
  const sess = store.get().rmSessions[id];
  const expired = !!sess && !sess.finishedAt && !!sess.endsAt && Date.now() > sess.endsAt + 15_000;
  useEffect(() => {
    if (expired) void finishRm(id);
  }, [expired, id]);
  if (!sess) return <NotFound />;
  const view = buildSessionView(sess);
  return (
    <div className="space-y-4">
      <div className="mx-auto max-w-3xl">
        <RmCrumb>{view.mode === "stations" ? "Station test" : "Practice"}</RmCrumb>
      </div>
      {view.finished ? <QuizReview view={view} score={sess.score ?? 0} /> : <QuizRunner key={id} view={view} />}
    </div>
  );
}

const FOCI: Focus[] = ["all", "minerals", "rocks", "igneous", "sedimentary", "metamorphic"];
function RmPhotoDemo({ deck }: { deck: string }) {
  const focus = FOCI.includes(deck as Focus) ? (deck as Focus) : "all";
  const stats = demoRmStats();
  return (
    <div className="space-y-5">
      <RmCrumb>Photo ID</RmCrumb>
      <header className="space-y-1">
        <h1 className="text-3xl font-semibold tracking-tight">Photo ID</h1>
        <p className="max-w-2xl text-zinc-600 dark:text-zinc-400">
          Real specimen photos from Wikimedia Commons, several per specimen. Name what you see, use hints if you&apos;re stuck, then answer a follow-up
          about it, the way a tournament station works.
        </p>
      </header>
      <PhotoDrill key={focus} pool={weightedPhotoPool(focus, stats.bySpecimen)} deck={focus} today={stats.photoToday} />
    </div>
  );
}

function RmCardsDemo({ arg }: { arg: string }) {
  const front = arg.endsWith("-name") ? "name" : arg.endsWith("-photo") ? "photo" : "clues";
  const deckName = arg.replace(/-(name|clues|photo)$/, "");
  const focus = FOCI.includes(deckName as Focus) ? (deckName as Focus) : "all";
  const rows = Object.entries(store.get().cards).map(([cardId, c]) => ({ cardId, ...c }));
  const deck = buildDeck(rows, specimensFor(focus).map((s) => s.id));
  return (
    <div className="space-y-4">
      <div className="mx-auto max-w-2xl">
        <RmCrumb>Flashcards</RmCrumb>
      </div>
      <Flashcards key={arg} deck={deck} direction={front} />
    </div>
  );
}

function RmSpecimensDemo() {
  const stats = demoRmStats();
  const mastery = Object.fromEntries(SPECIMENS.map((s) => [s.id, masteryOf(stats.bySpecimen[s.id])]));
  return (
    <div className="space-y-6">
      <RmCrumb>Specimens</RmCrumb>
      <header className="space-y-1">
        <h1 className="text-3xl font-semibold tracking-tight">Specimen gallery</h1>
        <p className="text-zinc-600 dark:text-zinc-400">The 129 specimens of the 2027 National list (the first 92 numbered as on the Ward&apos;s kit). Values are typical; real specimens vary.</p>
      </header>
      <SpecimenGallery mastery={mastery} />
    </div>
  );
}

/* ------------------------------------ Shell ---------------------------------- */

function subscribe(cb: () => void) {
  const off = store.subscribe(cb);
  window.addEventListener("hashchange", cb);
  return () => {
    off();
    window.removeEventListener("hashchange", cb);
  };
}
const snapshot = () => `${location.hash}|${store.version()}`;

const DRILL_UI: Record<string, (p: { seed: number }) => React.ReactNode> = {
  powders: (p) => <PowderLab {...p} />,
  outbreak: (p) => <OutbreakDrill {...p} />,
  genetics: (p) => <GeneticsDrill {...p} />,
  resistors: (p) => <ResistorDrill {...p} />,
};

function DrillDemo({ slug, tool }: { slug: string; tool: string }) {
  const e = eventBySlug(slug);
  const drill = drillFor(slug, tool);
  const ui = DRILL_UI[tool];
  const [seed] = useState(() => (Math.random() * 2 ** 31) >>> 0 || 1);
  if (!e || !drill || !ui) return <NotFound />;
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <nav className="text-sm text-zinc-500">
        <a href="#events" className="hover:underline">Events</a> / <a href={`#event-${slug}`} className="hover:underline">{e.name}</a> /{" "}
        <span className="text-zinc-800 dark:text-zinc-200">{drill.title}</span>
      </nav>
      <header className="space-y-2">
        <p className="eyebrow">{e.name} · study tool</p>
        <h1 className="text-3xl font-semibold tracking-tight">{drill.title}</h1>
        <p className="max-w-3xl text-zinc-600 dark:text-zinc-400">{drill.method}</p>
      </header>
      {ui({ seed })}
    </div>
  );
}

function route(raw: string) {
  const [view = "", qs = ""] = raw.split("?");
  if (!view || view === "home") return <HomeDemo />;
  if (view === "events") return <EventsDemo />;
  if (view === "practice") return <MultiPracticeDemo key={qs} qs={qs} />;
  if (view === "review") return <ReviewDemo />;
  if (view === "bookmarks") return <BookmarksDemo />;
  if (view === "official") return <OfficialLibraryDemo qs={qs} />;
  if (view.startsWith("official-")) return <OfficialTestDemo key={view} id={view.slice(9)} />;
  if (view === "codebusters") return <HubView />;
  if (view === "rocks") return <RmHub stats={demoRmStats()} />;
  if (view === "rocks-specimens") return <RmSpecimensDemo />;
  if (view === "rocks-reference")
    return (
      <div className="space-y-6">
        <RmCrumb>Reference</RmCrumb>
        <h1 className="text-3xl font-semibold tracking-tight">Reference tables</h1>
        <ReferenceTables />
      </div>
    );
  if (view.startsWith("rocks-quiz-")) return <RmQuizDemo key={view} id={view.slice(11)} />;
  if (view.startsWith("rocks-photo-")) return <RmPhotoDemo deck={view.slice(12)} />;
  if (view === "rocks-credits")
    return (
      <div className="space-y-6">
        <RmCrumb>Photo credits</RmCrumb>
        <CreditsList />
      </div>
    );
  if (view.startsWith("rocks-cards-")) return <RmCardsDemo arg={view.slice(12)} />;
  if (view.startsWith("anatomy-label-")) {
    const set = labelSetBySlug(view.slice("anatomy-label-".length));
    if (!set) return <NotFound />;
    return (
      <div className="space-y-4">
        <nav className="mx-auto max-w-5xl text-sm text-zinc-500">
          <a href="#event-anatomy-physiology" className="hover:underline">Anatomy and Physiology</a> / <span className="text-zinc-800 dark:text-zinc-200">Label: {set.title}</span>
        </nav>
        <LabelDrill key={set.slug} set={set} />
      </div>
    );
  }
  if (view.startsWith("event-")) {
    const [slug = "", sub, arg] = view.slice(6).split("/");
    if (!slug) return <NotFound />;
    if (!sub) return <EventDemo key={slug} slug={slug} />;
    if (sub === "practice") return <PracticeDemo key={slug + qs} slug={slug} qs={qs} />;
    if (sub === "mistakes") return <MistakesDemo key={slug} slug={slug} />;
    if (sub === "guide") return <GuideDemo key={slug} slug={slug} />;
    if (sub === "tools" && arg) return <DrillDemo key={slug + arg} slug={slug} tool={arg} />;
    return <NotFound />;
  }
  if (view === "timed") return <TimedView />;
  if (view === "tests") return <TestsView />;
  const [section, ...rest] = view.split("-");
  const arg = rest.join("-");
  if (section === "practice" && isCipherType(arg)) return <PracticeView key={arg} type={arg} />;
  if (section === "learn" && isCipherType(arg)) return <LearnView type={arg} />;
  if (section === "test" && arg) return <TestView key={arg} id={arg} />;
  return <NotFound />;
}

export function App() {
  useSyncExternalStore(subscribe, snapshot, snapshot);
  const raw = location.hash.slice(1);
  const view = raw.split("?")[0] ?? "";
  const chosen = store.get().events;
  const live = DIV_C_EVENTS.filter((e) => e.href).map((e) => e.slug);
  const navEvents = chosen.length ? live.filter((s) => chosen.includes(s)) : live;
  const navItem = (href: string, label: string, active: boolean) => (
    <a href={`#${href}`} className={`btn btn-ghost px-2 sm:px-3 ${active ? "text-zinc-900 dark:text-zinc-100" : ""}`} aria-current={active ? "page" : undefined}>
      {label}
    </a>
  );
  return (
    <>
      <header className="sticky top-[env(safe-area-inset-top,0px)] z-40 border-b border-zinc-200 bg-white/90 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/90">
        <div className="gutter mx-auto flex h-14 max-w-6xl items-center gap-2">
          <a href="#home" className="mr-1 flex items-center gap-2 font-semibold tracking-tight">
            <span aria-hidden className="grid size-7 place-items-center rounded-lg bg-brand-600 font-mono text-sm text-white">
              S
            </span>
            <span className="hidden min-[440px]:inline">SciOlyGuide</span>
            <span className="chip hidden bg-brand-100 text-brand-800 md:inline-flex dark:bg-brand-900/60 dark:text-brand-200">Div C · 2027</span>
          </a>
          <nav className="flex min-w-0 items-center gap-0.5 overflow-x-auto text-sm" aria-label="Main">
            {navItem("home", "Home", !view || view === "home")}
            {navItem("events", "Events", view === "events" || view.startsWith("event-") || view.startsWith("anatomy-label-"))}
            {navItem("practice", "Practice", view === "practice" || view === "review" || view === "bookmarks")}
            {navItem("official", "Tests", view === "official" || view.startsWith("official-"))}
            {navEvents.includes("codebusters") &&
              navItem("codebusters", "Codebusters", ["codebusters", "timed", "tests"].includes(view) || /^(practice|learn|test)-/.test(view))}
            {navEvents.includes("rocks-and-minerals") &&
              navItem("rocks", "Rocks", view === "rocks" || view.startsWith("rocks-"))}
          </nav>
          <div className="ml-auto flex items-center gap-2 text-sm">
            <span className="chip hidden bg-amber-100 text-amber-900 sm:inline-flex dark:bg-amber-900/40 dark:text-amber-200">Demo student</span>
            <ConfirmButton
              className="btn btn-secondary whitespace-nowrap px-3 py-1.5"
              confirmLabel="Click to erase"
              onConfirm={() => {
                store.reset();
                navigate("home");
              }}
            >
              Reset
            </ConfirmButton>
          </div>
        </div>
      </header>
      <div className="border-b border-amber-200 bg-amber-50 text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-100">
        <p className="gutter mx-auto max-w-6xl py-2 text-xs sm:text-sm">
          <b>Demo.</b> This runs entirely in your browser, and progress saves on this device. The real app saves it to each student&apos;s account.
        </p>
      </div>
      <main id="main" className="gutter mx-auto max-w-6xl py-8">
        {route(raw)}
      </main>
      <footer className="gutter mx-auto max-w-6xl pb-10 text-xs text-zinc-500">
        SciOlyGuide is a free, student-made study tool. Not affiliated with or endorsed by Science Olympiad, Inc. Official rules are at{" "}
        <a className="underline" href="https://www.soinc.org" target="_blank" rel="noreferrer">
          soinc.org
        </a>
        .
      </footer>
    </>
  );
}
