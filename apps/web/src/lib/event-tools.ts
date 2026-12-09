/**
 * Event-specific study tools shown on each event hub (beyond the question bank):
 * diagram labeling, build-event calculators and logs, reference drills.
 * Tool pages live at /events/<slug>/tools/<id> unless `href` says otherwise.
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

const tool = (slug: string, id: string, title: string, description: string, badge?: string): ToolLink => ({
  id,
  title,
  description,
  href: `/events/${slug}/tools/${id}`,
  badge,
});

export function toolsFor(slug: string): ToolLink[] {
  switch (slug) {
    case "anatomy-physiology":
      return LABEL_SETS.map((s) => ({
        id: `label-${s.slug}`,
        title: `Label: ${s.title}`,
        description: `${s.markers.length} structures — a station classic. Multiple choice or type the name.`,
        href: `/anatomy-physiology/label/${s.slug}`,
        image: anatomyImg(s.image),
        badge: "Diagram",
      }));
    default:
      return (TOOL_META[slug] ?? []).map((t) => tool(slug, t.id, t.title, t.description, t.badge));
  }
}

export interface ToolMeta {
  id: string;
  title: string;
  description: string;
  badge?: string;
}

/** Tools rendered by src/components/tools/registry.tsx (keep the ids in sync). */
export const TOOL_META: Record<string, ToolMeta[]> = {};

export function toolMeta(slug: string, id: string): ToolMeta | undefined {
  return TOOL_META[slug]?.find((t) => t.id === id);
}
