import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { getMyEvents } from "@/lib/user-events";
import { eventCounts } from "@/lib/event-counts";
import { EventsIndex } from "@/components/events/EventsIndex";

export const metadata: Metadata = { title: "Events" };

export default async function Events() {
  const user = await requireUser();
  const mine = await getMyEvents(user.id);
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <p className="text-sm font-medium text-brand-700 dark:text-brand-300">Division C · 2026–27 season</p>
        <h1 className="text-3xl font-bold tracking-tight">All 23 events</h1>
        <p className="max-w-2xl text-zinc-600 dark:text-zinc-400">
          Every written event has a study guide, practice questions and real invitational tests with keys. Build events get a complete rules, scoring and design guide.
        </p>
      </header>
      <EventsIndex mine={mine} counts={eventCounts()} />
    </div>
  );
}
