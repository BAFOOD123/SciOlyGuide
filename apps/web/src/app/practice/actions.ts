"use server";

import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { buildQuiz, quizFromQuestions, type Format, type QuizConfig, type QuizItem } from "@sciolyguide/qbank";
import { BANKS, questionById } from "@sciolyguide/qbank/banks";
import { newId, requireUser } from "@/lib/auth";
import { db, schema } from "@/lib/db";

const configSchema = z.object({
  events: z.array(z.string().max(40)).min(1).max(24),
  topics: z.array(z.string().max(80)).max(400),
  count: z.number().int().min(1).max(200),
  level: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  format: z.enum(["mc", "fr", "mixed"]),
  seed: z.number().int().nonnegative(),
  generated: z.boolean().optional(),
});

/** Build a quiz on the server so the browser only receives the questions it will show. */
export async function buildQuizAction(config: QuizConfig, exclude: string[] = []): Promise<QuizItem[]> {
  await requireUser();
  const c = configSchema.parse(config);
  return buildQuiz(BANKS, c, new Set(exclude.slice(0, 5000)));
}

/** Specific questions (bookmarks, mistakes) as a quiz. */
export async function itemsForIds(ids: string[], format: Format, seed: number): Promise<QuizItem[]> {
  await requireUser();
  const qs = ids
    .slice(0, 200)
    .map((id) => questionById(String(id)))
    .filter((q) => !!q);
  return quizFromQuestions(qs, format, seed >>> 0 || 1);
}

const saveSchema = z.object({
  runId: z.string().uuid(),
  events: z.array(z.string().max(40)).min(1).max(24),
  mode: z.enum(["practice", "test", "unlimited", "review"]),
  config: z.string().max(4000),
  title: z.string().max(120).nullish(),
  assignmentId: z.string().max(60).nullish(),
  startedAt: z.number(),
  durationMs: z.number().int().nonnegative().max(1e9),
  total: z.number().int().min(0).max(5000),
  score: z.number().int().min(0).max(5000),
  answers: z
    .array(z.object({ key: z.string().max(80), qid: z.string().max(120), correct: z.boolean() }))
    .max(500),
});

export type SaveProgressInput = z.infer<typeof saveSchema>;

/**
 * Save a run as it goes (idempotent): the run row is upserted with the running
 * totals, and each newly answered question is inserted once (keyed by run + index).
 */
export async function saveProgress(input: SaveProgressInput): Promise<void> {
  const user = await requireUser();
  const s = saveSchema.parse(input);
  if (s.score > s.total) s.score = s.total;
  let assignmentId: string | null = null;
  if (s.assignmentId) {
    // Only link to an assignment from a team the student belongs to.
    const [ok] = await db
      .select({ id: schema.teamAssignments.id })
      .from(schema.teamAssignments)
      .innerJoin(schema.teamMembers, eq(schema.teamMembers.teamId, schema.teamAssignments.teamId))
      .where(and(eq(schema.teamAssignments.id, s.assignmentId), eq(schema.teamMembers.userId, user.id)))
      .limit(1);
    assignmentId = ok?.id ?? null;
  }
  const now = new Date();
  const run = {
    events: JSON.stringify(s.events),
    mode: s.mode,
    config: s.config,
    title: s.title ?? null,
    assignmentId,
    total: s.total,
    score: s.score,
    durationMs: s.durationMs,
    finishedAt: now,
  };
  const [existing] = await db.select({ userId: schema.qbRuns.userId }).from(schema.qbRuns).where(eq(schema.qbRuns.id, s.runId)).limit(1);
  if (existing && existing.userId !== user.id) return;
  if (existing) await db.update(schema.qbRuns).set(run).where(eq(schema.qbRuns.id, s.runId));
  else await db.insert(schema.qbRuns).values({ id: s.runId, userId: user.id, startedAt: new Date(s.startedAt), ...run });

  const rows = s.answers.flatMap((a) => {
    const q = questionById(a.qid);
    if (!q) return [];
    return [{ id: `${s.runId}:${a.key}`, userId: user.id, runId: s.runId, event: q.event, topic: q.topic, qid: q.id, correct: a.correct, answeredAt: now }];
  });
  if (rows.length) await db.insert(schema.qbAnswers).values(rows).onConflictDoNothing();
}

export async function toggleBookmark(qid: string): Promise<boolean> {
  const user = await requireUser();
  const q = questionById(String(qid));
  if (!q) return false;
  const where = and(eq(schema.bookmarks.userId, user.id), eq(schema.bookmarks.qid, q.id));
  const [row] = await db.select({ qid: schema.bookmarks.qid }).from(schema.bookmarks).where(where).limit(1);
  if (row) {
    await db.delete(schema.bookmarks).where(where);
    return false;
  }
  await db.insert(schema.bookmarks).values({ userId: user.id, qid: q.id, event: q.event, createdAt: new Date() });
  return true;
}

const reportSchema = z.object({
  qid: z.string().max(120),
  reason: z.enum(["wrong-answer", "unclear", "typo", "outdated", "other"]),
  detail: z.string().max(1000).optional(),
});

export async function reportQuestion(input: z.infer<typeof reportSchema>): Promise<void> {
  const user = await requireUser();
  const r = reportSchema.parse(input);
  if (!questionById(r.qid)) return;
  await db.insert(schema.questionReports).values({
    id: newId(),
    userId: user.id,
    qid: r.qid,
    reason: r.reason,
    detail: r.detail?.trim() || null,
    createdAt: new Date(),
  });
}

export async function setDailyGoal(goal: number): Promise<void> {
  const user = await requireUser();
  const dailyGoal = Math.max(5, Math.min(200, Math.round(goal) || 20));
  await db
    .insert(schema.userSettings)
    .values({ userId: user.id, dailyGoal, updatedAt: new Date() })
    .onConflictDoUpdate({ target: schema.userSettings.userId, set: { dailyGoal, updatedAt: new Date() } });
}
