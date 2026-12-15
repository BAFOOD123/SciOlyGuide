import type { Metadata } from "next";
import { allCatalogs } from "@sciolyguide/qbank/banks";
import { requireUser } from "@/lib/auth";
import { getBookmarkIds, getSettings } from "@/lib/qbank-server";
import { getMyEvents } from "@/lib/user-events";
import { setupFromParams } from "@/lib/practice-params";
import { PracticeApp } from "@/components/practice/PracticeApp";

export const metadata: Metadata = { title: "Practice" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function Practice({ searchParams }: Props) {
  const user = await requireUser();
  const [sp, marks, mine, settings] = await Promise.all([searchParams, getBookmarkIds(user.id), getMyEvents(user.id), getSettings(user.id)]);
  const catalogs = allCatalogs().sort((a, b) => Number(mine.includes(b.event)) - Number(mine.includes(a.event)) || a.name.localeCompare(b.name));
  const initial = setupFromParams(sp);
  const code = typeof sp.code === "string" ? sp.code : null;
  const assignment = typeof sp.assignment === "string" ? sp.assignment : undefined;
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="space-y-1">
        <h1 className="text-3xl font-semibold tracking-tight">Practice</h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          Build a set or a timed test from one event or several. Every question has a checked answer and an explanation.
        </p>
      </header>
      <PracticeApp
        catalogs={catalogs}
        multiEvent
        shareCode={code}
        assignmentId={assignment}
        initial={{ level: settings.level, events: initial.events ?? mine.filter((m) => catalogs.some((c) => c.event === m)).slice(0, 1), ...initial }}
        bookmarked={marks}
      />
    </div>
  );
}
