import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { getAdminOverview } from "@/lib/admin";
import { DIV_C_EVENTS } from "@/lib/events";
import { AdminView } from "@/components/admin/AdminView";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const me = await requireAdmin();
  const data = await getAdminOverview();
  const eventNames = Object.fromEntries(DIV_C_EVENTS.map((e) => [e.slug, e.name]));
  return <AdminView data={data} meId={me.id} eventNames={eventNames} />;
}
