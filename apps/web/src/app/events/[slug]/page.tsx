import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { catalogFor } from "@sciolyguide/qbank/banks";
import { requireUser } from "@/lib/auth";
import { eventBySlug } from "@/lib/events";
import { getMyEvents } from "@/lib/user-events";
import { guideFor } from "@/lib/guides.generated";
import { toolsFor } from "@/lib/event-tools";
import { getEventStats } from "@/lib/qbank-server";
import { EventHub } from "@/components/events/EventHub";
import { AddEventButton } from "@/components/events/AddEventButton";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const e = eventBySlug((await params).slug);
  return { title: e?.name ?? "Event" };
}

export default async function EventPage({ params }: Params) {
  const { slug } = await params;
  const e = eventBySlug(slug);
  if (!e) notFound();
  // Codebusters and Rocks and Minerals have their own hubs.
  if (e.href !== `/events/${slug}`) redirect(e.href);
  const user = await requireUser();
  const [mine, stats] = await Promise.all([getMyEvents(user.id), getEventStats(user.id, slug)]);
  const guide = guideFor(slug);
  return (
    <EventHub
      event={e}
      catalog={catalogFor(slug)}
      stats={stats}
      guide={guide && { summary: guide.summary, toc: guide.toc }}
      tools={toolsFor(slug)}
      mine={mine.includes(slug)}
      addControl={<AddEventButton slug={slug} />}
    />
  );
}
