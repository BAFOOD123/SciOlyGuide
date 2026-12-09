import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { eventBySlug } from "@/lib/events";
import { officialTest, seasonLabel, topicRule } from "@/lib/official-tests";
import { answerKeyFor } from "@/lib/official-keys";
import { loadOfficialAttempts } from "@/lib/official-server";
import { OfficialTestView } from "@/components/official/OfficialTestView";

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const t = officialTest((await params).id);
  const e = t && eventBySlug(t.event);
  return { title: t && e ? `${e.name}: ${t.tournament} (${seasonLabel(t.season)})` : "Official test" };
}

export default async function OfficialTestPage({ params }: Params) {
  const { id } = await params;
  const test = officialTest(id);
  const e = test && eventBySlug(test.event);
  if (!test || !e) notFound();
  const user = await requireUser();
  const attempts = await loadOfficialAttempts(user.id, { testId: id });
  return <OfficialTestView test={test} eventName={e.name} eventHref={e.href} answerKey={answerKeyFor(id)} attempts={attempts} topic={topicRule(e.slug)?.label} />;
}
