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
        <p className="text-sm font-medium text-brand-700 dark:text-brand-300">
          {event.category} · {event.block === BUILD_BLOCK ? "Build event" : `Block ${event.block}`}
          {event.build && event.block !== BUILD_BLOCK ? " · Build + test" : ""}
        </p>
        <h1 className="text-3xl font-bold tracking-tight [text-wrap:balance] sm:text-4xl">{event.name}</h1>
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
          <div className="grid gap-3 sm:grid-cols-3">
            <Link href={`${base}/practice`} className="card group flex flex-col gap-1.5 p-5 transition hover:border-brand-400 hover:shadow">
              <span className="text-2xl" aria-hidden>
                🎯
              </span>
              <span className="font-semibold group-hover:text-brand-700 dark:group-hover:text-brand-300">Practice by topic</span>
              <span className="text-sm text-zinc-600 dark:text-zinc-400">Pick topics and level. Answer and explanation after every question.</span>
            </Link>
            <Link href={`${base}/practice?mode=test`} className="card group flex flex-col gap-1.5 p-5 transition hover:border-brand-400 hover:shadow">
              <span className="text-2xl" aria-hidden>
                ⏱️
              </span>
              <span className="font-semibold group-hover:text-brand-700 dark:group-hover:text-brand-300">Timed test</span>
              <span className="text-sm text-zinc-600 dark:text-zinc-400">Tournament conditions with a clock, flags and a graded review. Shareable code.</span>
            </Link>
            <Link href={`${base}/practice?mode=unlimited`} className="card group flex flex-col gap-1.5 p-5 transition hover:border-brand-400 hover:shadow">
              <span className="text-2xl" aria-hidden>
                ♾️
              </span>
              <span className="font-semibold group-hover:text-brand-700 dark:group-hover:text-brand-300">Unlimited</span>
              <span className="text-sm text-zinc-600 dark:text-zinc-400">Keep drilling. No repeats until you&apos;ve seen the whole bank.</span>
            </Link>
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
              <Link key={t.id} href={t.href} className="card group flex items-center gap-4 p-4 transition hover:border-brand-400 hover:shadow">
                {t.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={t.image} alt="" className="size-16 shrink-0 rounded-lg border border-zinc-200 bg-white object-contain dark:border-zinc-800" />
                )}
                <span className="min-w-0">
                  <span className="flex items-center gap-2">
                    <span className="font-semibold group-hover:text-brand-700 dark:group-hover:text-brand-300">{t.title}</span>
                    {t.badge && <span className="chip bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">{t.badge}</span>}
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
              <Link href={`${base}/guide`} className="text-sm font-medium text-brand-700 hover:underline dark:text-brand-300">
                Read it all →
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
