/** Demo stand-in for src/app/practice/actions.ts (same names and signatures, no server/DB). */
import { buildQuiz, quizFromQuestions, type AnswerRow, type Format, type QuizConfig, type QuizItem, type RunMode, type RunRow } from "@sciolyguide/qbank";
import { BANKS, questionById } from "@sciolyguide/qbank/banks";
import { store } from "./store";

export async function buildQuizAction(config: QuizConfig, exclude: string[] = []): Promise<QuizItem[]> {
  return buildQuiz(BANKS, config, new Set(exclude.slice(0, 5000)));
}

export async function itemsForIds(ids: string[], format: Format, seed: number): Promise<QuizItem[]> {
  const qs = ids
    .slice(0, 200)
    .map((id) => questionById(String(id)))
    .filter((q) => !!q);
  return quizFromQuestions(qs, format, seed >>> 0 || 1);
}

export interface SaveProgressInput {
  runId: string;
  events: string[];
  mode: RunMode;
  config: string;
  title?: string | null;
  assignmentId?: string | null;
  startedAt: number;
  durationMs: number;
  total: number;
  score: number;
  answers: { key: string; qid: string; correct: boolean }[];
}

/** Upsert the run and append newly answered questions (keyed by run + index), mirroring the server. */
export async function saveProgress(input: SaveProgressInput): Promise<void> {
  const score = Math.min(input.score, input.total);
  const now = Date.now();
  const run: RunRow = {
    id: input.runId,
    events: input.events,
    mode: input.mode,
    total: input.total,
    score,
    finishedAt: now,
    durationMs: input.durationMs,
    title: input.title ?? null,
    assignmentId: input.assignmentId ?? null,
  };
  store.update((s) => {
    s.qbRuns = [run, ...s.qbRuns.filter((r) => r.id !== run.id)].slice(0, 400);
    const seen = new Set(s.qbAnswers.map((a) => `${input.runId}:${a.qid}`));
    const rows: AnswerRow[] = [];
    for (const a of input.answers) {
      const q = questionById(a.qid);
      if (!q || seen.has(`${input.runId}:${a.qid}`)) continue;
      rows.push({ event: q.event, topic: q.topic, qid: q.id, correct: a.correct, at: now });
    }
    if (rows.length) s.qbAnswers = [...rows, ...s.qbAnswers].slice(0, 20000);
  });
}

export async function toggleBookmark(qid: string): Promise<boolean> {
  const q = questionById(String(qid));
  if (!q) return false;
  let on = false;
  store.update((s) => {
    if (s.bookmarks.includes(q.id)) {
      s.bookmarks = s.bookmarks.filter((b) => b !== q.id);
      on = false;
    } else {
      s.bookmarks = [q.id, ...s.bookmarks];
      on = true;
    }
  });
  return on;
}

export async function reportQuestion(): Promise<void> {
  // No-op in the demo (the real app stores a report for review).
}

export async function setDailyGoal(goal: number): Promise<void> {
  const dailyGoal = Math.max(5, Math.min(200, Math.round(goal) || 20));
  store.update((s) => {
    s.dailyGoal = dailyGoal;
  });
}
