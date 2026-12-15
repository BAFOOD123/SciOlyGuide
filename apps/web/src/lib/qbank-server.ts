import "server-only";
import { and, desc, eq, inArray, isNotNull } from "drizzle-orm";
import {
  computeEventStats,
  computeOverview,
  dueForReview,
  mistakeIds,
  type AnswerRow,
  type EventStats,
  type Overview,
  type RunMode,
  type RunRow,
} from "@sciolyguide/qbank";
import { bankFor } from "@sciolyguide/qbank/banks";
import { db, schema } from "./db";

const toRun = (r: typeof schema.qbRuns.$inferSelect): RunRow => ({
  id: r.id,
  events: JSON.parse(r.events) as string[],
  mode: r.mode as RunMode,
  total: r.total,
  score: r.score,
  finishedAt: r.finishedAt.getTime(),
  durationMs: r.durationMs,
  title: r.title,
  assignmentId: r.assignmentId,
});

export async function loadAnswers(userId: string, event?: string): Promise<AnswerRow[]> {
  const where = event ? and(eq(schema.qbAnswers.userId, userId), eq(schema.qbAnswers.event, event)) : eq(schema.qbAnswers.userId, userId);
  const rows = await db
    .select({ event: schema.qbAnswers.event, topic: schema.qbAnswers.topic, qid: schema.qbAnswers.qid, correct: schema.qbAnswers.correct, at: schema.qbAnswers.answeredAt })
    .from(schema.qbAnswers)
    .where(where)
    .orderBy(desc(schema.qbAnswers.answeredAt))
    .limit(20000);
  return rows.map((r) => ({ ...r, at: r.at.getTime() }));
}

export async function loadRuns(userId: string, limit = 400): Promise<RunRow[]> {
  const rows = await db.select().from(schema.qbRuns).where(eq(schema.qbRuns.userId, userId)).orderBy(desc(schema.qbRuns.finishedAt)).limit(limit);
  return rows.map(toRun);
}

export async function getEventStats(userId: string, event: string): Promise<EventStats | null> {
  const bank = bankFor(event);
  if (!bank) return null;
  const [runs, answers] = await Promise.all([loadRuns(userId), loadAnswers(userId, event)]);
  return computeEventStats(bank, runs, answers);
}

/** Every event's stats at once (dashboard). */
export async function getAllEventStats(userId: string): Promise<{ stats: Map<string, EventStats>; runs: RunRow[]; answers: AnswerRow[] }> {
  const [runs, answers] = await Promise.all([loadRuns(userId), loadAnswers(userId)]);
  const stats = new Map<string, EventStats>();
  for (const event of new Set(answers.map((a) => a.event))) {
    const bank = bankFor(event);
    if (bank) stats.set(event, computeEventStats(bank, runs, answers));
  }
  return { stats, runs, answers };
}

/** Site-wide overview, counting Codebusters solves and Rocks and Minerals answers too. */
export async function getOverview(userId: string, answers?: AnswerRow[]): Promise<Overview> {
  const [qb, cb, rm] = await Promise.all([
    answers ?? loadAnswers(userId),
    db
      .select({ status: schema.attempts.status, at: schema.attempts.finishedAt })
      .from(schema.attempts)
      .where(and(eq(schema.attempts.userId, userId), isNotNull(schema.attempts.finishedAt)))
      .limit(5000),
    db
      .select({ correct: schema.rmAnswers.correct, at: schema.rmAnswers.answeredAt })
      .from(schema.rmAnswers)
      .where(eq(schema.rmAnswers.userId, userId))
      .limit(20000),
  ]);
  const extra = [
    ...cb.filter((a) => a.at && a.status !== "skipped").map((a) => ({ event: "codebusters", correct: a.status === "solved", at: a.at!.getTime() })),
    ...rm.map((a) => ({ event: "rocks-and-minerals", correct: a.correct, at: a.at.getTime() })),
  ];
  return computeOverview(qb, extra);
}

export async function getBookmarkIds(userId: string, event?: string): Promise<string[]> {
  const where = event ? and(eq(schema.bookmarks.userId, userId), eq(schema.bookmarks.event, event)) : eq(schema.bookmarks.userId, userId);
  const rows = await db.select({ qid: schema.bookmarks.qid }).from(schema.bookmarks).where(where).orderBy(desc(schema.bookmarks.createdAt));
  return rows.map((r) => r.qid);
}

export async function getMistakeIds(userId: string, event?: string): Promise<string[]> {
  return mistakeIds(await loadAnswers(userId, event)).filter((id) => !id.endsWith(":legacy"));
}

/** qids due for spaced review (missed first, then most overdue). */
export async function getReviewIds(userId: string, event?: string): Promise<string[]> {
  return dueForReview(await loadAnswers(userId, event)).filter((id) => !id.endsWith(":legacy"));
}

export async function getSettings(userId: string): Promise<{ dailyGoal: number; level: 1 | 2 | 3 }> {
  const [row] = await db.select().from(schema.userSettings).where(eq(schema.userSettings.userId, userId)).limit(1);
  const level = row?.level === 1 || row?.level === 2 ? row.level : 3;
  return { dailyGoal: row?.dailyGoal ?? 20, level };
}

export async function runsForAssignments(ids: string[]): Promise<(typeof schema.qbRuns.$inferSelect)[]> {
  if (!ids.length) return [];
  return db.select().from(schema.qbRuns).where(inArray(schema.qbRuns.assignmentId, ids));
}
