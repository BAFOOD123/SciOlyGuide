"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { gradeSheet } from "@sciolyguide/qbank";
import { newId, requireUser } from "@/lib/auth";
import { db, schema } from "@/lib/db";
import { officialTest, type SaveAttemptInput } from "@/lib/official-tests";
import { answerKeyFor } from "@/lib/official-keys";

const attemptSchema = z.object({
  testId: z.string().min(1).max(40),
  durationMs: z.number().int().nonnegative().max(24 * 3600_000).nullable(),
  /** Answer-sheet sittings send responses and self-marks; the server grades them. */
  responses: z.record(z.string().max(12), z.string().max(400)).optional(),
  selfMarks: z.record(z.string().max(12), z.number().min(0).max(1000)).optional(),
  /** Self-scored sittings send the score read off the official key. */
  score: z.number().min(0).max(100000).optional(),
  maxScore: z.number().positive().max(100000).optional(),
});

/** Record a sitting. Graded sheets are re-graded here from the stored key. */
export async function saveOfficialAttempt(input: SaveAttemptInput): Promise<{ id: string; score: number; maxScore: number }> {
  const user = await requireUser();
  const a = attemptSchema.parse(input);
  const test = officialTest(a.testId);
  if (!test) throw new Error("Unknown test");
  const key = answerKeyFor(a.testId);
  let score: number, maxScore: number, kind: "graded" | "self", detail: string | null;
  if (a.responses && key) {
    const r = gradeSheet(key, a.responses, a.selfMarks);
    score = r.earned;
    maxScore = r.max;
    kind = "graded";
    detail = JSON.stringify({ responses: a.responses, selfMarks: a.selfMarks ?? {} });
  } else {
    if (a.score === undefined || a.maxScore === undefined || a.score > a.maxScore) throw new Error("Enter a score out of the test's total");
    score = a.score;
    maxScore = a.maxScore;
    kind = "self";
    detail = null;
  }
  const id = newId();
  await db.insert(schema.officialAttempts).values({
    id,
    userId: user.id,
    testId: test.id,
    event: test.event,
    score,
    maxScore,
    durationMs: a.durationMs,
    kind,
    detail,
    finishedAt: new Date(),
  });
  revalidatePath(`/tests/${test.id}`);
  revalidatePath(`/events/${test.event}`);
  return { id, score, maxScore };
}

export async function deleteOfficialAttempt(id: string): Promise<void> {
  const user = await requireUser();
  await db.delete(schema.officialAttempts).where(and(eq(schema.officialAttempts.id, String(id)), eq(schema.officialAttempts.userId, user.id)));
  revalidatePath("/tests");
}
