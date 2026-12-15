import Link from "next/link";
import type { Catalog, EventStats } from "@sciolyguide/qbank";
import { EventProgress } from "@/components/practice/EventProgress";
import { BUILD_BLOCK, EVENT_SOURCE, type DivCEvent } from "@/lib/events";
import type { GuideToc } from "@/lib/guides.generated";
import type { ToolLink } from "@/lib/event-tools";

/**
 * The home page for one event: practice modes, event-specific tools, progress
 * and the study guide. Build events (block 7) have no written test, so their
 * hub is the guide itself: rules, scoring and design notes, shown inline.
 * Pure presentation (the app and the demo pass data in).
 */
export function EventHub({
  event,
  catalog,
  stats,
  guide,
  tools,
  mine,
  addControl,
  official,
  reviewDue,
}: {
  event: DivCEvent;
  catalog: Catalog | undefined;
  stats: EventStats | null;
  guide: { summary: string; toc: GuideToc[]; html?: string } | undefined;
  tools: ToolLink[];
  mine: boolean;
  /** Add-to-my-events control (a form in the app, a button in the demo). */
  addControl?: React.ReactNode;
  /** Official invitational tests section (EventOfficialTests). */
  official?: React.ReactNode;
  /** Questions due for spaced review (undefined hides the card). */
  reviewDue?: number;
}) {
  const base = `/events/${event.slug}`;
  const topics = catalog?.topics.length ?? 0;
  const gens = catalog?.generators ?? 0;
  const groups = catalog ? [...new Set(catalog.topics.map((t) => t.group).filter(Boolean))] : [];
  /** Build events without a written test: show the guide in full instead of practice. */
  const infoOnly = !catalog && event.block === BUILD_BLOCK && !!guide?.html;

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <nav className="text-sm text-zinc-500" aria-label="Breadcrumb">
        <Link href="/events" className="hover:underline">
          Events
        </Link>{" "}
        / <span className="text-zinc-800 dark:text-zinc-200">{event.name}</span>
      </nav>

      <header className="space-y-3">
        <p className="eyebrow">
          {event.category} · {event.block === BUILD_BLOCK ? "Build event" : `Block ${event.block}`}
          {event.build && event.block !== BUILD_BLOCK ? " · Build + test" : ""}
        </p>
        <h1 className="text-3xl font-semibold tracking-tight [text-wrap:balance] sm:text-4xl">{event.name}</h1>
        {guide?.summary && <p className="max-w-3xl text-lg text-zinc-700 dark:text-zinc-300">{guide.summary}</p>}
        <blockquote className="max-w-3xl border-l-2 border-zinc-300 pl-3 text-sm text-zinc-600 dark:border-zinc-700 dark:text-zinc-400">
          “{event.description}”{" "}
          <a className="whitespace-nowrap text-xs underline" href={EVENT_SOURCE.url} target="_blank" rel="noreferrer">
            {EVENT_SOURCE.label}
          </a>
        </blockquote>
        <div className="flex flex-wrap gap-2 pt-1">
          {guide && !infoOnly && (
            <Link href={`${base}/guide`} className="btn btn-secondary">
              Study guide
            </Link>
          )}
          <a className="btn btn-secondary" href={event.officialUrl} target="_blank" rel="noreferrer">
            Official rules ↗
          </a>
          {!mine && addControl}
        </div>
      </header>

      {catalog && (
        <section aria-labelledby="practice-h" className="space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="practice-h" className="text-xl font-semibold">
              Practice
            </h2>
            <p className="text-sm text-zinc-500">
              {catalog.total} questions{gens ? ` + ${gens} worked-problem generators` : ""} · {topics} topics
              {groups.length > 1 ? ` in ${groups.length} areas` : ""}
            </p>
          </div>
          <div className={`grid gap-3 sm:grid-cols-2 ${reviewDue !== undefined ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
            <Link href={`${base}/practice`} className="card card-hover group flex flex-col gap-1.5 p-5">
              <Glyph name="target" />
              <span className="font-semibold">Practice by topic</span>
              <span className="text-sm text-zinc-600 dark:text-zinc-400">Pick topics and level. Answer and explanation after every question.</span>
            </Link>
            <Link href={`${base}/practice?mode=test`} className="card card-hover group flex flex-col gap-1.5 p-5">
              <Glyph name="clock" />
              <span className="font-semibold">Timed test</span>
              <span className="text-sm text-zinc-600 dark:text-zinc-400">Tournament conditions with a clock, flags and a graded review. Shareable code.</span>
            </Link>
            <Link href={`${base}/practice?mode=unlimited`} className="card card-hover group flex flex-col gap-1.5 p-5">
              <Glyph name="repeat" />
              <span className="font-semibold">Unlimited</span>
              <span className="text-sm text-zinc-600 dark:text-zinc-400">Keep drilling. No repeats until you&apos;ve seen the whole bank.</span>
            </Link>
            {reviewDue !== undefined && (
              <Link href={`${base}/review`} className="card card-hover group flex flex-col gap-1.5 p-5">
                <span className="flex items-start justify-between">
                  <Glyph name="stack" />
                  {reviewDue > 0 && <span className="chip bg-brand-600 tabular-nums text-white">{reviewDue} due</span>}
                </span>
                <span className="font-semibold">Spaced review</span>
                <span className="text-sm text-zinc-600 dark:text-zinc-400">
                  {reviewDue > 0
                    ? "Questions you've answered, brought back just as you're likely to forget them."
                    : "Nothing due. Questions you answer come back after 1, 3, 7, 16 and 35 days."}
                </span>
              </Link>
            )}
          </div>
        </section>
      )}

      {tools.length > 0 && (
        <section aria-labelledby="tools-h" className="space-y-3">
          <h2 id="tools-h" className="text-xl font-semibold">
            Event tools
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {tools.map((t) => (
              <Link key={t.id} href={t.href} className="card card-hover group flex items-center gap-4 p-4">
                {t.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={t.image} alt="" className="size-16 shrink-0 rounded-lg border border-black/[0.06] bg-white object-contain dark:border-white/[0.08]" />
                ) : t.glyph ? (
                  <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-brand-600/10 dark:bg-brand-400/15">
                    <Glyph name={t.glyph} className="" />
                  </span>
                ) : null}
                <span className="min-w-0">
                  <span className="flex items-center gap-2">
                    <span className="font-semibold">{t.title}</span>
                    {t.badge && <span className="chip bg-black/[0.05] text-zinc-600 dark:bg-white/[0.08] dark:text-zinc-300">{t.badge}</span>}
                  </span>
                  <span className="mt-0.5 block text-sm text-zinc-600 dark:text-zinc-400">{t.description}</span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {official}

      {catalog && stats && <EventProgress stats={stats} practiceHref={`${base}/practice`} mistakesHref={`${base}/mistakes`} />}

      {infoOnly && guide?.html ? (
        <div className="gap-8 lg:flex">
          {guide.toc.length > 1 && (
            <nav aria-label="Contents" className="mb-6 shrink-0 lg:sticky lg:top-6 lg:mb-0 lg:max-h-[calc(100vh-3rem)] lg:w-56 lg:self-start lg:overflow-auto">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">On this page</p>
              <ul className="space-y-1 text-sm">
                {guide.toc.map((t) => (
                  <li key={t.id}>
                    <a href={`#${t.id}`} className="block rounded px-2 py-1 text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100">
                      {t.text}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          )}
          <article className="guide-prose min-w-0 flex-1" dangerouslySetInnerHTML={{ __html: guide.html }} />
        </div>
      ) : (
        guide &&
        guide.toc.length > 0 && (
          <section aria-labelledby="guide-h" className="card p-5">
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="guide-h" className="text-lg font-semibold">
                Study guide
              </h2>
              <Link href={`${base}/guide`} className="btn-link text-sm">
                Read it all ›
              </Link>
            </div>
            <ol className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2 lg:grid-cols-3">
              {guide.toc.map((t, i) => (
                <li key={t.id}>
                  <Link href={`${base}/guide#${t.id}`} className="flex gap-2 rounded px-1.5 py-1 text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800">
                    <span className="w-5 shrink-0 text-right tabular-nums text-zinc-400">{i + 1}</span>
                    {t.text}
                  </Link>
                </li>
              ))}
            </ol>
          </section>
        )
      )}
    </div>
  );
}

const GLYPHS = {
  target: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-4.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Zm0-3.75a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Z",
  clock: "M12 21a8.25 8.25 0 1 0 0-16.5A8.25 8.25 0 0 0 12 21Zm0-12.75V12.75l3 1.5M9.75 2.25h4.5",
  repeat: "M16.5 4.5 19.5 7.5l-3 3M19.5 7.5h-12a3 3 0 0 0-3 3v1.5M7.5 19.5l-3-3 3-3M4.5 16.5h12a3 3 0 0 0 3-3V12",
  stack: "M6.75 7.5h10.5M8.25 4.5h7.5M5.25 10.5h13.5a1.5 1.5 0 0 1 1.5 1.5v6.75a1.5 1.5 0 0 1-1.5 1.5H5.25a1.5 1.5 0 0 1-1.5-1.5V12a1.5 1.5 0 0 1 1.5-1.5Z",
  flask: "M9.75 3h4.5M10.5 3v6.2L5.1 18.3A1.8 1.8 0 0 0 6.6 21h10.8a1.8 1.8 0 0 0 1.5-2.7L13.5 9.2V3M7.5 15h9",
  grid: "M4.5 4.5h15v15h-15zM4.5 12h15M12 4.5v15",
  helix: "M7.5 3c0 4.5 9 4.5 9 9s-9 4.5-9 9M16.5 3c0 4.5-9 4.5-9 9s9 4.5 9 9M9 6h6M9 18h6M8.25 12h7.5",
  resistor: "M2.25 12h3l1.5-3 3 6 3-6 3 6 1.5-3h3",
} as const;

/** Thin line glyph in the accent colour (in place of emoji). */
export function Glyph({ name, className = "mb-1" }: { name: keyof typeof GLYPHS; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} size-6 text-brand-600 dark:text-brand-400`} fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={GLYPHS[name]} />
    </svg>
  );
}
