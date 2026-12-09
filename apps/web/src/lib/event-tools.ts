/**
 * Event-specific study tools shown on each event hub beyond the question bank.
 * Today that is the Anatomy and Physiology diagram-labeling drills; Codebusters
 * and Rocks and Minerals have their own hubs. Build events are info-only.
 */
import { anatomyImg, LABEL_SETS } from "./anatomy";

export interface ToolLink {
  id: string;
  title: string;
  description: string;
  href: string;
  /** Small picture for the card (optional). */
  image?: string;
  badge?: string;
}

export function toolsFor(slug: string): ToolLink[] {
  if (slug !== "anatomy-physiology") return [];
  return LABEL_SETS.map((s) => ({
    id: `label-${s.slug}`,
    title: `Label: ${s.title}`,
    description: `${s.markers.length} structures — a station classic. Multiple choice or type the name.`,
    href: `/anatomy-physiology/label/${s.slug}`,
    image: anatomyImg(s.image),
    badge: "Diagram",
  }));
}
