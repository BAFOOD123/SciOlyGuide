#!/usr/bin/env node
/**
 * Builds the official practice-test index from three public sources:
 *
 *  1. Tournament-released full sets listed on the Scioly.org wiki Test Exchange
 *     (Google Drive folders published by the invitationals themselves).
 *  2. Per-event tests and keys uploaded to the Scioly.org wiki archive.
 *  3. The Scioly.org Test Exchange catalog (scioly.org/tests).
 *
 * Writes apps/web/src/lib/official-tests.generated.ts. Only metadata and links
 * are stored; the files stay with their publishers.
 *
 * Run (needs network; behind a proxy add NODE_USE_ENV_PROXY=1):
 *   node scripts/sync-official-tests.mjs [--min-season 2021]
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "apps/web/src/lib/official-tests.generated.ts");
const argMin = process.argv.indexOf("--min-season");
const MIN_SET_SEASON = argMin > 0 ? Number(process.argv[argMin + 1]) : 2021;
/** Oldest season kept from the per-event wiki archive and the Test Exchange. */
const MIN_SEASON = 2014;
const UA = { "user-agent": "SciOlyGuide test index (study app)" };

/** Our Division C written events and how sources spell them. */
const EVENTS = {
  "anatomy-physiology": { names: ["Anatomy and Physiology"], re: /anatomy/i },
  botany: { names: ["Botany"], re: /botany/i },
  "designer-genes": { names: ["Designer Genes"], re: /designer\s*genes/i },
  "disease-detectives": { names: ["Disease Detectives"], re: /disease\s*detectives?/i },
  "water-quality": { names: ["Water Quality"], re: /water\s*quality/i },
  astronomy: { names: ["Astronomy"], re: /astronomy/i },
  "dynamic-planet": { names: ["Dynamic Planet"], re: /dynamic\s*planet/i },
  "remote-sensing": { names: ["Remote Sensing"], re: /remote\s*sensing/i },
  "rocks-and-minerals": { names: ["Rocks and Minerals"], re: /rocks?\s*(and|&|n)\s*minerals?/i },
  "chemistry-lab": { names: ["Chemistry Lab"], re: /chem(istry)?\s*lab/i },
  "circuit-lab": { names: ["Circuit Lab"], re: /circuit\s*lab/i },
  forensics: { names: ["Forensics"], re: /forensics/i },
  "protein-modeling": { names: ["Protein Modeling"], re: /protein\s*model/i },
  thermodynamics: { names: ["Thermodynamics"], re: /thermodynamics|\bthermo\b/i },
  codebusters: { names: ["Codebusters"], re: /code\s*busters/i },
  "engineering-cad": { names: ["Engineering CAD"], re: /engineering\s*cad|\bcad\b/i },
  "experimental-design": { names: ["Experimental Design"], re: /experimental\s*design|exp(\.|eriment)?\s*des/i },
};
const slugByName = new Map(Object.entries(EVENTS).flatMap(([slug, e]) => e.names.map((n) => [n.toLowerCase(), slug])));
const slugOfFolder = (name) => Object.entries(EVENTS).find(([, e]) => e.re.test(name))?.[0];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(url, init) {
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(url, { ...init, headers: { ...UA, ...(init?.headers ?? {}) } });
      if (r.ok) return r;
      if (r.status === 404) return null;
    } catch {}
    await sleep(800 * (i + 1));
  }
  return null;
}
const decode = (s) =>
  s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&nbsp;/g, " ");
const clean = (s) => decode(s).replace(/\s+/g, " ").trim();
const hash = (s) => createHash("sha1").update(s).digest("hex").slice(0, 10);

/* ------------------------------ file kinds ------------------------------ */

/** test | key | sheet | images | other, from a file name. */
export function fileKind(name) {
  const n = name.toLowerCase().replace(/[_-]+/g, " ");
  if (/histogram|\bstats?\b|statistic|distribution|score report|results|cover page/.test(n)) return "other";
  // "Test no key", "exam without answers": the packet itself.
  if (/\b(no|without)\s+(answer\s+)?(keys?|answers?)\b/.test(n)) return /answer\s*sheet/.test(n) ? "sheet" : "test";
  if (/(?<!mon|tur|don)key(?!stone|board)|solution|\banswers?\b(?!\s*(sheet|form|booklet|page|document|template))|graded|rubric/.test(n)) return "key";
  if (/image|picture|photo|figure|station|slides?|\.pptx?$|\.(png|jpe?g|gif|webp|heic)$|resources?/.test(n)) return "images";
  if (/answer\s*sheet|answer\s*form|answer\s*(booklet|page|document|template)|response|scantron|\bsheet\b/.test(n)) return "sheet";
  if (/walkthrough|explanation|feedback|errata|notes|scores?\b/.test(n)) return "other";
  return "test";
}
const KIND_ORDER = { test: 0, key: 1, sheet: 2, images: 3, other: 4 };
/** Within a kind, a file named as the test or exam comes before readings and handouts. */
const named = (f) => (/\b(test|exam)\b/i.test(f[1].replace(/[_-]+/g, " ")) ? 0 : 1);
const byKind = (a, b) => KIND_ORDER[a[0]] - KIND_ORDER[b[0]] || named(a) - named(b) || a[1].localeCompare(b[1]);

/* ------------------------------ tiny HTML tree ------------------------------ */

const VOID = new Set(["br", "img", "hr", "input", "meta", "link", "wbr", "source"]);
function parseHtml(html) {
  const root = { tag: "root", attrs: {}, children: [] };
  const stack = [root];
  const re = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][a-zA-Z0-9]*)((?:[^>"']|"[^"]*"|'[^']*')*)>|([^<]+)/g;
  let m;
  while ((m = re.exec(html))) {
    if (m[4] !== undefined) {
      stack[stack.length - 1].children.push(m[4]);
      continue;
    }
    if (!m[2]) continue;
    const tag = m[2].toLowerCase();
    if (m[1]) {
      for (let i = stack.length - 1; i > 0; i--)
        if (stack[i].tag === tag) {
          stack.length = i;
          break;
        }
      continue;
    }
    const attrs = {};
    for (const a of m[3].matchAll(/([a-zA-Z-]+)\s*=\s*"([^"]*)"/g)) attrs[a[1]] = decode(a[2]);
    const node = { tag, attrs, children: [] };
    stack[stack.length - 1].children.push(node);
    if (!VOID.has(tag) && !m[3].trim().endsWith("/")) stack.push(node);
  }
  return root;
}
const text = (n) => (typeof n === "string" ? n : n.children.map(text).join(""));
const isEl = (n, ...tags) => typeof n !== "string" && tags.includes(n.tag);
const ownText = (li) => clean(li.children.filter((c) => !isEl(c, "ul", "ol")).map(text).join(""));
function links(n, out = []) {
  if (typeof n === "string") return out;
  if (n.tag === "a" && n.attrs.href) out.push({ label: clean(text(n)), href: n.attrs.href });
  for (const c of n.children) links(c, out);
  return out;
}

/* ------------------------------ wiki archive ------------------------------ */

const WIKI = "https://scioly.org/wiki/index.php/Test_Exchange_Archive";
const absWiki = (h) => (h.startsWith("http") ? h : `https://scioly.org${h}`);
const TOURNAMENT_WORDS = /invitational|invite|regional|state|tournament|national|satellite|mini|scrimmage|competition|ssss|olympiad|cup|classic/i;

function parseWikiEvents(html) {
  const start = html.indexOf('id="mw-content-text"');
  const root = parseHtml(html.slice(start));
  const seq = [];
  (function walk(n) {
    for (const c of n.children) {
      if (typeof c === "string") continue;
      if (["h2", "h3", "h4", "ul"].includes(c.tag)) seq.push(c);
      else if (["div", "section"].includes(c.tag)) walk(c);
    }
  })(root);
  const out = [];
  let h2 = "",
    h3 = "";
  const handle = (ul, ctx) => {
    for (const li of ul.children) {
      if (!isEl(li, "li")) continue;
      const t = ownText(li);
      const sub = li.children.find((c) => isEl(c, "ul", "ol"));
      if (sub) {
        const items = sub.children.filter((x) => isEl(x, "li"));
        const fileLike = items.length && items.every((x) => ownText(x).length < 40 && links(x).length && !x.children.some((c) => isEl(c, "ul", "ol")));
        if (fileLike) out.push({ h2, h3, title: [...ctx, t].join(" · "), files: items.flatMap((x) => links(x).map((l) => ({ label: ownText(x) || l.label, href: l.href }))) });
        else handle(sub, [...ctx, t]);
      }
    }
  };
  for (const n of seq) {
    if (n.tag === "h2") (h2 = clean(text(n))), (h3 = "");
    else if (n.tag === "h3") h3 = clean(text(n));
    else if (n.tag === "ul") handle(n, []);
  }
  return out;
}

function wikiTests(html) {
  const rows = [];
  for (const e of parseWikiEvents(html)) {
    const slug = slugByName.get(e.h2.toLowerCase());
    if (!slug) continue;
    const title = e.title;
    if (/user[- ]submitted|'s test\b|practice test/i.test(title) || !TOURNAMENT_WORDS.test(title)) continue;
    if (/\(division b\)|\bdiv\.? ?b\b(?![-/ ]?c)/i.test(title) && !/\bc\b/i.test(title.replace(/\(division b\)/i, ""))) continue;
    const season = Number(title.match(/\b(19|20)\d{2}\b/)?.[0]);
    if (!season || season < MIN_SEASON) continue;
    const files = e.files
      .filter((f) => !/redlink=1/.test(f.href))
      .map((f) => [kindFromLabel(f.label, f.href), f.label, absWiki(f.href)]);
    if (!files.some((f) => f[0] === "test")) continue;
    const tournament = clean(title.replace(/\b(19|20)\d{2}\b/, "").replace(/\((division [bc/ ]+|div\.? ?[bc])\)/gi, "")).replace(/^[\s·-]+|[\s·-]+$/g, "");
    rows.push({
      id: `w-${hash(files[0][2])}`,
      event: slug,
      season,
      tournament,
      src: "wiki",
      topics: e.h3 ? e.h3.replace(/\s*\([^)]*\d{4}[^)]*\)\s*$/, "").replace(/^Division C:\s*/, "") : undefined,
      files: files.sort(byKind),
    });
  }
  return rows;
}
function kindFromLabel(label, href) {
  const l = label.toLowerCase();
  if (/key|solution|answers?$/.test(l)) return "key";
  if (/sheet|response/.test(l)) return "sheet";
  if (/image|picture|photo|station|slide/.test(l)) return "images";
  if (/^test|exam|packet|questions/.test(l)) return "test";
  return fileKind(decodeURIComponent(href.split("/").pop() ?? ""));
}

function parseFullSets(html) {
  const a = html.indexOf('id="Tournament-Released_Sets"');
  const b = html.indexOf('id="User-Submitted_Sets"');
  const seg = html.slice(a, b);
  const sets = [];
  let season = 0,
    div = "";
  for (const m of seg.matchAll(/<h4><span class="mw-headline" id="(\d{4})"|<b>(Division[^<]*)<\/b>|<a rel="nofollow" class="external text" href="([^"]+)">([^<]+)<\/a>/g)) {
    if (m[1]) season = Number(m[1]);
    else if (m[2]) div = m[2];
    else sets.push({ season, division: div, url: decode(m[3]), name: clean(m[4]) });
  }
  return sets;
}

/* ------------------------------ Google Drive ------------------------------ */

const CACHE = process.env.OFFICIAL_TESTS_CACHE;
if (CACHE) mkdirSync(CACHE, { recursive: true });
async function driveListing(id) {
  const cached = CACHE && existsSync(join(CACHE, `${id}.html`)) ? readFileSync(join(CACHE, `${id}.html`), "utf8") : null;
  let h = cached;
  if (h === null) {
    const r = await get(`https://drive.google.com/embeddedfolderview?id=${id}`);
    if (!r) return null;
    h = await r.text();
    if (CACHE) writeFileSync(join(CACHE, `${id}.html`), h);
  }
  const out = [];
  for (const m of h.matchAll(/<div class="flip-entry" id="entry-([^"]+)"[^>]*><div class="flip-entry-info"><a href="([^"]+)"[\s\S]*?<div class="flip-entry-title">([^<]*)<\/div>/g)) {
    const href = decode(m[2]);
    out.push({ id: m[1], folder: href.includes("/folders/"), name: clean(m[3]) });
  }
  return out;
}
const driveFile = (id) => `https://drive.google.com/file/d/${id}/view`;
const driveFolder = (id) => `https://drive.google.com/drive/folders/${id}`;
const isDivBOnly = (name) => /(^|[\s(])(div(ision)?\.?\s*)?b\)?\s*$/i.test(name.trim()) && !/\bc\b/i.test(name);

async function pool(items, n, fn) {
  const out = new Array(items.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: n }, async () => {
      while (i < items.length) {
        const k = i++;
        out[k] = await fn(items[k], k);
      }
    }),
  );
  return out;
}

/** Sub-folders that are parts of one test rather than separate tests. */
const PART_FOLDER = /exam|test|written|activity|image|photo|picture|station|part|key|answer|lab|practical|section|day|audio|video|resource|material|data|file|scan/i;
const divOf = (n) => {
  const base = n.replace(/\.[a-z0-9]+$/i, "");
  if (/(^|[^a-z])(div(ision)?[\s_-]*)?c([^a-z]|$)/i.test(base)) return "C";
  if (/(^|[^a-z])(div(ision)?[\s_-]*)?b([^a-z]|$)/i.test(base)) return "B";
  return "";
};
/** Flatten part folders (e.g. "Written Exam/") one level; image folders stay as links. */
async function expand(list, depth) {
  const out = [];
  for (const f of list ?? []) {
    if (f.folder && depth > 0 && !/image|photo|picture|station|slide/i.test(f.name)) {
      const inner = (await driveListing(f.id)) ?? [];
      out.push(...(await expand(inner, depth - 1)).map((g) => ({ ...g, path: `${f.name} / ${g.path ?? g.name}` })));
    } else out.push(f);
  }
  return out;
}

function tournamentOf(setName) {
  return clean(setName.replace(/^\d{4}(-\d{2,4})?\s+/, "").replace(/\s+(B\/C|B-C|C|B)$/i, ""));
}

async function setTests(sets) {
  const usable = sets.filter((s) => s.season >= MIN_SET_SEASON && /C/.test(s.division) && /drive\.google\.com\/drive\/folders\//.test(s.url));
  console.error(`Drive sets: ${usable.length}`);
  const rows = [];
  await pool(usable, 8, async (s) => {
    const id = s.url.match(/folders\/([A-Za-z0-9_-]+)/)[1];
    let top = await driveListing(id);
    if (!top) return console.error(`  ! ${s.name}`);
    if (!top.some((e) => slugOfFolder(e.name))) {
      const divc = top.find((e) => e.folder && /\b(div(ision)?\.?\s*c|c\s*div)/i.test(e.name));
      if (divc) top = (await driveListing(divc.id)) ?? [];
    }
    // Group by event: most sets have one folder per event, some keep files at the top level.
    const groups = new Map();
    for (const e of top) {
      const slug = slugOfFolder(e.name);
      if (!slug || isDivBOnly(e.name)) continue;
      if (!groups.has(slug)) groups.set(slug, []);
      groups.get(slug).push(e);
    }
    for (const [slug, entries] of groups) {
      // Each test: a name suffix (for collections of several tests) and its files.
      const tests = [{ suffix: "", page: entries.length === 1 && entries[0].folder ? entries[0].id : id, files: [] }];
      for (const e of entries) {
        if (!e.folder) {
          tests[0].files.push(e);
          continue;
        }
        const inside = (await driveListing(e.id)) ?? [];
        const subs = inside.filter((f) => f.folder);
        const parts = subs.filter((f) => PART_FOLDER.test(f.name));
        // A folder of folders named after schools or writers holds several separate tests.
        if (subs.length >= 2 && !inside.some((f) => !f.folder) && parts.length < subs.length) {
          for (const sub of subs) {
            const files = await expand(await driveListing(sub.id), 1);
            if (files.length) tests.push({ suffix: sub.name, page: sub.id, files });
          }
          continue;
        }
        tests[0].files.push(...(await expand(inside, 1)));
      }
      for (const t of tests) {
        let files = t.files;
        // Shared B/C folders: keep the Division C files when both are present.
        if (files.some((f) => divOf(f.name) === "C") && files.some((f) => divOf(f.name) === "B")) files = files.filter((f) => divOf(f.name) !== "B");
        if (!files.length) continue;
        const list = files.map((f) => [f.folder ? "images" : fileKind(f.path ?? f.name), f.path ?? f.name, f.folder ? driveFolder(f.id) : driveFile(f.id)]);
        rows.push({
          id: `d-${(t.suffix ? t.page : (files[0]?.id ?? t.page)).slice(0, 16)}`,
          event: slug,
          season: s.season,
          tournament: tournamentOf(s.name) + (t.suffix ? ` · ${t.suffix}` : ""),
          src: "set",
          page: driveFolder(t.page),
          files: list.sort(byKind),
        });
      }
    }
    console.error(`  ${s.season} ${s.name}`);
  });
  return rows;
}

/* ------------------------------ Test Exchange ------------------------------ */

async function exchangeTests() {
  const all = [];
  for (let page = 1; ; page++) {
    const r = await get("https://scioly.org/api/tests/list", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ filters: {}, page, sort: [] }) });
    if (!r) break;
    const j = await r.json();
    all.push(...j.tests);
    if (page * 50 >= j.total || !j.tests.length) break;
    await sleep(250);
  }
  console.error(`Test Exchange: ${all.length}`);
  return all
    .filter((t) => t.division.includes("C") && slugByName.has(t.event.toLowerCase()) && t.season >= MIN_SEASON)
    .map((t) => ({
      id: `x-${t.url_id}`,
      event: slugByName.get(t.event.toLowerCase()),
      season: t.season,
      tournament: clean(t.tournament || "Test Exchange"),
      src: "tx",
      page: `https://scioly.org/tests/${t.url_id}`,
      author: t.author && t.author !== "Unknown" ? clean(t.author) : undefined,
      topics: t.topics || undefined,
      rating: t.ratings?.count ? Math.round(t.ratings.overallQuality * 10) / 10 : undefined,
      ratings: t.ratings?.count || undefined,
      files: [],
    }));
}

/* ------------------------------ dedupe + write ------------------------------ */

const STOP = new Set(["invitational", "invite", "university", "of", "the", "science", "olympiad", "tournament", "at", "and", "in", "person", "c", "b", "div", "division", "so"]);
const ALIAS = { ut: "texas", utexas: "texas", austin: "texas", uchicago: "chicago", umich: "michigan", soaps: "penn", psu: "penn", mit: "mit", gt: "georgia", gatech: "georgia", ucb: "berkeley", bearso: "berkeley", wash: "washington", wustl: "washington", cwru: "case", puso: "princeton", ggso: "golden", uga: "georgia" };
const tokens = (s) =>
  new Set(
    s
      .toLowerCase()
      .replace(/[^a-z0-9 ]/g, " ")
      .split(/\s+/)
      .filter((w) => w && !STOP.has(w) && !/^\d+$/.test(w))
      .map((w) => ALIAS[w] ?? w),
  );
const overlap = (a, b) => {
  const A = tokens(a),
    B = tokens(b);
  if (!A.size || !B.size) return 0;
  let n = 0;
  for (const w of A) if (B.has(w)) n++;
  return n / Math.min(A.size, B.size);
};

const html = await (await get(WIKI))?.text();
if (!html) throw new Error("wiki archive unavailable");
const [fromSets, fromExchange] = await Promise.all([setTests(parseFullSets(html)), exchangeTests()]);
const fromWiki = wikiTests(html);
// Keep a set or archive entry only when it has a test or a key to work from.
const direct = [...fromSets, ...fromWiki].filter((t) => t.files.some((f) => f[0] === "test" || f[0] === "key"));
// A Test Exchange entry that duplicates a directly downloadable one adds only its page link.
const kept = [];
for (const t of fromExchange) {
  const dup = direct.find((d) => d.event === t.event && d.season === t.season && overlap(d.tournament, t.tournament) >= 0.6);
  if (dup) dup.exchange = t.page;
  else kept.push(t);
}
const seen = new Set();
const all = [...direct, ...kept]
  .filter((t) => (seen.has(t.id) ? false : seen.add(t.id)))
  .sort((a, b) => a.event.localeCompare(b.event) || b.season - a.season || a.tournament.localeCompare(b.tournament));
console.error(`sets ${fromSets.length}, wiki ${fromWiki.length}, exchange ${kept.length} (+${fromExchange.length - kept.length} merged) = ${all.length}`);

// Compact encoding: Drive and wiki URLs are rebuilt from short forms at runtime.
const shortUrl = (u) =>
  u
    .replace(/^https:\/\/drive\.google\.com\/file\/d\/([^/]+)\/view$/, "d:$1")
    .replace(/^https:\/\/drive\.google\.com\/drive\/folders\/([^/?]+)$/, "f:$1")
    .replace(/^https:\/\/scioly\.org\/w\/images\//, "w:")
    .replace(/^https:\/\/scioly\.org\/tests\//, "x:");
const rows = all.map((t) => {
  const r = { i: t.id, e: t.event, y: t.season, t: t.tournament, s: t.src };
  if (t.page) r.p = shortUrl(t.page);
  if (t.exchange) r.x = shortUrl(t.exchange);
  if (t.author) r.a = t.author;
  if (t.topics) r.o = t.topics;
  if (t.rating !== undefined) (r.r = t.rating), (r.n = t.ratings);
  if (t.files.length) r.f = t.files.map(([k, n, u]) => [k, n, shortUrl(u)]);
  return r;
});

const banner = `// AUTO-GENERATED by scripts/sync-official-tests.mjs on ${new Date().toISOString().slice(0, 10)}. Do not edit by hand.
// Sources: tournament-released sets and the wiki archive on the Scioly.org Test Exchange, and scioly.org/tests.
// Files stay with their publishers; this is an index of links.
`;
writeFileSync(
  OUT,
  `${banner}
/** Compact rows; see official-tests.ts for the decoded shape. */
export interface RawOfficialTest {
  /** id */ i: string;
  /** event slug */ e: string;
  /** season (competition year) */ y: number;
  /** tournament */ t: string;
  /** source: set (tournament-released full set), wiki (archive), tx (Test Exchange) */ s: "set" | "wiki" | "tx";
  /** folder or Test Exchange page */ p?: string;
  /** Test Exchange page for a test also listed there */ x?: string;
  /** author */ a?: string;
  /** topics */ o?: string;
  /** rating (1–5) and count */ r?: number;
  n?: number;
  /** files: [kind, name, url] */ f?: [kind: "test" | "key" | "sheet" | "images" | "other", name: string, url: string][];
}

export const SYNCED_ON = "${new Date().toISOString().slice(0, 10)}";

export const RAW_OFFICIAL_TESTS: RawOfficialTest[] = ${JSON.stringify(rows)};
`,
);
console.error(`wrote ${OUT} (${rows.length} tests)`);
