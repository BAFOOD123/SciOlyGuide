/**
 * Official practice tests: real invitational and tournament tests, indexed from
 * tournament-released sets, the Scioly.org wiki archive and the Scioly.org Test
 * Exchange (see scripts/sync-official-tests.mjs). Files stay with their publishers.
 */
import { RAW_OFFICIAL_TESTS, SYNCED_ON, type RawOfficialTest } from "./official-tests.generated";
import { gradedTestIds } from "./official-keys";
import { CURRENT_SEASON, hasKey, readableHere, type OfficialTest, type Relevance, type ViewKind } from "./official-tests-shared";

export * from "./official-tests-shared";
export { SYNCED_ON };

/**
 * Rotating-topic events: seasons (and source topic tags) that match this season's
 * topic. Built from the Scioly.org topic history; non-rotating events use recency.
 */
const TOPIC_RULES: Record<string, { label: string; seasons: number[]; overlap?: number[]; tag?: RegExp }> = {
  "anatomy-physiology": { label: "respiratory, digestive and immune systems", seasons: [2018, 2023], tag: /respiratory/i },
  astronomy: { label: "stellar evolution and starburst galaxies", seasons: [2019], overlap: [2020, 2021, 2026], tag: /starburst/i },
  "dynamic-planet": { label: "Earth's fresh waters", seasons: [2011, 2012, 2022, 2023], tag: /fresh\s*water/i },
  "remote-sensing": { label: "climate change processes", seasons: [2017, 2018, 2022, 2023, 2026] },
  "chemistry-lab": { label: "kinetics and gases", seasons: [2016], overlap: [2015, 2017, 2026], tag: /gas.*kinetic|kinetic.*gas/i },
  "water-quality": { label: "marine and estuary environments", seasons: [2014, 2020], tag: /marine|estuar/i },
};

export function topicRule(event: string): { label: string } | undefined {
  return TOPIC_RULES[event];
}

function relevanceOf(event: string, season: number, topics?: string): Relevance {
  if (season >= CURRENT_SEASON) return "season";
  const rule = TOPIC_RULES[event];
  if (rule) {
    if (rule.tag && topics) return rule.tag.test(topics) ? "topics" : rule.overlap?.includes(season) ? "overlap" : "older";
    if (rule.seasons.includes(season)) return "topics";
    if (rule.overlap?.includes(season)) return "overlap";
    return "older";
  }
  return season >= CURRENT_SEASON - 2 ? "recent" : "older";
}

const RELEVANCE_RANK: Record<Relevance, number> = { season: 0, topics: 1, overlap: 2, recent: 3, older: 4 };

function longUrl(u: string): string {
  if (u.startsWith("d:")) return `https://drive.google.com/file/d/${u.slice(2)}/view`;
  if (u.startsWith("f:")) return `https://drive.google.com/drive/folders/${u.slice(2)}`;
  if (u.startsWith("w:")) return `https://scioly.org/w/images/${u.slice(2)}`;
  if (u.startsWith("x:")) return `https://scioly.org/tests/${u.slice(2)}`;
  return u;
}

const VIEW_BY_EXT: Record<string, ViewKind> = { pdf: "pdf", docx: "docx", png: "image", jpg: "image", jpeg: "image", webp: "image", gif: "image" };

/** Native Google Docs have 44-character ids; uploaded files have 33. */
const isNativeDoc = (u: string) => u.startsWith("d:") && u.length - 2 >= 40;
const driveDownload = (id: string) => `https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t`;
const docsExport = (id: string) => `https://docs.google.com/document/d/${id}/export?format=pdf`;

/** How the app's reader shows a file, from its name; extension-less uploads are sniffed on load. */
function viewOf(u: string, name: string): ViewKind | undefined {
  if (!u.startsWith("d:") && !u.startsWith("w:")) return undefined;
  const ext = /\.([a-z0-9]{2,5})$/i.exec(u.startsWith("w:") ? u : name)?.[1]?.toLowerCase();
  if (!ext) return isNativeDoc(u) ? "pdf" : u.startsWith("d:") ? "auto" : undefined;
  return VIEW_BY_EXT[ext];
}

/** The app's own pass-through, plus a direct Drive download for uploaded files (a fallback). */
function sources(u: string): { src?: string; direct?: string } {
  if (u.startsWith("d:")) {
    const id = u.slice(2);
    return { src: `/api/files/d/${id}`, ...(isNativeDoc(u) ? {} : { direct: driveDownload(id) }) };
  }
  if (u.startsWith("w:")) return { src: `/api/files/w/${u.slice(2)}` };
  return {};
}

function embedUrl(u: string): string | undefined {
  if (u.startsWith("d:")) return `https://drive.google.com/file/d/${u.slice(2)}/preview`;
  if (u.startsWith("w:") && /\.pdf$/i.test(u)) return `https://scioly.org/w/images/${u.slice(2)}`;
  return undefined;
}

function decode(r: RawOfficialTest): OfficialTest {
  return {
    id: r.i,
    event: r.e,
    season: r.y,
    tournament: r.t,
    source: r.s,
    page: r.p && longUrl(r.p),
    exchange: r.x && longUrl(r.x),
    author: r.a,
    topics: r.o,
    rating: r.r,
    ratings: r.n,
    files: (r.f ?? []).map(([kind, name, url]) => {
      const view = viewOf(url, name);
      return { kind, name, url: longUrl(url), embed: embedUrl(url), ...(view ? { view, ...sources(url) } : {}) };
    }),
    relevance: relevanceOf(r.e, r.y, r.o),
  };
}

let all: OfficialTest[] | null = null;
let byId: Map<string, OfficialTest> | null = null;

/** Every indexed test, best match for this season first. */
export function officialTests(): OfficialTest[] {
  if (!all) {
    all = RAW_OFFICIAL_TESTS.map(decode).sort(compareTests);
    byId = new Map(all.map((t) => [t.id, t]));
  }
  return all;
}

export function officialTest(id: string): OfficialTest | undefined {
  officialTests();
  return byId!.get(id);
}

/** Tests that open in the app beat sign-in-only listings at the same relevance. */
const rank = (t: OfficialTest) => RELEVANCE_RANK[t.relevance] + (readableHere(t) ? 0 : 0.5);

const GRADED = new Set(gradedTestIds());

/** Best first: season relevance, then auto-graded, then newest, then has a key, then source. */
export function compareTests(a: OfficialTest, b: OfficialTest): number {
  return (
    rank(a) - rank(b) ||
    Number(GRADED.has(b.id)) - Number(GRADED.has(a.id)) ||
    b.season - a.season ||
    Number(hasKey(b)) - Number(hasKey(a)) ||
    (a.source === "tx" ? 1 : 0) - (b.source === "tx" ? 1 : 0) ||
    a.tournament.localeCompare(b.tournament)
  );
}

/** An event's tests that open in the app (sign-in-only Test Exchange listings left out unless asked for). */
export function officialTestsFor(event: string, { external = false } = {}): OfficialTest[] {
  return officialTests().filter((t) => t.event === event && (external || readableHere(t)));
}

/** Tests per event that open in the app (Test Exchange-only listings left out). */
export function officialTestCounts(): Record<string, number> {
  const out: Record<string, number> = {};
  for (const t of officialTests()) if (readableHere(t)) out[t.event] = (out[t.event] ?? 0) + 1;
  return out;
}

let refs: Map<string, string[]> | null = null;
/**
 * Files the pass-through may serve, keyed by the decoded path after /api/files/
 * ("d/<id>" or "w/<path>"), mapped to upstream URLs to try in order (a native
 * Google Doc is exported as PDF). Nothing outside the index is served.
 */
export function servableFile(path: string): string[] | undefined {
  if (!refs) {
    refs = new Map();
    for (const r of RAW_OFFICIAL_TESTS)
      for (const [, name, u] of r.f ?? []) {
        if (!viewOf(u, name)) continue;
        const id = u.slice(2);
        if (u.startsWith("d:")) refs.set(`d/${id}`, isNativeDoc(u) ? [docsExport(id), driveDownload(id)] : [driveDownload(id), docsExport(id)]);
        else if (u.startsWith("w:")) refs.set(`w/${safeDecode(id)}`, [`https://scioly.org/w/images/${id}`]);
      }
  }
  return refs.get(path);
}

function safeDecode(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}
