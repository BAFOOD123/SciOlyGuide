/**
 * Answer keys transcribed from official tournament keys, so a test can be taken
 * on a digital answer sheet and graded by the app. One file per test; the test
 * packet itself is shown from its publisher.
 */
import type { AnswerKey } from "@sciolyguide/qbank";

const KEYS: AnswerKey[] = [];

const BY_TEST = new Map(KEYS.map((k) => [k.test, k]));

export function answerKeyFor(testId: string): AnswerKey | undefined {
  return BY_TEST.get(testId);
}

export function gradedTestIds(): string[] {
  return KEYS.map((k) => k.test);
}

export const ALL_KEYS: readonly AnswerKey[] = KEYS;
