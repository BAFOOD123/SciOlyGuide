import type { SetupInitial } from "@/components/practice/PracticeSetup";

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** Read practice setup presets from the URL (?mode=test&topics=a,b&count=25&level=2&format=mc). */
export function setupFromParams(sp: SP, event?: string): SetupInitial {
  const mode = one(sp.mode);
  const topics = (one(sp.topics) ?? "")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t) => (t.includes(":") || !event ? t : `${event}:${t}`));
  const count = Number(one(sp.count));
  const level = Number(one(sp.level));
  const format = one(sp.format);
  const events = (one(sp.events) ?? "").split(",").filter(Boolean);
  return {
    mode: mode === "test" || mode === "unlimited" || mode === "practice" ? mode : undefined,
    topics,
    events: event ? [event] : events.length ? events : undefined,
    count: Number.isFinite(count) && count > 0 ? Math.min(200, count) : undefined,
    level: level === 1 || level === 2 || level === 3 ? level : undefined,
    format: format === "mc" || format === "fr" || format === "mixed" ? format : undefined,
  };
}
