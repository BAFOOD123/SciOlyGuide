/**
 * Answer keys transcribed from official tournament keys, so a test can be taken
 * on a digital answer sheet and graded by the app. One file per test, written in
 * the compact format `parseKey` reads; the test packet itself is shown from its
 * publisher. test/official-keys.test.ts checks every key against the index.
 */
import type { AnswerKey } from "@sciolyguide/qbank";
import camas2023Anatomy from "./camas-2023-anatomy";
import cseGunn2026Astronomy from "./cse-gunn-2026-astronomy";
import ggso2023RemoteSensing from "./ggso-2023-remote-sensing";
import mit2026Astronomy from "./mit-2026-astronomy";
import northview2024DiseaseDetectives from "./northview-2024-disease-detectives";
import northview2026Forensics from "./northview-2026-forensics";
import soaps2023DynamicPlanet from "./soaps-2023-dynamic-planet";

const KEYS: AnswerKey[] = [camas2023Anatomy, soaps2023DynamicPlanet, northview2026Forensics, ggso2023RemoteSensing, mit2026Astronomy, cseGunn2026Astronomy, northview2024DiseaseDetectives];

const BY_TEST = new Map(KEYS.map((k) => [k.test, k]));

export function answerKeyFor(testId: string): AnswerKey | undefined {
  return BY_TEST.get(testId);
}

export function gradedTestIds(): string[] {
  return KEYS.map((k) => k.test);
}

export const ALL_KEYS: readonly AnswerKey[] = KEYS;
