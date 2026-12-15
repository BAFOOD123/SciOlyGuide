import "server-only";
import { progressLine, reviewStates } from "@sciolyguide/qbank";
import { SPECIMENS } from "@sciolyguide/rocks-minerals";
import { getUserStats } from "./codebusters";
import { getRmStats } from "./rocks";
import { eventBySlug } from "./events";
import { getAllEventStats, getBookmarkIds, getOverview, getSettings } from "./qbank-server";
import { getTeamSnippet } from "./teams";
import { getMistakeIds } from "./qbank-server";
import type { HomeViewProps } from "@/components/home/HomeView";

const MODE: Record<string, string> = { practice: "Practice", test: "Timed test", unlimited: "Unlimited", review: "Review" };

export async function getDashboard(userId: string, displayName: string, chosen: string[]): Promise<HomeViewProps> {
  const [{ stats, runs, answers }, cb, rm, settings, marks, team] = await Promise.all([
    getAllEventStats(userId),
    getUserStats(userId),
    getRmStats(userId),
    getSettings(userId),
    getBookmarkIds(userId),
    getTeamSnippet(userId),
  ]);
  const [overview, mistakes] = await Promise.all([getOverview(userId, answers), getMistakeIds(userId)]);

  const progress: HomeViewProps["progress"] = {};
  const due = new Map<string, number>();
  const now = Date.now();
  for (const r of reviewStates(answers)) if (r.dueAt <= now && !r.qid.endsWith(":legacy")) due.set(r.event, (due.get(r.event) ?? 0) + 1);
  for (const [event, s] of stats) progress[event] = { line: progressLine(s), accuracy: s.answered ? s.accuracy : null, answered: s.answered, due: due.get(event) };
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
    .flatMap((s) =>
      s.weakest.map((t) => ({
        event: s.event,
        eventName: eventBySlug(s.event)?.name ?? s.event,
        topic: t.topic,
        label: t.label,
        pct: Math.round((t.correct / t.answered) * 100),
        href: `/events/${s.event}/practice?topics=${encodeURIComponent(t.topic)}`,
      })),
    )
    .sort((a, b) => a.pct - b.pct)
    .slice(0, 5);

  const recent = runs.slice(0, 8).map((r) => ({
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
    overview,
    goal: settings.dailyGoal,
    mistakes: mistakes.length,
    bookmarks: marks.length,
    focus,
    recent,
    team,
  };
}
