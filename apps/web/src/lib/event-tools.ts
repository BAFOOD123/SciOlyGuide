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
export const TOOL_META: Record<string, ToolMeta[]> = {
  boomilever: [
    { id: "score", title: "Score calculator", description: "Score = (load + bonus) ÷ mass. See exactly what each gram and the wall bonus are worth.", badge: "Calculator" },
    { id: "buckling", title: "Euler buckling calculator", description: "Critical load of a compression member, and how much a mid-brace buys you.", badge: "Calculator" },
    { id: "log", title: "Test log", description: "Record load tests and failure points to track where to add or cut mass.", badge: "Log" },
  ],
  "electric-vehicle": [
    { id: "score", title: "Run score calculator", description: "Turn distance, time, and the bottle and pusher bonuses into a predicted run score.", badge: "Calculator" },
    { id: "encoder", title: "Wheel-encoder calculator", description: "Convert a target distance into encoder counts for your wheel and resolution.", badge: "Calculator" },
    { id: "log", title: "Run log", description: "Log runs across the target range to calibrate distance and timing.", badge: "Log" },
  ],
  hovercraft: [
    { id: "score", title: "Run score calculator", description: "Distance + time + mass, for both complete and incomplete runs.", badge: "Calculator" },
    { id: "pressure", title: "Cushion pressure calculator", description: "P = W/A — the cushion pressure your fan and skirt have to supply.", badge: "Calculator" },
    { id: "log", title: "Run log", description: "Build a speed-setting vs run-time calibration curve at full load.", badge: "Log" },
  ],
  "wright-stuff": [
    { id: "wingload", title: "Wing-loading calculator", description: "Weight ÷ wing area — the number that drives sink rate and time aloft.", badge: "Calculator" },
    { id: "score", title: "Flight score calculator", description: "Flight time × flight-log bonus, and what a complete log is worth.", badge: "Calculator" },
    { id: "log", title: "Flight log", description: "Log winds and times toward a complete, bonus-earning flight log.", badge: "Log" },
  ],
  "ping-pong-parachute": [
    { id: "terminal", title: "Terminal velocity & descent", description: "v = √(2mg/ρC_dA) — how fast the payload falls and how long it stays up.", badge: "Calculator" },
    { id: "score", title: "Scored-time calculator", description: "See how separation, logging and ceiling-hit multipliers change your time.", badge: "Calculator" },
    { id: "log", title: "Flight log", description: "Log pressure vs peak height to choose a launch pressure.", badge: "Log" },
  ],
  "mission-possible": [
    { id: "ima", title: "Mechanical advantage calculator", description: "Ideal mechanical advantage for inclines, levers, pulleys and screws.", badge: "Calculator" },
    { id: "score", title: "Score estimator", description: "Actions, start and final points, running time and the water timer bonus.", badge: "Calculator" },
  ],
  "engineering-cad": [
    { id: "volume", title: "Part volume calculator", description: "Block volume with an optional through-hole — check it against your model.", badge: "Calculator" },
    { id: "score", title: "Score estimator (IPS & IAS)", description: "Predict part and assembly scores from volume and center-of-mass error.", badge: "Calculator" },
  ],
};

export function toolMeta(slug: string, id: string): ToolMeta | undefined {
  return TOOL_META[slug]?.find((t) => t.id === id);
}
