import "server-only";
import { desc, eq, gt, inArray, sql } from "drizzle-orm";
import { questionById } from "@sciolyguide/qbank/banks";
import { envAdmins } from "./auth";
import { db, schema } from "./db";
import { getMemberStats } from "./member-stats";
import type { MemberStats, Role } from "./teams-types";

const DAY_MS = 86_400_000;
/** Users shown on the admin page (newest first); more than this needs search/paging. */
const USER_LIMIT = 2000;

export interface AdminUser {
  id: string;
  username: string;
  displayName: string;
  isAdmin: boolean;
  /** Admin through ADMIN_USERNAMES (can't be demoted from the page). */
  envAdmin: boolean;
  createdAt: number;
  events: string[];
  teams: { id: string; name: string; role: Role }[];
  stats: MemberStats;
}

export interface AdminTeam {
  id: string;
  name: string;
  code: string;
  createdAt: number;
  owner: string;
  members: number;
  week: number;
  weekCorrect: number;
  activeWeek: number;
  assignments: number;
}

export interface AdminReport {
  id: string;
  qid: string;
  event: string | null;
  prompt: string | null;
  answer: string | null;
  reason: string;
  detail: string | null;
  status: "open" | "fixed" | "dismissed";
  createdAt: number;
  reporter: string | null;
}

export interface AdminOverview {
  generatedAt: number;
  totals: {
    users: number;
    newUsers7: number;
    active7: number;
    active30: number;
    answered: number;
    answered7: number;
    correct7: number;
    teams: number;
    official: number;
    openReports: number;
  };
  /** Last 30 days, oldest first (UTC days). */
  daily: { answers: number[]; signups: number[]; endDay: number };
  users: AdminUser[];
  teams: AdminTeam[];
  reports: AdminReport[];
}

export async function getAdminOverview(now = Date.now()): Promise<AdminOverview> {
  const today = Math.floor(now / DAY_MS);
  const since30 = new Date((today - 29) * DAY_MS);
  const env = envAdmins();

  const [users, teams, members, userEvents, assignmentCounts, reports, official, qbDaily, rmDaily, cbDaily] = await Promise.all([
    db
      .select({ id: schema.users.id, username: schema.users.username, displayName: schema.users.displayName, role: schema.users.role, createdAt: schema.users.createdAt })
      .from(schema.users)
      .orderBy(desc(schema.users.createdAt))
      .limit(USER_LIMIT),
    db.select().from(schema.teams).orderBy(desc(schema.teams.createdAt)),
    db.select({ teamId: schema.teamMembers.teamId, userId: schema.teamMembers.userId, role: schema.teamMembers.role }).from(schema.teamMembers),
    db.select({ userId: schema.userEvents.userId, slug: schema.userEvents.eventSlug }).from(schema.userEvents),
    db.select({ teamId: schema.teamAssignments.teamId, n: sql<number>`count(*)` }).from(schema.teamAssignments).groupBy(schema.teamAssignments.teamId),
    db
      .select({ r: schema.questionReports, reporter: schema.users.displayName })
      .from(schema.questionReports)
      .leftJoin(schema.users, eq(schema.users.id, schema.questionReports.userId))
      .orderBy(desc(schema.questionReports.createdAt))
      .limit(300),
    db.select({ n: sql<number>`count(*)` }).from(schema.officialAttempts),
    db
      .select({ day: sql<number>`cast(${schema.qbAnswers.answeredAt} / ${DAY_MS} as integer)`, n: sql<number>`count(*)` })
      .from(schema.qbAnswers)
      .where(gt(schema.qbAnswers.answeredAt, since30))
      .groupBy(sql`1`),
    db
      .select({ day: sql<number>`cast(${schema.rmAnswers.answeredAt} / ${DAY_MS} as integer)`, n: sql<number>`count(*)` })
      .from(schema.rmAnswers)
      .where(gt(schema.rmAnswers.answeredAt, since30))
      .groupBy(sql`1`),
    db
      .select({ day: sql<number>`cast(${schema.attempts.finishedAt} / ${DAY_MS} as integer)`, n: sql<number>`count(*)` })
      .from(schema.attempts)
      .where(gt(schema.attempts.finishedAt, since30))
      .groupBy(sql`1`),
  ]);

  const stats = await getMemberStats(
    users.map((u) => u.id),
    now,
  );
  const teamName = new Map(teams.map((t) => [t.id, t.name]));
  const nameOf = new Map(users.map((u) => [u.id, u.displayName]));

  const adminUsers: AdminUser[] = users.map((u) => ({
    id: u.id,
    username: u.username,
    displayName: u.displayName,
    isAdmin: u.role === "admin" || env.has(u.username),
    envAdmin: env.has(u.username),
    createdAt: u.createdAt.getTime(),
    events: userEvents.filter((e) => e.userId === u.id).map((e) => e.slug),
    teams: members.filter((m) => m.userId === u.id).map((m) => ({ id: m.teamId, name: teamName.get(m.teamId) ?? "?", role: m.role as Role })),
    stats: stats.get(u.id)!,
  }));

  const adminTeams: AdminTeam[] = teams.map((t) => {
    const ids = members.filter((m) => m.teamId === t.id).map((m) => m.userId);
    const ss = ids.map((id) => stats.get(id)).filter((s): s is MemberStats => !!s);
    return {
      id: t.id,
      name: t.name,
      code: t.code,
      createdAt: t.createdAt.getTime(),
      owner: nameOf.get(t.ownerId) ?? "—",
      members: ids.length,
      week: ss.reduce((n, s) => n + s.week, 0),
      weekCorrect: ss.reduce((n, s) => n + s.weekCorrect, 0),
      activeWeek: ss.filter((s) => s.week > 0).length,
      assignments: Number(assignmentCounts.find((a) => a.teamId === t.id)?.n ?? 0),
    };
  });

  const answers = Array.from({ length: 30 }, () => 0);
  for (const r of [...qbDaily, ...rmDaily, ...cbDaily]) {
    const i = 29 - (today - Number(r.day));
    if (i >= 0 && i < 30) answers[i]! += Number(r.n);
  }
  const signups = Array.from({ length: 30 }, () => 0);
  for (const u of users) {
    const i = 29 - (today - Math.floor(u.createdAt.getTime() / DAY_MS));
    if (i >= 0 && i < 30) signups[i]!++;
  }

  const all = [...stats.values()];
  return {
    generatedAt: now,
    totals: {
      users: users.length,
      newUsers7: users.filter((u) => u.createdAt.getTime() > now - 7 * DAY_MS).length,
      active7: all.filter((s) => s.week > 0).length,
      active30: all.filter((s) => s.lastAt && s.lastAt > now - 30 * DAY_MS).length,
      answered: all.reduce((n, s) => n + s.answered, 0),
      answered7: all.reduce((n, s) => n + s.week, 0),
      correct7: all.reduce((n, s) => n + s.weekCorrect, 0),
      teams: teams.length,
      official: Number(official[0]?.n ?? 0),
      openReports: reports.filter((r) => r.r.status === "open").length,
    },
    daily: { answers, signups, endDay: today },
    users: adminUsers,
    teams: adminTeams,
    reports: reports.map(({ r, reporter }) => {
      const q = questionById(r.qid);
      return {
        id: r.id,
        qid: r.qid,
        event: q?.event ?? null,
        prompt: q?.prompt ?? null,
        answer: q ? (q.correct.join(" / ") || null) : null,
        reason: r.reason,
        detail: r.detail,
        status: r.status,
        createdAt: r.createdAt.getTime(),
        reporter,
      };
    }),
  };
}

/** Number of admins stored in the database (env admins not counted). */
export async function storedAdminCount(): Promise<number> {
  const [row] = await db.select({ n: sql<number>`count(*)` }).from(schema.users).where(eq(schema.users.role, "admin"));
  return Number(row?.n ?? 0);
}

export async function usersByIds(ids: string[]) {
  if (!ids.length) return [];
  return db.select({ id: schema.users.id, username: schema.users.username, role: schema.users.role }).from(schema.users).where(inArray(schema.users.id, ids));
}
