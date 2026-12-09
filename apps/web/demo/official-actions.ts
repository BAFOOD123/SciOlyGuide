/** Demo stand-in for src/app/tests/actions.ts: sittings save to this browser. */
import { gradeSheet } from "@sciolyguide/qbank";
import { officialTest, type SaveAttemptInput } from "@/lib/official-tests";
import { answerKeyFor } from "@/lib/official-keys";
import { store } from "./store";

export async function saveOfficialAttempt(a: SaveAttemptInput): Promise<{ id: string; score: number; maxScore: number }> {
  const test = officialTest(a.testId);
  if (!test) throw new Error("Unknown test");
  const key = answerKeyFor(a.testId);
  let score: number, maxScore: number, kind: "graded" | "self";
  if (a.responses && key) {
    const r = gradeSheet(key, a.responses, a.selfMarks);
    (score = r.earned), (maxScore = r.max), (kind = "graded");
  } else {
    if (a.score === undefined || a.maxScore === undefined || a.score > a.maxScore) throw new Error("Enter a score out of the test's total");
    (score = a.score), (maxScore = a.maxScore), (kind = "self");
  }
  const id = crypto.randomUUID();
  store.addOfficial({ id, testId: test.id, event: test.event, score, maxScore, durationMs: a.durationMs, kind, finishedAt: Date.now() });
  return { id, score, maxScore };
}

export async function deleteOfficialAttempt(id: string): Promise<void> {
  store.removeOfficial(id);
}
