"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createSession, hashPassword, rateLimit, requireUser, verifyPassword } from "@/lib/auth";
import { db, schema } from "@/lib/db";

export interface SettingsState {
  ok?: boolean;
  error?: string;
}

const settingsSchema = z.object({
  displayName: z.string().trim().min(1, "Display name can't be empty").max(40, "Keep it under 40 characters"),
  dailyGoal: z.coerce.number().int().min(5, "Daily goal must be at least 5").max(200, "Daily goal can be at most 200"),
  level: z.coerce.number().int().min(1).max(3),
});

export async function saveSettings(_prev: SettingsState, form: FormData): Promise<SettingsState> {
  const user = await requireUser();
  const parsed = settingsSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the form" };
  const { displayName, dailyGoal, level } = parsed.data;
  const now = new Date();
  await db.update(schema.users).set({ displayName }).where(eq(schema.users.id, user.id));
  await db
    .insert(schema.userSettings)
    .values({ userId: user.id, dailyGoal, level, updatedAt: now })
    .onConflictDoUpdate({ target: schema.userSettings.userId, set: { dailyGoal, level, updatedAt: now } });
  revalidatePath("/", "layout");
  return { ok: true };
}

const passwordSchema = z
  .object({
    current: z.string().min(1, "Enter your current password"),
    next: z.string().min(8, "New passwords need at least 8 characters").max(200),
    confirm: z.string(),
  })
  .refine((v) => v.next === v.confirm, { message: "The new passwords don't match" });

/** Change your password after checking the current one; signs out your other devices. */
export async function changePassword(_prev: SettingsState, form: FormData): Promise<SettingsState> {
  const user = await requireUser();
  const parsed = passwordSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the form" };
  if (!rateLimit(`password:${user.id}`, 10)) return { error: "Too many tries. Wait 15 minutes." };
  const [row] = await db.select({ hash: schema.users.passwordHash }).from(schema.users).where(eq(schema.users.id, user.id)).limit(1);
  if (!row || !(await verifyPassword(parsed.data.current, row.hash))) return { error: "Your current password is wrong" };
  await db.update(schema.users).set({ passwordHash: await hashPassword(parsed.data.next) }).where(eq(schema.users.id, user.id));
  // Sign out everywhere else, then give this browser a fresh session.
  await db.delete(schema.sessions).where(eq(schema.sessions.userId, user.id));
  await createSession(user.id);
  return { ok: true };
}
