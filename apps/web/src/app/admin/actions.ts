"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { hashPassword, randomPassword, requireAdmin } from "@/lib/auth";
import { usersByIds } from "@/lib/admin";
import { db, schema } from "@/lib/db";

const id = z.string().min(1).max(100);

/** Make a user an admin, or remove their admin role. You can't remove your own. */
export async function setUserAdmin(userId: string, admin: boolean): Promise<string | null> {
  const me = await requireAdmin();
  const target = id.parse(userId);
  if (target === me.id && !admin) return "You can't remove your own admin role.";
  const [u] = await usersByIds([target]);
  if (!u) return "No such user.";
  await db.update(schema.users).set({ role: admin ? "admin" : "user" }).where(eq(schema.users.id, target));
  revalidatePath("/admin");
  return null;
}

/**
 * Give a user a new random password (there's no email, so this is how forgotten
 * passwords get fixed). Signs them out everywhere; the new password is shown once.
 */
export async function resetUserPassword(userId: string): Promise<{ password?: string; error?: string }> {
  await requireAdmin();
  const target = id.parse(userId);
  const [u] = await usersByIds([target]);
  if (!u) return { error: "No such user." };
  const password = randomPassword();
  await db.update(schema.users).set({ passwordHash: await hashPassword(password) }).where(eq(schema.users.id, target));
  await db.delete(schema.sessions).where(eq(schema.sessions.userId, target));
  return { password };
}

/** Delete an account and everything it owns. Admin accounts must be demoted first. */
export async function deleteUser(userId: string): Promise<string | null> {
  const me = await requireAdmin();
  const target = id.parse(userId);
  if (target === me.id) return "You can't delete your own account here.";
  const [u] = await usersByIds([target]);
  if (!u) return "No such user.";
  if (u.role === "admin") return "Remove their admin role first.";
  // Teams they captain pass to the longest-standing remaining member (or go away when empty).
  const owned = await db.select({ id: schema.teams.id }).from(schema.teams).where(eq(schema.teams.ownerId, target));
  for (const t of owned) {
    const rest = (await db.select().from(schema.teamMembers).where(eq(schema.teamMembers.teamId, t.id))).filter((m) => m.userId !== target).sort((a, b) => a.joinedAt.getTime() - b.joinedAt.getTime());
    const next = rest.find((m) => m.role === "coach") ?? rest[0];
    if (!next) {
      await db.delete(schema.teams).where(eq(schema.teams.id, t.id));
      continue;
    }
    await db.update(schema.teams).set({ ownerId: next.userId }).where(eq(schema.teams.id, t.id));
    await db
      .update(schema.teamMembers)
      .set({ role: "owner" })
      .where(and(eq(schema.teamMembers.teamId, t.id), eq(schema.teamMembers.userId, next.userId)));
  }
  await db.delete(schema.users).where(eq(schema.users.id, target));
  revalidatePath("/admin");
  return null;
}

export async function setReportStatus(reportId: string, status: "open" | "fixed" | "dismissed"): Promise<void> {
  await requireAdmin();
  await db
    .update(schema.questionReports)
    .set({ status: z.enum(["open", "fixed", "dismissed"]).parse(status) })
    .where(eq(schema.questionReports.id, id.parse(reportId)));
  revalidatePath("/admin");
}
