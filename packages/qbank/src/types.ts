/**
 * Question-bank types shared by every event. A bank holds authored questions and
 * seeded generators; the quiz builder turns them into `QuizItem`s the UI renders.
 */

/** 1 = Regional, 2 = State, 3 = National (the rules add topics at each level). */
export type Level = 1 | 2 | 3;

export const LEVEL_NAMES: Record<Level, string> = { 1: "Regional", 2: "State", 3: "National" };

export type QType = "mcq" | "multi" | "tf" | "numeric" | "short";

export interface Topic {
  slug: string;
  label: string;
  /** Heading the topic is listed under in the picker (e.g. "Respiratory system"). */
  group?: string;
  /** Lowest tournament level whose rules include this topic (default 1). */
  level?: Level;
}

/** A diagram drawn with inline SVG markup, or a licensed image. */
export interface Figure {
  /** Inline SVG markup (preferred: crisp, themable, no network). */
  svg?: string;
  /** Image URL (Wikimedia Commons etc.). */
  src?: string;
  alt: string;
  credit?: string;
  caption?: string;
}

export interface DataTable {
  head: string[];
  rows: (string | number)[][];
  caption?: string;
}

export interface NumericAnswer {
  value: number;
  /** Relative tolerance (0.02 = ±2%). For value 0, used as an absolute tolerance. */
  tol: number;
  unit?: string;
}

/** A question as stored in a bank (or produced by a generator), before presentation. */
export interface Question {
  id: string;
  event: string;
  topic: string;
  level: Level;
  type: QType;
  prompt: string;
  /**
   * mcq: [answer]; multi: every correct option; tf: ["True"] or ["False"];
   * short: accepted answers (first is the display answer); numeric: [formatted answer].
   */
  correct: string[];
  /** Wrong options for mcq/multi; optional for short/numeric (used to show them as multiple choice). */
  distractors?: string[];
  numeric?: NumericAnswer;
  explanation: string;
  figure?: Figure;
  table?: DataTable;
  source: "original" | "generated" | "licensed";
  /** Credit line for licensed content. */
  credit?: string;
  /** Keep the authored option order (e.g. "Both A and B"). */
  fixedOrder?: boolean;
}

export type Rng = () => number;

/** What a generator returns for one seed. */
export interface Generated {
  prompt: string;
  /** Numeric answer (in `unit`). Omit for a non-numeric generated MCQ. */
  value?: number;
  unit?: string;
  /** Significant figures for the displayed answer (default 3). */
  sig?: number;
  /** Relative tolerance for typed answers (default 0.02). */
  tol?: number;
  /** Wrong numeric values (common mistakes) or wrong option strings. */
  distractors: (number | string)[];
  /** Non-numeric generated MCQ: the correct option text. */
  answer?: string;
  /** Worked solution. */
  explanation: string;
  figure?: Figure;
  table?: DataTable;
  /** Formats the numeric answer and distractors (default: sig figs + unit). */
  format?: (v: number) => string;
}

export interface Generator {
  /** Short stable id, unique within the event. */
  id: string;
  topic: string;
  level: Level;
  /** Label shown in "worked problems" lists. */
  label: string;
  make: (rand: Rng) => Generated;
}

export interface Bank {
  event: string;
  name: string;
  topics: Topic[];
  questions: Question[];
  generators: Generator[];
  /** Short line shown above the practice setup. */
  blurb?: string;
}

/* ------------------------------ Quiz items ------------------------------ */

export type ItemKind = "choice" | "multi" | "numeric" | "text";

/** One question as presented to the student. */
export interface QuizItem {
  qid: string;
  event: string;
  topic: string;
  level: Level;
  kind: ItemKind;
  prompt: string;
  /** choice / multi */
  choices?: string[];
  /** Indexes of correct choices (choice: one entry). */
  answer?: number[];
  numeric?: NumericAnswer;
  /** text: accepted answers. */
  accept?: string[];
  /** Human-readable correct answer. */
  answerText: string;
  explanation: string;
  figure?: Figure;
  table?: DataTable;
  source: Question["source"];
  credit?: string;
}

export interface Response {
  choice?: number;
  multi?: number[];
  text?: string;
}

export type Format = "mc" | "fr" | "mixed";

export interface QuizConfig {
  /** Event slugs (one or more). */
  events: string[];
  /** Topic slugs as "event:topic" (empty = all topics of the chosen events). */
  topics: string[];
  count: number;
  /** Highest level to include (default 3 = everything). */
  level: Level;
  format: Format;
  seed: number;
  /** Include generated (calculation) problems. Default true. */
  generated?: boolean;
}
