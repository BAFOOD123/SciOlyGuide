import { eq } from "drizzle-orm";
import { getUser } from "@/lib/auth";
import { db, schema } from "@/lib/db";

/** Download everything we store about the signed-in student as JSON. */
export async function GET() {
  const user = await getUser();
  if (!user) return new Response("Sign in first", { status: 401 });
  const [runs, answers, bookmarks, settings, events, codebusters, rocks] = await Promise.all([
    db.select().from(schema.qbRuns).where(eq(schema.qbRuns.userId, user.id)),
    db.select().from(schema.qbAnswers).where(eq(schema.qbAnswers.userId, user.id)),
    db.select().from(schema.bookmarks).where(eq(schema.bookmarks.userId, user.id)),
    db.select().from(schema.userSettings).where(eq(schema.userSettings.userId, user.id)),
    db.select().from(schema.userEvents).where(eq(schema.userEvents.userId, user.id)),
    db.select().from(schema.attempts).where(eq(schema.attempts.userId, user.id)),
    db.select().from(schema.rmAnswers).where(eq(schema.rmAnswers.userId, user.id)),
  ]);
  const body = JSON.stringify(
    { exportedAt: new Date().toISOString(), user: { username: user.username, displayName: user.displayName }, events, settings: settings[0] ?? null, runs, answers, bookmarks, codebusters, rocks },
    null,
    2,
  );
  return new Response(body, {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="sciolyguide-${user.username}.json"`,
      "cache-control": "no-store",
    },
  });
}
