import "server-only";
import { and, inArray, isNotNull, ne, sql } from "drizzle-orm";
import { allCatalogs } from "@sciolyguide/qbank/banks";
import { db, schema } from "./db";
import { officialTest } from "./official-tests";
import { seasonLabel } from "./official-tests-shared";
import type { MemberStats } from "./teams-types";
import { streaks } from "./streaks";

export type { MemberStats };

const DAY_MS = 86_400_000;
const dayOf = (ms: number) => Math.floor(ms / DAY_MS);

let topicLabels: Map<string, string> | null = null;
function topicLabel(event: string, topic: string): string {
  if (!topicLabels) {
    topicLabels = new Map();
    for (const c of allCatalogs()) for (const t of c.topics) topicLabels.set(`${c.event}/${t.slug}`, t.label);
  }
  return topicLabels.get(`${event}/${topic}`) ?? topic;
}

function emptyStats(): MemberStats {
  return {
    answered: 0,
    correct: 0,
    week: 0,
    weekCorrect: 0,
    streak: 0,
    bestStreak: 0,
    activeDays: 0,
    lastAt: null,
    days14: Array.from({ length: 14 }, () => 0),
    byEvent: [],
    weak: [],
    official: { count: 0, recent: [], best: {} },
  };
}

/**
 * Practice statistics for a set of users, computed with grouped queries so a
 * whole team (or the admin's user list) costs a handful of round trips.
 * Counts question-bank answers, Codebusters puzzles and Rocks and Minerals answers.
 */
export async function getMemberStats(userIds: string[], now = Date.now()): Promise<Map<string, MemberStats>> {
  const out = new Map<string, MemberStats>(userIds.map((id) => [id, emptyStats()]));
  if (!userIds.length) return out;

  const qa = schema.qbAnswers;
  const rm = schema.rmAnswers;
  const cb = schema.attempts;
  const correctSum = (col: typeof qa.correct | typeof rm.correct) => sql<number>`sum(case when ${col} then 1 else 0 end)`;
  const qDay = sql<number>`cast(${qa.answeredAt} / ${DAY_MS} as integer)`;
  const rDay = sql<number>`cast(${rm.answeredAt} / ${DAY_MS} as integer)`;
  const cDay = sql<number>`cast(${cb.finishedAt} / ${DAY_MS} as integer)`;

  const [byEvent, byTopic, qbDays, rmDays, cbDays, official] = await Promise.all([
    db
      .select({ userId: qa.userId, event: qa.event, n: sql<number>`count(*)`, c: correctSum(qa.correct), last: sql<number>`max(${qa.answeredAt})` })
      .from(qa)
      .where(inArray(qa.userId, userIds))
      .groupBy(qa.userId, qa.event),
    db
      .select({ userId: qa.userId, event: qa.event, topic: qa.topic, n: sql<number>`count(*)`, c: correctSum(qa.correct) })
      .from(qa)
      .where(inArray(qa.userId, userIds))
      .groupBy(qa.userId, qa.event, qa.topic),
    db
      .select({ userId: qa.userId, day: qDay, n: sql<number>`count(*)`, c: correctSum(qa.correct) })
      .from(qa)
      .where(inArray(qa.userId, userIds))
      .groupBy(qa.userId, qDay),
    db
      .select({ userId: rm.userId, day: rDay, n: sql<number>`count(*)`, c: correctSum(rm.correct), last: sql<number>`max(${rm.answeredAt})` })
      .from(rm)
      .where(inArray(rm.userId, userIds))
      .groupBy(rm.userId, rDay),
    db
      .select({
        userId: cb.userId,
        day: cDay,
        n: sql<number>`count(*)`,
        c: sql<number>`sum(case when ${cb.status} = 'solved' then 1 else 0 end)`,
        last: sql<number>`max(${cb.finishedAt})`,
      })
      .from(cb)
      .where(and(inArray(cb.userId, userIds), isNotNull(cb.finishedAt), ne(cb.status, "skipped")))
      .groupBy(cb.userId, cDay),
    db
      .select({
        userId: schema.officialAttempts.userId,
        testId: schema.officialAttempts.testId,
        event: schema.officialAttempts.event,
        score: schema.officialAttempts.score,
        max: schema.officialAttempts.maxScore,
        at: schema.officialAttempts.finishedAt,
      })
      .from(schema.officialAttempts)
      .where(inArray(schema.officialAttempts.userId, userIds)),
  ]);

  const today = dayOf(now);
  const dayMaps = new Map<string, Map<number, { n: number; c: number }>>();
  const addDay = (userId: string, day: number, n: number, c: number) => {
    const m = dayMaps.get(userId) ?? dayMaps.set(userId, new Map()).get(userId)!;
    const cur = m.get(day) ?? { n: 0, c: 0 };
    m.set(day, { n: cur.n + Number(n), c: cur.c + Number(c) });
  };
  const bump = (userId: string, event: string, n: number, c: number, last: number | null) => {
    const s = out.get(userId);
    if (!s) return;
    const e = s.byEvent.find((x) => x.event === event);
    if (e) {
      e.answered += Number(n);
      e.correct += Number(c);
      e.lastAt = Math.max(e.lastAt ?? 0, Number(last ?? 0)) || null;
    } else s.byEvent.push({ event, answered: Number(n), correct: Number(c), lastAt: last ? Number(last) : null });
    if (last) s.lastAt = Math.max(s.lastAt ?? 0, Number(last));
  };

  for (const r of byEvent) bump(r.userId, r.event, r.n, r.c, r.last);
  for (const r of qbDays) addDay(r.userId, Number(r.day), r.n, r.c);
  for (const r of rmDays) {
    addDay(r.userId, Number(r.day), r.n, r.c);
    bump(r.userId, "rocks-and-minerals", r.n, r.c, r.last);
  }
  for (const r of cbDays) {
    addDay(r.userId, Number(r.day), r.n, r.c);
    bump(r.userId, "codebusters", r.n, r.c, r.last);
  }

  for (const [userId, s] of out) {
    const days = dayMaps.get(userId) ?? new Map();
    for (const [day, v] of days) {
      s.answered += v.n;
      s.correct += v.c;
      if (day > today - 7) {
        s.week += v.n;
        s.weekCorrect += v.c;
      }
      const idx = 13 - (today - day);
      if (idx >= 0 && idx < 14) s.days14[idx]! += v.n;
    }
    const st = streaks(new Set(days.keys()), today);
    s.streak = st.streak;
    s.bestStreak = st.best;
    s.activeDays = days.size;
    s.byEvent.sort((a, b) => b.answered - a.answered);
  }

  for (const r of byTopic) {
    const s = out.get(r.userId);
    const n = Number(r.n);
    const c = Number(r.c);
    if (!s || n < 3 || c / n >= 0.8) continue;
    s.weak.push({ event: r.event, topic: r.topic, label: topicLabel(r.event, r.topic), answered: n, correct: c });
  }
  for (const s of out.values()) s.weak = s.weak.sort((a, b) => a.correct / a.answered - b.correct / b.answered).slice(0, 5);

  for (const r of official.sort((a, b) => b.at.getTime() - a.at.getTime())) {
    const s = out.get(r.userId);
    if (!s || !r.max) continue;
    const pct = Math.round((r.score / r.max) * 100);
    const at = r.at.getTime();
    s.official.count++;
    if (s.official.recent.length < 5) {
      const t = officialTest(r.testId);
      s.official.recent.push({ testId: r.testId, title: t ? `${t.tournament} ${seasonLabel(t.season)}` : r.testId, event: r.event, pct, at });
    }
    s.official.best[r.event] = Math.max(s.official.best[r.event] ?? 0, pct);
    s.lastAt = Math.max(s.lastAt ?? 0, at);
  }
  return out;
}

/** Same stats, ready to send to the browser (plain object keyed by user id). */
export async function memberStatsRecord(userIds: string[]): Promise<Record<string, MemberStats>> {
  return Object.fromEntries(await getMemberStats(userIds));
}
