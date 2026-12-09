/** Lightweight bank summaries for setup screens (no question text). */
import { eligible } from "./quiz.ts";
import type { Bank, Format, Level } from "./types.ts";

export interface TopicSummary {
  slug: string;
  label: string;
  group?: string;
  level: Level;
  /** Authored questions in this topic. */
  count: number;
  /** Authored questions per format, by level (index 0 = Regional). */
  counts: Record<Format, [number, number, number]>;
  /** Calculation generators in this topic (unlimited questions). */
  generators: number;
}

export interface Catalog {
  event: string;
  name: string;
  blurb?: string;
  topics: TopicSummary[];
  total: number;
  generators: number;
  /** Generator labels, for "worked problem types" lists. */
  generatorLabels: { id: string; topic: string; label: string }[];
}

export function catalogOf(bank: Bank): Catalog {
  const topics = bank.topics.map((t) => {
    const qs = bank.questions.filter((q) => q.topic === t.slug);
    const counts = { mc: [0, 0, 0], fr: [0, 0, 0], mixed: [0, 0, 0] } as Record<Format, [number, number, number]>;
    for (const q of qs) for (const f of ["mc", "fr", "mixed"] as const) if (eligible(q, f)) counts[f][q.level - 1]!++;
    return {
      slug: t.slug,
      label: t.label,
      group: t.group,
      level: t.level ?? 1,
      count: qs.length,
      counts,
      generators: bank.generators.filter((g) => g.topic === t.slug).length,
    };
  });
  return {
    event: bank.event,
    name: bank.name,
    blurb: bank.blurb,
    topics,
    total: bank.questions.length,
    generators: bank.generators.length,
    generatorLabels: bank.generators.map((g) => ({ id: g.id, topic: g.topic, label: g.label })),
  };
}

/** Authored questions available for a topic at or below `level` in `format`. */
export function topicCount(t: TopicSummary, level: Level, format: Format): number {
  if (t.level > level) return 0;
  return t.counts[format].slice(0, level).reduce((a, b) => a + b, 0);
}
