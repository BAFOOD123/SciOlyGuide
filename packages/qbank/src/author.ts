/**
 * Compact helpers for writing question banks. `defineBank` fills in ids
 * (`event:topic:NNN`, numbered in authoring order within each topic, so new
 * questions must be appended to keep existing ids stable) and topic levels.
 */
import type { Bank, DataTable, Figure, Generator, Level, Question, Topic } from "./types.ts";

type Draft = Omit<Question, "id" | "event" | "level" | "source"> & { level?: Level; source?: Question["source"] };

interface Extras {
  level?: Level;
  figure?: Figure;
  table?: DataTable;
  fixedOrder?: boolean;
}

/** Multiple choice: one correct answer plus distractors. */
export function mc(topic: string, prompt: string, answer: string, distractors: string[], explanation: string, x: Extras | Level = {}): Draft {
  const e = typeof x === "number" ? { level: x } : x;
  return { topic, type: "mcq", prompt, correct: [answer], distractors, explanation, ...e };
}

/** Select all that apply. */
export function ms(topic: string, prompt: string, answers: string[], distractors: string[], explanation: string, x: Extras | Level = {}): Draft {
  const e = typeof x === "number" ? { level: x } : x;
  return { topic, type: "multi", prompt, correct: answers, distractors, explanation, ...e };
}

/** True / false. */
export function tf(topic: string, statement: string, truth: boolean, explanation: string, x: Extras | Level = {}): Draft {
  const e = typeof x === "number" ? { level: x } : x;
  return { topic, type: "tf", prompt: statement, correct: [truth ? "True" : "False"], explanation, ...e };
}

/** Short answer: accepted spellings (first is shown as the answer); distractors let it appear as multiple choice too. */
export function sa(topic: string, prompt: string, accept: string[], explanation: string, x: (Extras & { distractors?: string[] }) | Level = {}): Draft {
  const e = typeof x === "number" ? { level: x } : x;
  return { topic, type: "short", prompt, correct: accept, explanation, ...e };
}

/** Numeric answer with a relative tolerance; distractors are shown when presented as multiple choice. */
export function num(
  topic: string,
  prompt: string,
  value: number,
  opts: { unit?: string; tol?: number; display?: string; distractors?: string[] },
  explanation: string,
  x: Extras | Level = {},
): Draft {
  const e = typeof x === "number" ? { level: x } : x;
  const display = opts.display ?? String(value);
  return {
    topic,
    type: "numeric",
    prompt,
    correct: [opts.unit ? `${display} ${opts.unit}` : display],
    numeric: { value, tol: opts.tol ?? 0.02, unit: opts.unit },
    distractors: opts.distractors,
    explanation,
    ...e,
  };
}

export function defineBank(def: {
  event: string;
  name: string;
  blurb?: string;
  topics: Topic[];
  questions: Draft[];
  generators?: Generator[];
}): Bank {
  const topicLevel = new Map(def.topics.map((t) => [t.slug, t.level ?? 1] as const));
  const counters = new Map<string, number>();
  const questions: Question[] = def.questions.map((d) => {
    if (!topicLevel.has(d.topic)) throw new Error(`${def.event}: unknown topic "${d.topic}"`);
    const n = (counters.get(d.topic) ?? 0) + 1;
    counters.set(d.topic, n);
    const { level, source, ...rest } = d;
    return {
      ...rest,
      id: `${def.event}:${d.topic}:${String(n).padStart(3, "0")}`,
      event: def.event,
      level: level ?? topicLevel.get(d.topic) ?? 1,
      source: source ?? "original",
    };
  });
  for (const g of def.generators ?? []) {
    if (!topicLevel.has(g.topic)) throw new Error(`${def.event}: generator ${g.id} has unknown topic "${g.topic}"`);
  }
  return { event: def.event, name: def.name, blurb: def.blurb, topics: def.topics, questions, generators: def.generators ?? [] };
}

/** Define a generator (level defaults to the topic's level at registration; 1 if unset). */
export function gen(topic: string, id: string, label: string, make: Generator["make"], level: Level = 1): Generator {
  return { id, topic, label, level, make };
}
