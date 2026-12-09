"use server";

import { randomInt } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { decodeShare } from "@sciolyguide/qbank";
import { newId, requireUser } from "@/lib/auth";
import { db, schema } from "@/lib/db";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I

function makeCode(): string {
  let s = "";
  for (let i = 0; i < 6; i++) s += ALPHABET[randomInt(ALPHABET.length)];
  return s;
}

async function roleIn(teamId: string, userId: string): Promise<string | null> {
  const [m] = await db
    .select({ role: schema.teamMembers.role })
    .from(schema.teamMembers)
    .where(and(eq(schema.teamMembers.teamId, teamId), eq(schema.teamMembers.userId, userId)))
    .limit(1);
  return m?.role ?? null;
}

export async function createTeam(formData: FormData): Promise<void> {
  const user = await requireUser();
  const name = String(formData.get("name") ?? "").trim().slice(0, 60);
  if (!name) return;
  const id = newId();
  for (let tries = 0; tries < 5; tries++) {
    try {
      await db.insert(schema.teams).values({ id, name, code: makeCode(), ownerId: user.id, createdAt: new Date() });
      break;
    } catch (e) {
      if (tries === 4) throw e;
    }
  }
  await db.insert(schema.teamMembers).values({ teamId: id, userId: user.id, role: "owner", joinedAt: new Date() });
  revalidatePath("/teams");
  redirect(`/teams/${id}`);
}

export async function joinTeam(_prev: string | null, formData: FormData): Promise<string | null> {
  const user = await requireUser();
  const code = String(formData.get("code") ?? "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
  if (code.length !== 6) return "Team codes are 6 letters and numbers.";
  const [team] = await db.select().from(schema.teams).where(eq(schema.teams.code, code)).limit(1);
  if (!team) return "No team has that code. Check it with your captain or coach.";
  if (!(await roleIn(team.id, user.id))) await db.insert(schema.teamMembers).values({ teamId: team.id, userId: user.id, role: "member", joinedAt: new Date() });
  revalidatePath("/teams");
  redirect(`/teams/${team.id}`);
}

export async function leaveTeam(teamId: string): Promise<void> {
  const user = await requireUser();
  const role = await roleIn(teamId, user.id);
  if (!role) return;
  await db.delete(schema.teamMembers).where(and(eq(schema.teamMembers.teamId, teamId), eq(schema.teamMembers.userId, user.id)));
  if (role === "owner") {
    // Hand the team to the longest-standing coach or member, or delete it if empty.
    const rest = await db.select().from(schema.teamMembers).where(eq(schema.teamMembers.teamId, teamId));
    const next = rest.find((m) => m.role === "coach") ?? rest.sort((a, b) => a.joinedAt.getTime() - b.joinedAt.getTime())[0];
    if (next) {
      await db.update(schema.teamMembers).set({ role: "owner" }).where(and(eq(schema.teamMembers.teamId, teamId), eq(schema.teamMembers.userId, next.userId)));
      await db.update(schema.teams).set({ ownerId: next.userId }).where(eq(schema.teams.id, teamId));
    } else await db.delete(schema.teams).where(eq(schema.teams.id, teamId));
  }
  revalidatePath("/teams");
  redirect("/teams");
}

export async function setMemberRole(teamId: string, memberId: string, role: "coach" | "member" | "remove"): Promise<void> {
  const user = await requireUser();
  if ((await roleIn(teamId, user.id)) !== "owner" || memberId === user.id) return;
  const where = and(eq(schema.teamMembers.teamId, teamId), eq(schema.teamMembers.userId, memberId));
  if (role === "remove") await db.delete(schema.teamMembers).where(where);
  else await db.update(schema.teamMembers).set({ role }).where(where);
  revalidatePath(`/teams/${teamId}`);
}

export async function newJoinCode(teamId: string): Promise<void> {
  const user = await requireUser();
  if ((await roleIn(teamId, user.id)) !== "owner") return;
  await db.update(schema.teams).set({ code: makeCode() }).where(eq(schema.teams.id, teamId));
  revalidatePath(`/teams/${teamId}`);
}

export async function createAssignment(input: { teamId: string; title: string; share: string; dueAt: number | null }): Promise<string | null> {
  const user = await requireUser();
  const role = await roleIn(input.teamId, user.id);
  if (role !== "owner" && role !== "coach") return "Only the captain or a coach can assign tests.";
  const cfg = decodeShare(input.share);
  if (!cfg) return "That test isn't valid.";
  const title = input.title.trim().slice(0, 100) || "Team test";
  await db.insert(schema.teamAssignments).values({
    id: newId(),
    teamId: input.teamId,
    createdBy: user.id,
    title,
    share: input.share,
    dueAt: input.dueAt ? new Date(input.dueAt) : null,
    createdAt: new Date(),
  });
  revalidatePath(`/teams/${input.teamId}`);
  return null;
}

export async function deleteAssignment(teamId: string, id: string): Promise<void> {
  const user = await requireUser();
  const role = await roleIn(teamId, user.id);
  if (role !== "owner" && role !== "coach") return;
  await db.delete(schema.teamAssignments).where(and(eq(schema.teamAssignments.id, id), eq(schema.teamAssignments.teamId, teamId)));
  revalidatePath(`/teams/${teamId}`);
}
