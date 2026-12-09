import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { getMyEvents } from "@/lib/user-events";
import { getDashboard } from "@/lib/dashboard";
import { HomeView } from "@/components/home/HomeView";

export const metadata: Metadata = { title: "Home" };

export default async function Home() {
  const user = await requireUser();
  const chosen = await getMyEvents(user.id);
  return <HomeView {...await getDashboard(user.id, user.displayName, chosen)} />;
}
