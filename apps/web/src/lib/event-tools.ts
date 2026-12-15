/**
 * Event-specific study tools shown on each event hub beyond the question bank:
 * drills built around the skill each event actually tests (diagram labeling,
 * qualitative analysis, outbreak tables, translation, color codes). Codebusters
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
  /** Line glyph for cards without a picture. */
  glyph?: "flask" | "grid" | "helix" | "resistor";
}

/** Interactive drills, keyed by event slug then tool id (route: /events/[slug]/tools/[tool]). */
export const DRILLS: Record<string, (ToolLink & { tool: string; method: string })[]> = {
  forensics: [
    {
      id: "drill-powders",
      tool: "powders",
      title: "Unknown powder lab",
      description: "Run iodine, HCl, flame, Benedict's and more on an unknown, then name it. Includes the full results chart.",
      href: "/events/forensics/tools/powders",
      glyph: "flask",
      badge: "Lab",
      method: "Forensics is a lab station: you win by choosing the right test next. Practising the decision, not just the facts, is what transfers.",
    },
  ],
  "disease-detectives": [
    {
      id: "drill-outbreak",
      tool: "outbreak",
      title: "Outbreak 2×2 tables",
      description: "Find the vehicle from a food-specific attack-rate table and compute AR, RR and OR. New outbreak every time.",
      href: "/events/disease-detectives/tools/outbreak",
      glyph: "grid",
      badge: "Calculation",
      method: "Food-specific attack-rate tables are how real outbreak investigations find the source, and they appear on nearly every test.",
    },
  ],
  "designer-genes": [
    {
      id: "drill-genetics",
      tool: "genetics",
      title: "Translation & mutations",
      description: "Transcribe either strand, translate with the codon table, and classify silent, missense, nonsense and frameshift mutations.",
      href: "/events/designer-genes/tools/genetics",
      glyph: "helix",
      badge: "Drill",
      method: "Strand direction and reading frame are where points are lost. Fresh sequences each time make you work them out instead of remembering answers.",
    },
  ],
  "circuit-lab": [
    {
      id: "drill-resistors",
      tool: "resistors",
      title: "Resistor color codes",
      description: "Read 4- and 5-band resistors: value and tolerance. Fast, repeatable practice for the hands-on station.",
      href: "/events/circuit-lab/tools/resistors",
      glyph: "resistor",
      badge: "Drill",
      method: "Reading bands has to be automatic at the lab station. Short timed repetitions build that speed.",
    },
  ],
};

export function drillFor(slug: string, tool: string) {
  return DRILLS[slug]?.find((d) => d.tool === tool);
}

export function toolsFor(slug: string): ToolLink[] {
  if (slug !== "anatomy-physiology") return DRILLS[slug] ?? [];
  return LABEL_SETS.map((s) => ({
    id: `label-${s.slug}`,
    title: `Label: ${s.title}`,
    description: `${s.markers.length} structures — a station classic. Multiple choice or type the name.`,
    href: `/anatomy-physiology/label/${s.slug}`,
    image: anatomyImg(s.image),
    badge: "Diagram",
  }));
}
