import { redirect } from "next/navigation";

/** The Anatomy hub moved to the shared event hub (labeling lives under Event tools). */
export default function AnatomyHub() {
  redirect("/events/anatomy-physiology");
}
