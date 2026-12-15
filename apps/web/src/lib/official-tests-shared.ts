/**
 * Official test types, labels and filters with no data attached: safe to import
 * from client components (the index itself lives in official-tests.ts).
 */

export type FileKind = "test" | "key" | "sheet" | "images" | "other";
export type TestSource = "set" | "wiki" | "tx";

/** How the app's own reader shows a file ("auto": no extension, sniffed on load). */
export type ViewKind = "pdf" | "docx" | "image" | "auto";

export interface OfficialFile {
  kind: FileKind;
  name: string;
  /** The file at its publisher (credit and last-resort fallback). */
  url: string;
  /** Embeddable viewer URL (Drive preview or the PDF itself); used by the no-server demo. */
  embed?: string;
  /** Set when the app can show the file itself. */
  view?: ViewKind;
  /** Same-origin path that serves the file through the app (/api/files/...). */
  src?: string;
  /** Direct download that allows cross-origin reads (Google Drive), tried before `src`. */
  direct?: string;
}

export interface OfficialTest {
  id: string;
  event: string;
  season: number;
  tournament: string;
  source: TestSource;
  /** Folder (sets) or Test Exchange page. */
  page?: string;
  /** Test Exchange page when the test is also listed there. */
  exchange?: string;
  author?: string;
  topics?: string;
  rating?: number;
  ratings?: number;
  files: OfficialFile[];
  /** How well it matches the current season's rules. */
  relevance: Relevance;
}

/** One sitting of an official test (stored per user). */
export interface OfficialAttempt {
  id: string;
  testId: string;
  event: string;
  score: number;
  maxScore: number;
  durationMs: number | null;
  kind: "graded" | "self";
  finishedAt: number;
}

/** What the test page sends when a sitting ends. */
export interface SaveAttemptInput {
  testId: string;
  durationMs: number | null;
  /** Answer-sheet sittings: responses and free-response self-marks (graded on the server). */
  responses?: Record<string, string>;
  selfMarks?: Record<string, number>;
  /** Self-scored sittings: the score read off the official key. */
  score?: number;
  maxScore?: number;
}

export type Relevance = "season" | "topics" | "overlap" | "recent" | "older";

/** The competition year the app is built for (the 2026–27 season). */
export const CURRENT_SEASON = 2027;

export const RELEVANCE_LABEL: Record<Relevance, string> = {
  season: "2027 season",
  topics: "Same topic as 2027",
  overlap: "Overlapping topic",
  recent: "Recent rules",
  older: "Older rules",
};

export const SOURCE_LABEL: Record<TestSource, string> = {
  set: "Tournament-released set",
  wiki: "Scioly.org wiki archive",
  tx: "Scioly.org Test Exchange",
};

export const KIND_LABEL: Record<FileKind, string> = { test: "Test", key: "Key", sheet: "Answer sheet", images: "Images", other: "Other" };

export const hasKey = (t: OfficialTest) => t.files.some((f) => f.kind === "key");
/** The test itself opens in the app's reader (not only at its source). */
export const readableHere = (t: OfficialTest) => t.files.some((f) => f.kind === "test" && !!f.view);
export const mainFile = (t: OfficialTest) => t.files.find((f) => f.kind === "test");
export const keyFile = (t: OfficialTest) => t.files.find((f) => f.kind === "key");

/** "2025–26" for season 2026. */
export const seasonLabel = (season: number) => `${season - 1}–${String(season).slice(2)}`;

export interface TestFilter {
  event?: string;
  q?: string;
  season?: number;
  /** Only tests that match this season's topic (or are from this season). */
  match?: boolean;
  /** Only tests with a downloadable key. */
  key?: boolean;
  source?: TestSource;
  /** Only tests with a transcribed key (taken on the auto-graded answer sheet). */
  graded?: boolean;
  /** Include listings that only open at their source (Test Exchange, sign-in needed). */
  external?: boolean;
}

export function filterTests(tests: OfficialTest[], f: TestFilter, gradedIds: ReadonlySet<string> = new Set()): OfficialTest[] {
  const words = (f.q ?? "").toLowerCase().split(/\s+/).filter(Boolean);
  return tests.filter((t) => {
    if (f.event && t.event !== f.event) return false;
    if (f.season && t.season !== f.season) return false;
    if (f.source && t.source !== f.source) return false;
    if (f.key && !hasKey(t)) return false;
    if (f.graded && !gradedIds.has(t.id)) return false;
    if (!f.external && f.source !== "tx" && !readableHere(t)) return false;
    if (f.match && !(t.relevance === "season" || t.relevance === "topics" || t.relevance === "recent")) return false;
    if (words.length) {
      const hay = `${t.tournament} ${t.author ?? ""} ${t.topics ?? ""} ${t.season}`.toLowerCase();
      if (!words.every((w) => hay.includes(w))) return false;
    }
    return true;
  });
}

/** Parse library filters from URL search params (shared by the app and the demo). */
export function filterFromParams(sp: Record<string, string | string[] | undefined>): { filter: TestFilter; page: number } {
  const one = (k: string) => {
    const v = sp[k];
    return (Array.isArray(v) ? v[0] : v)?.trim() || undefined;
  };
  const season = Number(one("season"));
  const source = one("source");
  return {
    filter: {
      event: one("event"),
      q: one("q")?.slice(0, 80),
      season: Number.isInteger(season) && season > 1990 ? season : undefined,
      match: one("match") === "1",
      key: one("key") === "1",
      graded: one("graded") === "1",
      external: one("external") === "1",
      source: source === "set" || source === "wiki" || source === "tx" ? source : undefined,
    },
    page: Math.max(1, Math.min(500, Number(one("page")) || 1)),
  };
}

export function filterToQuery(f: TestFilter, page = 1): string {
  const p = new URLSearchParams();
  if (f.event) p.set("event", f.event);
  if (f.q) p.set("q", f.q);
  if (f.season) p.set("season", String(f.season));
  if (f.match) p.set("match", "1");
  if (f.key) p.set("key", "1");
  if (f.graded) p.set("graded", "1");
  if (f.source) p.set("source", f.source);
  if (f.external) p.set("external", "1");
  if (page > 1) p.set("page", String(page));
  const s = p.toString();
  return s ? `?${s}` : "";
}
