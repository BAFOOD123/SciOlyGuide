/** Progress statistics from saved answers and runs (shared by app and demo). */
import type { Bank } from "./types.ts";

export type RunMode = "practice" | "test" | "unlimited" | "review";

export interface AnswerRow {
  event: string;
  topic: string;
  qid: string;
  correct: boolean;
  at: number;
}

export interface RunRow {
  id: string;
  events: string[];
  mode: RunMode;
  total: number;
  score: number;
  finishedAt: number;
  durationMs?: number | null;
  title?: string | null;
  assignmentId?: string | null;
}

export interface TopicStat {
  topic: string;
  label: string;
  group?: string;
  answered: number;
  correct: number;
}

export interface GroupStat {
  group: string;
  answered: number;
  correct: number;
}

export interface EventStats {
  event: string;
  answered: number;
  correct: number;
  accuracy: number;
  runs: number;
  testsTaken: number;
  bestTestPct: number | null;
  streakDays: number;
  byTopic: TopicStat[];
  byGroup: GroupStat[];
  /** ≥3 answers and under 80%, weakest first. */
  weakest: TopicStat[];
  /** Topics never practiced. */
  untouched: TopicStat[];
  recent: RunRow[];
  /** Questions whose latest answer was wrong. */
  mistakes: number;
  lastAt: number | null;
}

export function dayNumber(ms: number): number {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return Math.round(d.getTime() / 86_400_000);
}

/** Consecutive active days ending today or yesterday. */
export function streakFrom(timestamps: Iterable<number>, now = Date.now()): number {
  const days = new Set<number>();
  for (const t of timestamps) days.add(dayNumber(t));
  const today = dayNumber(now);
  let d = days.has(today) ? today : days.has(today - 1) ? today - 1 : null;
  if (d === null) return 0;
  let n = 0;
  while (days.has(d)) {
    n++;
    d--;
  }
  return n;
}

export function bestStreak(timestamps: Iterable<number>): number {
  const days = [...new Set([...timestamps].map(dayNumber))].sort((a, b) => a - b);
  let best = 0;
  let run = 0;
  for (let i = 0; i < days.length; i++) {
    run = i > 0 && days[i] === days[i - 1]! + 1 ? run + 1 : 1;
    best = Math.max(best, run);
  }
  return best;
}

/** qids whose most recent answer was wrong (newest mistakes first). */
export function mistakeIds(answers: readonly AnswerRow[]): string[] {
  const latest = new Map<string, AnswerRow>();
  for (const a of answers) {
    const cur = latest.get(a.qid);
    if (!cur || a.at >= cur.at) latest.set(a.qid, a);
  }
  return [...latest.values()]
    .filter((a) => !a.correct)
    .sort((a, b) => b.at - a.at)
    .map((a) => a.qid);
}

/**
 * Spaced review (a Leitner system). Each question sits in a box; a correct
 * answer given once it is due moves it up a box, a wrong answer sends it back
 * to box 0. Box n waits REVIEW_DAYS[n] days before it comes due again, so
 * missed questions return at once and well-known ones only every few weeks.
 * Answering again before the question is due doesn't promote it: cramming the
 * same question twice in one sitting isn't evidence it has stuck.
 */
export const REVIEW_DAYS = [0, 1, 3, 7, 16, 35] as const;

export interface ReviewState {
  qid: string;
  event: string;
  box: number;
  lastAt: number;
  dueAt: number;
}

const DAY_MS = 86_400_000;

export function reviewStates(answers: readonly AnswerRow[]): ReviewState[] {
  const byQid = new Map<string, AnswerRow[]>();
  for (const a of answers) (byQid.get(a.qid) ?? byQid.set(a.qid, []).get(a.qid)!).push(a);
  const out: ReviewState[] = [];
  for (const [qid, rows] of byQid) {
    rows.sort((a, b) => a.at - b.at);
    let box = 0;
    let dueAt = -Infinity;
    for (const r of rows) {
      if (!r.correct) box = 0;
      else if (r.at >= dueAt) box = Math.min(box + 1, REVIEW_DAYS.length - 1);
      dueAt = r.at + REVIEW_DAYS[box]! * DAY_MS;
    }
    const last = rows[rows.length - 1]!;
    out.push({ qid, event: last.event, box, lastAt: last.at, dueAt });
  }
  return out;
}

/** qids due for review now: missed ones first, then the most overdue. */
export function dueForReview(answers: readonly AnswerRow[], now = Date.now()): string[] {
  return reviewStates(answers)
    .filter((s) => s.dueAt <= now)
    .sort((a, b) => a.box - b.box || a.dueAt - b.dueAt)
    .map((s) => s.qid);
}

export function computeEventStats(bank: Bank, runs: readonly RunRow[], answers: readonly AnswerRow[], now = Date.now()): EventStats {
  const mine = answers.filter((a) => a.event === bank.event);
  const myRuns = runs.filter((r) => r.events.includes(bank.event));
  const topicInfo = new Map(bank.topics.map((t) => [t.slug, t]));
  const byTopic = new Map<string, TopicStat>(
    bank.topics.map((t) => [t.slug, { topic: t.slug, label: t.label, group: t.group, answered: 0, correct: 0 }]),
  );
  for (const a of mine) {
    const ts = byTopic.get(a.topic);
    if (!ts) continue;
    ts.answered++;
    if (a.correct) ts.correct++;
  }
  const groups = new Map<string, GroupStat>();
  for (const t of bank.topics) if (t.group && !groups.has(t.group)) groups.set(t.group, { group: t.group, answered: 0, correct: 0 });
  for (const ts of byTopic.values()) {
    const g = topicInfo.get(ts.topic)?.group;
    if (!g) continue;
    const gs = groups.get(g)!;
    gs.answered += ts.answered;
    gs.correct += ts.correct;
  }
  const correct = mine.filter((a) => a.correct).length;
  const tests = myRuns.filter((r) => r.mode === "test" && r.total > 0 && r.events.length === 1);
  const all = [...byTopic.values()];
  return {
    event: bank.event,
    answered: mine.length,
    correct,
    accuracy: mine.length ? correct / mine.length : 0,
    runs: myRuns.length,
    testsTaken: tests.length,
    bestTestPct: tests.length ? Math.max(...tests.map((r) => Math.round((r.score / r.total) * 100))) : null,
    streakDays: streakFrom(mine.map((a) => a.at), now),
    byTopic: all,
    byGroup: [...groups.values()],
    weakest: all
      .filter((t) => t.answered >= 3 && t.correct / t.answered < 0.8)
      .sort((a, b) => a.correct / a.answered - b.correct / b.answered)
      .slice(0, 5),
    untouched: all.filter((t) => t.answered === 0),
    recent: myRuns.slice().sort((a, b) => b.finishedAt - a.finishedAt).slice(0, 8),
    mistakes: mistakeIds(mine).length,
    lastAt: mine.length ? Math.max(...mine.map((a) => a.at)) : null,
  };
}

/** One line for the home dashboard ("" when nothing yet). */
export function progressLine(s: EventStats): string {
  if (!s.answered) return "";
  const parts = [`${s.answered} answered · ${Math.round(s.accuracy * 100)}% correct`];
  if (s.bestTestPct != null) parts.push(`best test ${s.bestTestPct}%`);
  if (s.streakDays > 1) parts.push(`${s.streakDays}-day streak`);
  return parts.join(" · ");
}

export interface Overview {
  answered: number;
  correct: number;
  accuracy: number;
  streakDays: number;
  bestStreak: number;
  today: number;
  week: number;
  /** Day number → activity count, for the heatmap. */
  days: Record<number, number>;
  byEvent: { event: string; answered: number; correct: number; lastAt: number }[];
}

/**
 * Site-wide overview. `answers` are question-bank answers; `extra` are other
 * activity timestamps (Codebusters solves, Rocks and Minerals answers) so the
 * streak and heatmap count every event.
 */
export function computeOverview(
  answers: readonly AnswerRow[],
  extra: readonly { event: string; correct: boolean; at: number }[] = [],
  now = Date.now(),
): Overview {
  const all = [...answers.map((a) => ({ event: a.event, correct: a.correct, at: a.at })), ...extra];
  const today = dayNumber(now);
  const days: Record<number, number> = {};
  const byEvent = new Map<string, { event: string; answered: number; correct: number; lastAt: number }>();
  let correct = 0;
  let todayN = 0;
  let week = 0;
  for (const a of all) {
    const d = dayNumber(a.at);
    days[d] = (days[d] ?? 0) + 1;
    if (d === today) todayN++;
    if (d > today - 7) week++;
    if (a.correct) correct++;
    const e = byEvent.get(a.event) ?? byEvent.set(a.event, { event: a.event, answered: 0, correct: 0, lastAt: 0 }).get(a.event)!;
    e.answered++;
    if (a.correct) e.correct++;
    e.lastAt = Math.max(e.lastAt, a.at);
  }
  const ts = all.map((a) => a.at);
  return {
    answered: all.length,
    correct,
    accuracy: all.length ? correct / all.length : 0,
    streakDays: streakFrom(ts, now),
    bestStreak: bestStreak(ts),
    today: todayN,
    week,
    days,
    byEvent: [...byEvent.values()].sort((a, b) => b.lastAt - a.lastAt),
  };
}
