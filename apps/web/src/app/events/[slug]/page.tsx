import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { catalogFor } from "@sciolyguide/qbank/banks";
import { requireUser } from "@/lib/auth";
import { eventBySlug } from "@/lib/events";
import { getMyEvents } from "@/lib/user-events";
import { guideFor } from "@/lib/guides.generated";
import { toolsFor } from "@/lib/event-tools";
import { getEventStats, getReviewIds } from "@/lib/qbank-server";
import { EventHub } from "@/components/events/EventHub";
import { AddEventButton } from "@/components/events/AddEventButton";
import { EventOfficialTests } from "@/components/official/EventOfficialTests";
import { officialTestsFor, topicRule } from "@/lib/official-tests";
import { gradedTestIds } from "@/lib/official-keys";
import { bestByTest, loadOfficialAttempts } from "@/lib/official-server";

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
  const [mine, stats, attempts, due] = await Promise.all([
    getMyEvents(user.id),
    getEventStats(user.id, slug),
    loadOfficialAttempts(user.id, { event: slug }),
    getReviewIds(user.id, slug),
  ]);
  const guide = guideFor(slug);
  const catalog = catalogFor(slug);
  const tests = officialTestsFor(slug);
  const graded = new Set(gradedTestIds());
  // Events without a question bank (the build events) show the whole guide inline.
  return (
    <EventHub
      event={e}
      catalog={catalog}
      stats={stats}
      guide={guide && { summary: guide.summary, toc: guide.toc, html: catalog ? undefined : guide.html }}
      tools={toolsFor(slug)}
      reviewDue={catalog ? due.length : undefined}
      mine={mine.includes(slug)}
      addControl={<AddEventButton slug={slug} />}
      official={
        <EventOfficialTests
          event={e}
          tests={tests.slice(0, 6)}
          total={tests.length}
          matching={tests.filter((t) => t.relevance === "season" || t.relevance === "topics").length}
          topic={topicRule(slug)?.label}
          graded={graded}
          best={bestByTest(attempts)}
        />
      }
    />
  );
}
