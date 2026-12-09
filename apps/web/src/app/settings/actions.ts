"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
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
