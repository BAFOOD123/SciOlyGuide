import "server-only";
import { and, asc, desc, eq, gt, inArray } from "drizzle-orm";
import { decodeShare } from "@sciolyguide/qbank";
import { db, schema } from "./db";
import type { TeamSnippet } from "@/components/home/HomeView";
import { memberStatsRecord } from "./member-stats";

import type { AssignmentRow, Role, TeamDetail, TeamSummary } from "./teams-types";
export type { AssignmentRow, Role, TeamDetail, TeamSummary };

export async function getMyTeams(userId: string): Promise<TeamSummary[]> {
  const rows = await db
    .select({ id: schema.teams.id, name: schema.teams.name, role: schema.teamMembers.role })
    .from(schema.teamMembers)
    .innerJoin(schema.teams, eq(schema.teams.id, schema.teamMembers.teamId))
    .where(eq(schema.teamMembers.userId, userId))
    .orderBy(asc(schema.teamMembers.joinedAt));
  if (!rows.length) return [];
  const counts = await db
    .select({ teamId: schema.teamMembers.teamId })
    .from(schema.teamMembers)
    .where(inArray(schema.teamMembers.teamId, rows.map((r) => r.id)));
  return rows.map((r) => ({ ...r, role: r.role as Role, members: counts.filter((c) => c.teamId === r.id).length }));
}

/**
 * The team, if the user belongs to it (or is a site admin). `withStats` adds the
 * per-member statistics: everyone's for captains, coaches and admins, otherwise only your own.
 */
export async function getTeam(
  teamId: string,
  userId: string,
  opts: { isAdmin?: boolean; withStats?: boolean } = {},
): Promise<TeamDetail | null> {
  const [me] = await db
    .select({ role: schema.teamMembers.role })
    .from(schema.teamMembers)
    .where(and(eq(schema.teamMembers.teamId, teamId), eq(schema.teamMembers.userId, userId)))
    .limit(1);
  if (!me && !opts.isAdmin) return null;
  const myRole = (me?.role as Role | undefined) ?? null;
  const canSeeAll = myRole === "owner" || myRole === "coach" || !!opts.isAdmin;
  const [team] = await db.select().from(schema.teams).where(eq(schema.teams.id, teamId)).limit(1);
  if (!team) return null;

  const members = await db
    .select({ userId: schema.teamMembers.userId, role: schema.teamMembers.role, displayName: schema.users.displayName })
    .from(schema.teamMembers)
    .innerJoin(schema.users, eq(schema.users.id, schema.teamMembers.userId))
    .where(eq(schema.teamMembers.teamId, teamId))
    .orderBy(asc(schema.teamMembers.joinedAt));
  const ids = members.map((m) => m.userId);
  const weekAgo = new Date(Date.now() - 7 * 86_400_000);
  const [events, recent, assignments] = await Promise.all([
    db.select({ userId: schema.userEvents.userId, slug: schema.userEvents.eventSlug }).from(schema.userEvents).where(inArray(schema.userEvents.userId, ids)),
    db
      .select({ userId: schema.qbAnswers.userId, correct: schema.qbAnswers.correct, at: schema.qbAnswers.answeredAt })
      .from(schema.qbAnswers)
      .where(and(inArray(schema.qbAnswers.userId, ids), gt(schema.qbAnswers.answeredAt, weekAgo))),
    db.select().from(schema.teamAssignments).where(eq(schema.teamAssignments.teamId, teamId)).orderBy(desc(schema.teamAssignments.createdAt)).limit(50),
  ]);
  const runs = assignments.length
    ? await db
        .select({ assignmentId: schema.qbRuns.assignmentId, userId: schema.qbRuns.userId, score: schema.qbRuns.score, total: schema.qbRuns.total })
        .from(schema.qbRuns)
        .where(inArray(schema.qbRuns.assignmentId, assignments.map((a) => a.id)))
    : [];

  const stats = opts.withStats ? await memberStatsRecord(canSeeAll ? ids : ids.filter((id) => id === userId)) : {};

  return {
    id: team.id,
    name: team.name,
    code: team.code,
    createdAt: team.createdAt.getTime(),
    myRole,
    canSeeAll,
    stats,
    members: members.map((m) => {
      const mine = recent.filter((r) => r.userId === m.userId);
      return {
        userId: m.userId,
        displayName: m.displayName,
        role: m.role as Role,
        events: events.filter((e) => e.userId === m.userId).map((e) => e.slug),
        week: mine.length,
        weekCorrect: mine.filter((r) => r.correct).length,
        lastAt: mine.length ? Math.max(...mine.map((r) => r.at.getTime())) : null,
      };
    }),
    assignments: assignments.map((a) => {
      const cfg = decodeShare(a.share);
      const results: AssignmentRow["results"] = {};
      for (const r of runs.filter((x) => x.assignmentId === a.id)) {
        const cur = results[r.userId];
        if (!cur || r.score / Math.max(1, r.total) > cur.score / Math.max(1, cur.total)) results[r.userId] = { score: r.score, total: r.total };
      }
      return {
        id: a.id,
        title: a.title,
        share: a.share,
        dueAt: a.dueAt?.getTime() ?? null,
        createdAt: a.createdAt.getTime(),
        events: cfg?.events ?? [],
        count: cfg?.count ?? 0,
        minutes: cfg?.minutes ?? 0,
        results,
      };
    }),
  };
}

/** First team + its open assignments, for the home dashboard. */
export async function getTeamSnippet(userId: string): Promise<TeamSnippet | null> {
  const teams = await getMyTeams(userId);
  if (!teams.length) return null;
  const t = await getTeam(teams[0]!.id, userId);
  if (!t) return null;
  return {
    id: t.id,
    name: t.name,
    assignments: t.assignments.map((a) => ({
      id: a.id,
      title: a.title,
      dueAt: a.dueAt,
      href: `/practice?code=${a.share}&assignment=${a.id}`,
      done: !!a.results[userId],
    })),
  };
}
