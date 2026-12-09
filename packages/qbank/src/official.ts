/**
 * Digital answer sheets for official (invitational) tests. The student reads the
 * real test packet and fills in an answer sheet; this grades it against a key
 * transcribed from the tournament's own answer key.
 */
import { numericMatches, parseNumber, textMatches } from "./format.ts";

/**
 * mc: one letter · multi: every listed letter (select all that apply) · tf: T/F ·
 * num: a number (relative tolerance) · text: a word or phrase · fr: free response,
 * self-marked against the key's model answer.
 */
export type KeyItemType = "mc" | "multi" | "tf" | "num" | "text" | "fr";

export interface KeyItem {
  /** Question label as printed: "1", "12a". */
  n: string;
  t: KeyItemType;
  /**
   * Accepted answers. mc: letters, any one is right (keys sometimes accept two);
   * multi: the exact set; tf: "T" or "F"; num: numbers; text: accepted phrasings;
   * fr: the model answer.
   */
  a: string[];
  /** Points (default 1). */
  p?: number;
  /** Relative tolerance for num (default 0.02 = 2%). */
  tol?: number;
  /** Number of choices for mc/multi (default 4, A–D). */
  o?: number;
  /** Note from the key: explanation, rubric or accepted range. */
  k?: string;
}

export interface AnswerKey {
  /** Id in the official test index. */
  test: string;
  /** Time limit in minutes. */
  minutes: number;
  /** Section headers, placed before the item whose label is `start`. */
  sections?: { title: string; start: string }[];
  items: KeyItem[];
  /** Shown above the sheet: e.g. which parts were left out and why. */
  note?: string;
}

export type ItemStatus = "right" | "partial" | "wrong" | "blank" | "self";

export interface ItemResult {
  n: string;
  status: ItemStatus;
  earned: number;
  max: number;
}

export const itemPoints = (i: KeyItem) => i.p ?? 1;
export const choiceLetters = (i: KeyItem) => "ABCDEFGHIJ".slice(0, i.o ?? 4).split("");

const letters = (s: string) =>
  [...new Set(s.toUpperCase().replace(/[^A-J]/g, "").split(""))].sort().join("");

/**
 * Grade one response. Free response returns "self" unless a self-mark is given.
 * Select-all-that-apply earns full points only for the exact set.
 */
export function gradeKeyItem(item: KeyItem, response: string | undefined, selfMark?: number): ItemResult {
  const max = itemPoints(item);
  const r = (response ?? "").trim();
  const base = { n: item.n, max };
  if (item.t === "fr") {
    if (selfMark === undefined) return { ...base, status: r ? "self" : "blank", earned: 0 };
    const earned = Math.max(0, Math.min(max, selfMark));
    return { ...base, status: earned >= max ? "right" : earned > 0 ? "partial" : "wrong", earned };
  }
  if (!r) return { ...base, status: "blank", earned: 0 };
  let ok = false;
  switch (item.t) {
    case "mc":
      ok = item.a.some((a) => letters(a) === letters(r)) && letters(r).length === 1;
      break;
    case "multi":
      ok = item.a.some((a) => letters(a) === letters(r));
      break;
    case "tf": {
      const v = r.toLowerCase();
      const resp = v.startsWith("t") ? "T" : v.startsWith("f") ? "F" : "";
      ok = item.a.some((a) => a.toUpperCase().startsWith(resp) && resp !== "");
      break;
    }
    case "num":
      ok = item.a.some((a) => numericMatches(r, parseNumber(a), item.tol ?? 0.02));
      break;
    case "text":
      ok = textMatches(r, item.a);
      break;
  }
  return { ...base, status: ok ? "right" : "wrong", earned: ok ? max : 0 };
}

export interface SheetResult {
  items: ItemResult[];
  earned: number;
  max: number;
  /** Free-response items still waiting for a self-mark. */
  pending: number;
}

export function gradeSheet(key: AnswerKey, responses: Record<string, string>, selfMarks: Record<string, number> = {}): SheetResult {
  const items = key.items.map((i) => gradeKeyItem(i, responses[i.n], selfMarks[i.n]));
  return {
    items,
    earned: items.reduce((s, r) => s + r.earned, 0),
    max: items.reduce((s, r) => s + r.max, 0),
    pending: items.filter((r) => r.status === "self").length,
  };
}

/** Problems in a transcribed key (duplicate labels, bad answers); empty when valid. */
export function checkKey(key: AnswerKey): string[] {
  const errs: string[] = [];
  const seen = new Set<string>();
  for (const i of key.items) {
    if (seen.has(i.n)) errs.push(`${i.n}: duplicate label`);
    seen.add(i.n);
    if (!i.a.length || i.a.some((a) => !a.trim())) errs.push(`${i.n}: no answer`);
    if ((i.p ?? 1) <= 0) errs.push(`${i.n}: points must be positive`);
    if (i.t === "mc" || i.t === "multi") {
      const ok = choiceLetters(i).join("");
      for (const a of i.a) if (!letters(a) || [...letters(a)].some((c) => !ok.includes(c))) errs.push(`${i.n}: answer ${a} outside ${ok}`);
      if (i.t === "mc" && i.a.some((a) => letters(a).length !== 1)) errs.push(`${i.n}: mc answers are single letters`);
    }
    if (i.t === "tf" && i.a.some((a) => !/^[TF]$/.test(a))) errs.push(`${i.n}: tf answers are T or F`);
    if (i.t === "num" && i.a.some((a) => !Number.isFinite(parseNumber(a)))) errs.push(`${i.n}: not a number`);
  }
  if (key.sections) for (const s of key.sections) if (!seen.has(s.start)) errs.push(`section "${s.title}" starts at missing ${s.start}`);
  if (!(key.minutes > 0)) errs.push("minutes must be positive");
  return errs;
}
