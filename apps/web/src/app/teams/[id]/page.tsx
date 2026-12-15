import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { allCatalogs } from "@sciolyguide/qbank/banks";
import { requireUser } from "@/lib/auth";
import { DIV_C_EVENTS } from "@/lib/events";
import { getTeam } from "@/lib/teams";
import { TeamView } from "@/components/teams/TeamView";

export const metadata: Metadata = { title: "Team" };

export default async function TeamPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const team = await getTeam((await params).id, user.id, { isAdmin: user.isAdmin, withStats: true });
  if (!team) notFound();
  const eventNames = Object.fromEntries(DIV_C_EVENTS.map((e) => [e.slug, e.name]));
  const events = DIV_C_EVENTS.map((e) => ({ slug: e.slug, name: e.name, block: e.block, build: e.build }));
  return <TeamView team={team} meId={user.id} catalogs={allCatalogs()} eventNames={eventNames} events={events} />;
}
