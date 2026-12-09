/** Demo stand-ins for src/lib/qbank-server.ts + src/lib/dashboard.ts (pure, store-backed). */
import { computeEventStats, computeOverview, mistakeIds, progressLine, type EventStats, type Overview } from "@sciolyguide/qbank";
import { bankFor, questionById } from "@sciolyguide/qbank/banks";
import { SPECIMENS } from "@sciolyguide/rocks-minerals";
import type { EventProgressLine, HomeViewProps } from "@/components/home/HomeView";
import { eventBySlug } from "@/lib/events";
import { computeStats } from "./helpers";
import { demoRmStats } from "./rocks-actions";
import { store } from "./store";

const MODE: Record<string, string> = { practice: "Practice", test: "Timed test", unlimited: "Unlimited", review: "Review" };

export function demoEventStats(slug: string): EventStats | null {
  const bank = bankFor(slug);
  if (!bank) return null;
  const s = store.get();
  return computeEventStats(bank, s.qbRuns, s.qbAnswers);
}

export function demoMistakeIds(event?: string): string[] {
  const s = store.get();
  const answers = event ? s.qbAnswers.filter((a) => a.event === event) : s.qbAnswers;
  return mistakeIds(answers).filter((id) => !id.endsWith(":legacy"));
}

export function demoBookmarkIds(event?: string): string[] {
  const ids = store.get().bookmarks;
  if (!event) return ids;
  return ids.filter((id) => questionById(id)?.event === event);
}

function demoOverview(): Overview {
  const s = store.get();
  const extra = [
    ...Object.values(s.attempts)
      .filter((a) => a.finishedAt && a.status !== "skipped")
      .map((a) => ({ event: "codebusters", correct: a.status === "solved", at: a.finishedAt! })),
    ...s.rmAnswers.map((a) => ({ event: "rocks-and-minerals", correct: a.correct, at: a.at })),
  ];
  return computeOverview(s.qbAnswers, extra);
}

export function demoDashboard(displayName: string, chosen: string[]): HomeViewProps {
  const s = store.get();
  const events = new Set(s.qbAnswers.map((a) => a.event));
  const stats = new Map<string, EventStats>();
  for (const event of events) {
    const bank = bankFor(event);
    if (bank) stats.set(event, computeEventStats(bank, s.qbRuns, s.qbAnswers));
  }

  const cb = computeStats(store.attempts());
  const rm = demoRmStats();

  const progress: Record<string, EventProgressLine> = {};
  for (const [event, st] of stats) progress[event] = { line: progressLine(st), accuracy: st.answered ? st.accuracy : null, answered: st.answered };
  progress.codebusters = cb.totalAttempts
    ? { line: `${cb.totalSolved} puzzles solved · ${cb.streakDays}-day streak`, accuracy: cb.totalAttempts ? cb.totalSolved / cb.totalAttempts : null, answered: cb.totalAttempts }
    : { line: "11 cipher types, timed questions and mock tests.", accuracy: null, answered: 0 };
  progress["rocks-and-minerals"] = rm.answered
    ? {
        line: `${rm.mastered}/${SPECIMENS.length} specimens mastered · ${Math.round((rm.accuracy ?? 0) * 100)}% correct${rm.dueCards ? ` · ${rm.dueCards} cards due` : ""}`,
        accuracy: rm.accuracy ?? null,
        answered: rm.answered,
      }
    : { line: `${SPECIMENS.length} specimens: photo ID, station tests and flashcards.`, accuracy: null, answered: 0 };

  const focus = [...stats.values()]
    .flatMap((st) =>
      st.weakest.map((t) => ({
        event: st.event,
        eventName: eventBySlug(st.event)?.name ?? st.event,
        topic: t.topic,
        label: t.label,
        pct: Math.round((t.correct / t.answered) * 100),
        href: `/events/${st.event}/practice?topics=${encodeURIComponent(t.topic)}`,
      })),
    )
    .sort((a, b) => a.pct - b.pct)
    .slice(0, 5);

  const recent = s.qbRuns.slice(0, 8).map((r) => ({
    id: r.id,
    title: r.title ?? `${r.events.length === 1 ? (eventBySlug(r.events[0]!)?.name ?? r.events[0]) : `${r.events.length} events`} · ${MODE[r.mode]}`,
    score: r.score,
    total: r.total,
    finishedAt: r.finishedAt,
  }));

  return {
    displayName,
    chosen,
    progress,
    overview: demoOverview(),
    goal: s.dailyGoal,
    mistakes: demoMistakeIds().length,
    bookmarks: s.bookmarks.length,
    focus,
    recent,
    team: null,
  };
}
