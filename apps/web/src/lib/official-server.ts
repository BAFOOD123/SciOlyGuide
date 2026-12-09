import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { db, schema } from "./db";
import type { OfficialAttempt } from "./official-tests";

export type { OfficialAttempt };

/** A student's sittings of official tests, newest first. */
export async function loadOfficialAttempts(userId: string, filter: { event?: string; testId?: string } = {}): Promise<OfficialAttempt[]> {
  const conds = [eq(schema.officialAttempts.userId, userId)];
  if (filter.event) conds.push(eq(schema.officialAttempts.event, filter.event));
  if (filter.testId) conds.push(eq(schema.officialAttempts.testId, filter.testId));
  const rows = await db
    .select()
    .from(schema.officialAttempts)
    .where(and(...conds))
    .orderBy(desc(schema.officialAttempts.finishedAt))
    .limit(200);
  return rows.map((r) => ({
    id: r.id,
    testId: r.testId,
    event: r.event,
    score: r.score,
    maxScore: r.maxScore,
    durationMs: r.durationMs,
    kind: r.kind,
    finishedAt: r.finishedAt.getTime(),
  }));
}

/** Best sitting per test, as { score, max } (for list badges). */
export function bestByTest(attempts: OfficialAttempt[]): Record<string, { score: number; max: number }> {
  const out: Record<string, { score: number; max: number }> = {};
  for (const a of attempts) {
    const b = out[a.testId];
    if (!b || a.score / a.maxScore > b.score / b.max) out[a.testId] = { score: a.score, max: a.maxScore };
  }
  return out;
}
