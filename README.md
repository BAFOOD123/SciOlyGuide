# SciOlyGuide

A **free** Science Olympiad study app for **Division C** students (2026–27 season). Every one of the
**23 events** has a researched study guide, a practice question bank, timed tests and tools built
around how that event is actually scored. Codebusters and Rocks and Minerals add deep, event-specific
workspaces on top of that.

By the numbers: **23 events**, **2,000+ authored and checked questions**, **200+ worked-problem
generators**, **11 Codebusters cipher types**, and **129 Rocks and Minerals specimens** with real
photos.

## Home: choose your events

Students pick the events they compete in from all 23 Division C events, grouped by the official 2027
categories with Science Olympiad's own short descriptions. If two chosen events share a 2027 national
conflict block, the home page warns that one student can't compete in both. The dashboard tracks a
daily goal, an activity heatmap, a streak, a "focus" list of your weakest topics, recent sessions and
any team assignments. Until a new student is set up, a short checklist walks them through choosing
events, answering their first questions and joining a team.

## Teams

Anyone can start a team and share its six-character join code. The team page has three tabs:

- **Overview** — test assignments (everyone gets the same seeded questions) with due dates and
  results, and a weekly leaderboard.
- **Stats** — for captains and coaches, every member's numbers: questions and accuracy this week and
  all time, streak, real-invitational scores, a 14-day activity sparkline and, per member, accuracy by
  event and their weakest topics. **Event coverage** shows who has each of the 23 events, the team's
  combined accuracy in it, events nobody has yet and conflict-block clashes. **Export CSV** downloads
  it all (text cells are guarded against spreadsheet formula injection). Members see team totals and
  their own stats only.
- **Roster** — roles (captain, coach, member); the captain can promote coaches and remove members.

## Admin

Admins get an **Admin** link in the nav and a `/admin` dashboard (everyone else gets a 404): site
totals, 30-day activity, sign-ups, every account (search, filter, sort, per-user detail, CSV export,
make/remove admin, reset password, delete), every team (with a link to its stats tab, which admins can
open without joining) and the queue of "report a problem" question reports.

Ways to make an admin:

```bash
# Create an admin account (random password, printed once) or promote an existing user:
npm run admin -w @sciolyguide/web -- <username> [--name "Display Name"] [--password <pw>] [--reset]
```

or set `ADMIN_USERNAMES=alice,bob` in the environment (those usernames are always admins). There is no
email on accounts, so admins reset forgotten passwords; everyone can change their own under
**Settings → Password**.

## The question bank (every event)

- **21 event banks** (`packages/qbank/src/banks`) with **2,300+ original, hand-checked questions** and
  **200+ seeded generators** that produce unlimited fresh worked problems (numeric answers graded with
  a tolerance, figures and tables included). Nothing is scraped — every question is authored or
  generated, with an explanation on each one.
- **Three levels** (Regional / State / National) and **three formats** (multiple choice, free response,
  mixed). Pick topics and level, or let it build a balanced set.
- **Practice** (answer-and-explanation after every question), **timed tests** under tournament
  conditions with a shareable code, and **unlimited** drilling with no repeats until the bank is
  exhausted.
- **Mistakes** auto-collect every question whose latest answer was wrong and clear as you re-learn
  them; **bookmarks** (press B) keep questions to revisit. Both can be practiced as a set.
- **Spaced review** on every event (`/events/<slug>/review`): a Leitner schedule over your own answer
  history brings a question back at once after a miss and 1, 3, 7, 16 and 35 days after each correct
  answer (answering early doesn't promote it). Due counts show on the event page and the dashboard.
  The scheduler is `reviewStates` / `dueForReview` in `packages/qbank/src/stats.ts`.
- **Study guides** for all 23 events (`content/guides`, rendered to `apps/web/src/lib/guides.generated.ts`
  at build time), with worked examples, diagrams and a table of contents.
- **Build events** (Boomilever, Hovercraft, Electric Vehicle, Wright Stuff, Ping-Pong Parachute,
  Mission Possible, Engineering CAD) are info pages: the full study guide, rules summary and links,
  with no quizzes, since they're scored on a device you build.
- **Event tools built around each event's skill** (`apps/web/src/lib/event-tools.ts`, drills in
  `src/lib/drills` with tests in `test/drills.test.ts`):
  - **Anatomy and Physiology**: labeled-diagram drills (respiratory, digestive, immune).
  - **Forensics**: an unknown-powder lab. Run water, iodine, HCl, Benedict's, flame, NaOH, pH and
    heat tests on one of the 15 powders, then name it; a wrong guess shows which result rules it out.
    The full results chart is one tap away.
  - **Disease Detectives**: outbreak 2×2 tables. Pick the vehicle from a food-specific attack-rate
    table (always internally consistent) and compute attack rates, relative risk and odds ratio.
  - **Designer Genes**: transcription and translation from the coding strand or either orientation of
    the template, plus silent / missense / nonsense / frameshift classification, with a codon table.
  - **Circuit Lab**: 4- and 5-band resistor color codes (value and tolerance; 4k7-style input works).

## Official practice tests

`/tests` indexes **1,667 real tournament tests** — invitationals, regionals, states and the Captains
Summer Exchange — from tournament-released sets and the wiki archive on the Scioly.org Test Exchange,
plus Test Exchange listings. **1,244 of them open right in the app**: a built-in reader renders PDFs
(PDF.js, with selectable text, zoom and page tracking), Word files (docx-preview) and images, so you
never leave the site to read a test or its key. Files come through a same-origin pass-through
(`/api/files/...`, streamed, cached at the edge, and limited to files in the index), with the
publisher's direct link as a fallback. Test Exchange listings need a Scioly.org login, so they're
hidden from the list unless you tick "Include Test Exchange listings".

- Each test is tagged against this season's topic for rotating events (for example Dynamic Planet's
  fresh waters, Remote Sensing's climate change processes), so the ones that match come first. Filter
  by event, season, source, "has a key", topic match or auto-graded.
- **Take any test timed**: the packet on one side, a clock on top; when time is up the key unlocks and
  you log your score. Scores show on the test and event pages.
- **Auto-graded answer sheets** for tests whose official key has been transcribed
  (`apps/web/src/lib/official-keys`, one file per test in the compact format `parseKey` reads). Multiple
  choice, select-all, true/false, numbers (with the key's tolerance or range) and short answers are
  graded on hand-in; written answers are marked by you against the key's rubric, and a typed answer
  the checker missed can be credited with "Count it". The server re-grades from the stored key before
  saving. Currently: Camas 2023 Anatomy & Physiology, SOAPS 2023 Dynamic Planet, GGSO 2023 Remote
  Sensing, MIT 2026 and Gunn CSE Astronomy, Northview 2024 Disease Detectives and Northview 2026
  Forensics (Part 1).
- `node scripts/sync-official-tests.mjs` rebuilds the index (`official-tests.generated.ts`). Set
  `OFFICIAL_TESTS_CACHE` to a folder to cache Drive listings between runs.

## What's in Rocks and Minerals

- **129 specimens** of the official 2027 National list (the first 92 numbered as on the Ward's kit).
  Each has hardness, specific gravity, streak, luster, color, crystal system, cleavage/fracture,
  special tests, formation, uses and an ID tip (`packages/rocks-minerals`).
- **Question generators** for 21 skills: identifying specimens from their properties (every distractor
  ruled out by at least one clue), hardness, streak, luster, cleavage, crystal system, formulas, ores,
  special tests, ordering by hardness, rock classification, igneous texture and composition,
  intrusive/extrusive pairs, parent rocks, metamorphic grade, depositional energy, plus hand-written
  geology concept questions.
- **Photo ID**, like scioly.rocks: real specimen photos from Wikimedia Commons, several per specimen so
  you learn the variety, not one picture. Type the name or choose from look-alikes, with three hints
  (category, key property, first letter) and a follow-up property question, like a tournament station.
  Weak specimens come up more often, mix-ups are tracked, and photo files have hashed names so the
  answer can't be read from the URL.
- **Specimen sheets** with photos (each credited to its author and license — see the
  [credits page](apps/web/src/app/rocks-and-minerals/credits)) and a Wikipedia summary, **practice
  sets**, **station tests** (timed one-way rotation or untimed), **Leitner flashcards** (1/3/7/21 days),
  a **specimen gallery** and **reference tables** (Mohs, igneous texture × composition, sedimentary and
  metamorphic classification, Bowen's series, Wentworth grain-size scale).

## What's in Codebusters

- **All 11 Division C cipher types for 2026–27**, generated fresh every time: Aristocrat
  (random/K1/K2/K3 + keyword questions), Patristocrat, Xenocrypt (Spanish, with Ñ), Baconian,
  Fractionated Morse, Cryptarithm, Porta, Complete Columnar, Nihilist, Checkerboard, and Homophonic.
  The 2027 removals (Hill, Affine, Atbash, Caesar) are not included.
- **Solving workspace.** Type a letter once and it fills everywhere, with conflict flagging and
  match highlighting. Assist tools: frequency table, plain→cipher alphabet, Baconian A/B sorter,
  trigraph notes with live Morse decode, Polybius and Homophonic table builders, column arranger,
  cryptarithm digit tracker. **Paper mode** leaves only the resource-sheet references.
- **Tournament scoring** (two free errors, then −100 each; timed-question and special bonuses), a
  **timed question** mode, and **50-minute mock tests** (Regional or State mix) that autosave,
  auto-submit and show a full review. Constants live in `packages/codebusters/src/scoring.ts`.

## Layout

```
apps/web/                  Next.js 16 app (App Router, Tailwind 4, Drizzle + libSQL/SQLite)
packages/qbank/            Universal question-bank engine: authored banks, seeded generators,
                           quiz/scoring/stats, shareable tests (+ tests)
packages/codebusters/      Pure-TS cipher engine: seeded generators, graders, scoring, guides (+ tests)
packages/rocks-minerals/   Specimen data, seeded question generators, station tests, reference tables (+ tests)
packages/schema/           Shared event/question types
content/guides/            Per-event study guides (Markdown + figures) compiled at build time
content/seasons/2027/      Event registry for the season
docs/DESIGN.md             Overall framework design
```

Questions and puzzles are generated deterministically from a seed. The browser never receives the
answer to a generated item: the server regenerates it from the stored seed to grade it.

## Develop

Requires Node ≥ 22.18.

```bash
npm install
npm run check                   # typecheck + registry validation + engine tests
npm run dev -w @sciolyguide/web # migrates local.db, then http://localhost:3000
```

## Demo build

`npm run demo:build -w @sciolyguide/web` bundles the real app components — the event hubs, the universal
practice engine, Codebusters, Rocks and Minerals and the official test library — into a single
self-contained HTML file (`apps/web/demo/dist/sciolyguide-demo.html`). It has no server and no accounts;
progress is kept in the browser. It's useful for showing the app without hosting it.

## Deploy (free)

The app is a standard Next.js server app with a libSQL database, so it runs on Vercel's free tier
with a free [Turso](https://turso.tech) database.

1. On [Vercel](https://vercel.com): **Add New → Project**, import this repo, and set
   **Root Directory = `apps/web`** and **Build Command = `npm run build:vercel`** (framework
   Next.js, Node 22 or newer; the install runs at the repo root so the workspace packages resolve).
2. Add an admin account through environment variables. Run
   `npm run admin -w @sciolyguide/web -- --hash` (add `--password <pw>` to choose one); it prints a
   password and its hash. Set `ADMIN_BOOTSTRAP` = `admin:<hash>` (the hash, never the password) and
   optionally `ADMIN_BOOTSTRAP_NAME`. Then deploy.
3. With no database configured the site runs in **preview mode**: a SQLite file in `/tmp`, a banner
   across the top, and data that resets whenever Vercel restarts the server. It's fine for a look,
   not for a team.
4. For permanent data, add **Turso** from the project's **Storage** tab (it sets
   `TURSO_DATABASE_URL` / `TURSO_AUTH_TOKEN`) or set `DATABASE_URL` / `DATABASE_AUTH_TOKEN`
   yourself, and redeploy. `build:vercel` applies migrations and creates the bootstrap admin on every
   deploy, so there is no manual step.

Without Vercel's build step, apply migrations and create the admin from your machine instead:

```bash
export DATABASE_URL=libsql://<db>-<org>.turso.io DATABASE_AUTH_TOKEN=<token>
npm run db:migrate -w @sciolyguide/web
npm run admin -w @sciolyguide/web -- <your-username> --name "<Your Name>"
```

`ADMIN_USERNAMES` (comma-separated) also grants admin to existing accounts. Session cookies are
`Secure` in production, so serve it over HTTPS (Vercel does).

Official rules are at [soinc.org](https://www.soinc.org). This project is not affiliated with
Science Olympiad, Inc. or Scioly.org.
