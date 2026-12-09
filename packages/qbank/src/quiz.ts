/** Turning banks into quizzes: generated questions, presentation, building and grading. */
import { numericMatches, sigfig, textMatches, withUnit } from "./format.ts";
import { mixSeed, mulberry32, shuffle } from "./rng.ts";
import type { Bank, Format, Generator, Level, Question, QuizConfig, QuizItem, Response } from "./types.ts";

/* ---------------------------- Generated questions ---------------------------- */

export function generatedId(event: string, g: Generator, seed: number): string {
  return `${event}:${g.topic}:g.${g.id}.${seed >>> 0}`;
}

/** Parse "event:topic:g.genId.seed". */
export function parseGeneratedId(id: string): { event: string; topic: string; gen: string; seed: number } | null {
  const m = id.match(/^([^:]+):([^:]+):g\.([^.]+)\.(\d+)$/);
  return m ? { event: m[1]!, topic: m[2]!, gen: m[3]!, seed: Number(m[4]) } : null;
}

const PERTURB = [2, 0.5, 10, 0.1, 1.5, 0.75, 4, 0.25, 1.25, 0.8];

export function materialize(bank: Bank, g: Generator, seed: number): Question {
  const out = g.make(mulberry32(seed));
  const base = {
    id: generatedId(bank.event, g, seed),
    event: bank.event,
    topic: g.topic,
    level: g.level,
    prompt: out.prompt,
    explanation: out.explanation,
    figure: out.figure,
    table: out.table,
    source: "generated" as const,
  };
  if (out.value === undefined) {
    const answer = out.answer ?? "";
    const ds = [...new Set(out.distractors.map(String))].filter((d) => d !== answer).slice(0, 4);
    return { ...base, type: "mcq", correct: [answer], distractors: ds };
  }
  const value = out.value;
  const fmt = out.format ?? ((v: number) => withUnit(sigfig(v, out.sig ?? 3), out.unit));
  const correctText = fmt(value);
  const tol = out.tol ?? 0.02;
  const seen = new Set([correctText]);
  const ds: string[] = [];
  const tryAdd = (v: number | string) => {
    if (ds.length >= 3) return;
    if (typeof v === "string") {
      if (!seen.has(v)) (seen.add(v), ds.push(v));
      return;
    }
    if (!Number.isFinite(v)) return;
    if (value !== 0 && Math.abs(v - value) <= Math.abs(value) * tol * 1.5) return;
    if (value === 0 && Math.abs(v) < 1e-9) return;
    const t = fmt(v);
    if (!seen.has(t)) (seen.add(t), ds.push(t));
  };
  for (const d of out.distractors) tryAdd(d);
  for (const f of PERTURB) tryAdd(value === 0 ? f - 1 : value * f);
  return {
    ...base,
    type: "numeric",
    correct: [correctText],
    numeric: { value, tol, unit: out.unit },
    distractors: ds,
  };
}

/* ------------------------------- Presentation ------------------------------- */

const LAST = /^(all of the above|none of the above|both |neither )/i;

/**
 * Shuffle options, keeping "Both…/Neither…/All/None of the above" last. With
 * `sorted`, options are listed in natural order instead (numbers ascending,
 * otherwise alphabetical), which suits ranges and ordered scales.
 */
function orderOptions(opts: string[], rand: () => number, sorted?: boolean): string[] {
  const tail = opts.filter((o) => LAST.test(o));
  const body = opts.filter((o) => !LAST.test(o));
  const ordered = sorted
    ? body.slice().sort((a, b) => {
        const x = parseFloat(a.replace(/[^\d.\-]/g, ""));
        const y = parseFloat(b.replace(/[^\d.\-]/g, ""));
        return Number.isFinite(x) && Number.isFinite(y) && x !== y ? x - y : a.localeCompare(b);
      })
    : shuffle(body, rand);
  return [...ordered, ...tail];
}

export function eligible(q: Question, format: Format): boolean {
  const asChoice = (q.distractors?.length ?? 0) >= 2;
  switch (format) {
    case "mc":
      return q.type === "mcq" || q.type === "multi" || q.type === "tf" || asChoice;
    case "fr":
      return q.type === "numeric" || q.type === "short";
    default:
      return true;
  }
}

export function present(q: Question, format: Format, seed: number): QuizItem {
  const rand = mulberry32(seed);
  const common = {
    qid: q.id,
    event: q.event,
    topic: q.topic,
    level: q.level,
    prompt: q.prompt,
    explanation: q.explanation,
    figure: q.figure,
    table: q.table,
    source: q.source,
    credit: q.credit,
  };
  const asChoice = (correct: string, distractors: readonly string[], sorted = q.fixedOrder): QuizItem => {
    const opts = orderOptions([correct, ...distractors], rand, sorted);
    return { ...common, kind: "choice", choices: opts, answer: [opts.indexOf(correct)], answerText: correct };
  };
  switch (q.type) {
    case "tf":
      return { ...common, kind: "choice", choices: ["True", "False"], answer: [q.correct[0] === "True" ? 0 : 1], answerText: q.correct[0]! };
    case "mcq":
      return asChoice(q.correct[0]!, q.distractors ?? []);
    case "multi": {
      const opts = shuffle([...q.correct, ...(q.distractors ?? [])], rand);
      return {
        ...common,
        kind: "multi",
        choices: opts,
        answer: q.correct.map((c) => opts.indexOf(c)).sort((a, b) => a - b),
        answerText: q.correct.join("; "),
      };
    }
    case "numeric":
      if (format === "mc" && (q.distractors?.length ?? 0) >= 2) return asChoice(q.correct[0]!, q.distractors!.slice(0, 3), true);
      return { ...common, kind: "numeric", numeric: q.numeric, answerText: q.correct[0]! };
    case "short":
      if (format === "mc" && (q.distractors?.length ?? 0) >= 2) return asChoice(q.correct[0]!, q.distractors!.slice(0, 3));
      return { ...common, kind: "text", accept: q.correct, answerText: q.correct[0]! };
  }
}

/* ---------------------------------- Grading --------------------------------- */

export function isAnswered(item: QuizItem, r: Response | null | undefined): boolean {
  if (!r) return false;
  switch (item.kind) {
    case "choice":
      return r.choice != null;
    case "multi":
      return (r.multi?.length ?? 0) > 0;
    default:
      return !!r.text?.trim();
  }
}

export function grade(item: QuizItem, r: Response | null | undefined): boolean {
  if (!r || !isAnswered(item, r)) return false;
  switch (item.kind) {
    case "choice":
      return r.choice === item.answer?.[0];
    case "multi": {
      const a = [...(r.multi ?? [])].sort((x, y) => x - y);
      const b = item.answer ?? [];
      return a.length === b.length && a.every((v, i) => v === b[i]);
    }
    case "numeric":
      return !!item.numeric && numericMatches(r.text ?? "", item.numeric.value, item.numeric.tol);
    case "text":
      return textMatches(r.text ?? "", item.accept ?? []);
  }
}

/* ------------------------------- Building quizzes ------------------------------- */

function topicAllowed(config: QuizConfig, event: string, topic: string): boolean {
  if (!config.topics.length) return true;
  const mine = config.topics.filter((t) => t.startsWith(event + ":"));
  // Topics chosen for other events only: this event contributes all its topics.
  if (!mine.length) return true;
  return mine.includes(`${event}:${topic}`);
}

export interface Pool {
  authored: Question[];
  generators: Generator[];
}

export function poolFor(bank: Bank, config: Pick<QuizConfig, "topics" | "level" | "format" | "generated" | "events">, exclude?: ReadonlySet<string>): Pool {
  const lvl: Level = config.level ?? 3;
  const topicLvl = new Map(bank.topics.map((t) => [t.slug, t.level ?? 1]));
  const ok = (topic: string, level: Level) =>
    level <= lvl && (topicLvl.get(topic) ?? 1) <= lvl && topicAllowed(config as QuizConfig, bank.event, topic);
  return {
    authored: bank.questions.filter((q) => ok(q.topic, q.level) && eligible(q, config.format) && !exclude?.has(q.id)),
    generators: config.generated === false ? [] : bank.generators.filter((g) => ok(g.topic, g.level)),
  };
}

/** How many distinct authored questions match (generators are unlimited). */
export function poolSize(banks: readonly Bank[], config: Omit<QuizConfig, "count" | "seed">): { authored: number; generators: number } {
  let authored = 0;
  let generators = 0;
  for (const b of banks) {
    if (config.events.length && !config.events.includes(b.event)) continue;
    const p = poolFor(b, config);
    authored += p.authored.length;
    generators += p.generators.length;
  }
  return { authored, generators };
}

/** Each generator gets this many slots in the shuffle, relative to authored questions. */
const GEN_SLOTS = 4;

/**
 * Build a reproducible quiz. Questions are split evenly across the chosen events,
 * shuffled with `seed`, and choices shuffled per question.
 */
export function buildQuiz(banks: readonly Bank[], config: QuizConfig, exclude?: ReadonlySet<string>): QuizItem[] {
  const chosen = banks.filter((b) => config.events.includes(b.event));
  if (!chosen.length) return [];
  const rand = mulberry32(config.seed || 1);
  const per = chosen.map((_, i) => Math.floor(config.count / chosen.length) + (i < config.count % chosen.length ? 1 : 0));
  const out: Question[] = [];
  chosen.forEach((bank, bi) => {
    const want = per[bi]!;
    if (!want) return;
    const pool = poolFor(bank, config, exclude);
    type Slot = { q: Question } | { g: Generator };
    const slots: Slot[] = pool.authored.map((q) => ({ q }));
    for (const g of pool.generators) for (let k = 0; k < GEN_SLOTS; k++) slots.push({ g });
    let order = shuffle(slots, rand);
    // Not enough authored questions: top up with more generated ones.
    while (order.length < want && pool.generators.length) order = order.concat(shuffle(pool.generators.map((g) => ({ g })), rand));
    const usedGen = new Map<string, number>();
    const seen = new Set<string>();
    for (const s of order.slice(0, want)) {
      if ("q" in s) out.push(s.q);
      else {
        // Re-roll (a few times) if this generator already produced an identical question.
        let q: Question | undefined;
        for (let tries = 0; tries < 6 && !q; tries++) {
          const n = (usedGen.get(s.g.id) ?? 0) + 1;
          usedGen.set(s.g.id, n);
          const cand = materialize(bank, s.g, mixSeed(config.seed, mixSeed(bi * 7919 + n, s.g.id.length * 131 + s.g.id.charCodeAt(0))));
          const key = cand.prompt + JSON.stringify(cand.table ?? null) + (cand.figure?.svg ?? "");
          if (!seen.has(key) || tries === 5) {
            seen.add(key);
            q = cand;
          }
        }
        out.push(q!);
      }
    }
  });
  const final = chosen.length > 1 ? shuffle(out, rand) : out;
  return final.map((q, i) => present(q, config.format, mixSeed(config.seed, i + 1)));
}

/** Present a list of specific questions (bookmarks, mistakes) as a quiz. */
export function quizFromQuestions(qs: readonly Question[], format: Format, seed: number): QuizItem[] {
  const usable = qs.filter((q) => eligible(q, format) || format === "mixed");
  return shuffle(usable, mulberry32(seed)).map((q, i) => present(q, format, mixSeed(seed, i + 1)));
}
