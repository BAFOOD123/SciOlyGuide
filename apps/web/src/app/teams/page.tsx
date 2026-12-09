import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { getMyTeams } from "@/lib/teams";
import { TeamsHome } from "@/components/teams/TeamsHome";

export const metadata: Metadata = { title: "Teams" };

export default async function Teams() {
  const user = await requireUser();
  return <TeamsHome teams={await getMyTeams(user.id)} />;
}
