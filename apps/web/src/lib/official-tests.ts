/**
 * Official practice tests: real invitational and tournament tests, indexed from
 * tournament-released sets, the Scioly.org wiki archive and the Scioly.org Test
 * Exchange (see scripts/sync-official-tests.mjs). Files stay with their publishers.
 */
import { RAW_OFFICIAL_TESTS, SYNCED_ON, type RawOfficialTest } from "./official-tests.generated";
import { gradedTestIds } from "./official-keys";
import { CURRENT_SEASON, hasKey, type OfficialTest, type Relevance } from "./official-tests-shared";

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
    files: (r.f ?? []).map(([kind, name, url]) => ({ kind, name, url: longUrl(url), embed: embedUrl(url) })),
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
const rank = (t: OfficialTest) => RELEVANCE_RANK[t.relevance] + (t.files.length ? 0 : 0.5);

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

export function officialTestsFor(event: string): OfficialTest[] {
  return officialTests().filter((t) => t.event === event);
}

export function officialTestCounts(): Record<string, number> {
  const out: Record<string, number> = {};
  for (const t of officialTests()) out[t.event] = (out[t.event] ?? 0) + 1;
  return out;
}
