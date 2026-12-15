import Link from "next/link";
import type { OfficialTest } from "@/lib/official-tests-shared";
import { TEST_LIST, TestRow } from "./TestRow";

/**
 * Event hub section: the best-matching real invitational tests for this event,
 * with a link to the full, filterable list. Pure presentation.
 */
export function EventOfficialTests({
  event,
  tests,
  total,
  matching,
  topic,
  graded,
  best,
}: {
  event: { slug: string; name: string };
  /** The first few, best match first. */
  tests: OfficialTest[];
  total: number;
  /** How many match this season's topic (or are from this season). */
  matching: number;
  /** This season's topic for rotating events ("Earth's fresh waters"). */
  topic?: string;
  graded: ReadonlySet<string>;
  best: Record<string, { score: number; max: number }>;
}) {
  if (!total) return null;
  return (
    <section aria-labelledby="official-h" className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="official-h" className="text-xl font-semibold">
          Official invitational tests
        </h2>
        <Link href={`/tests?event=${event.slug}`} className="btn-link text-sm">
          All {total} tests ›
        </Link>
      </div>
      <p className="max-w-3xl text-sm text-zinc-600 dark:text-zinc-400">
        Full-length tests written for real invitationals, with their official keys. Take one on a timer
        {graded.size ? ", on an auto-graded answer sheet where marked," : ""} and log your score.
        {topic ? (
          <>
            {" "}
            This season&apos;s topic is <strong className="font-medium text-zinc-800 dark:text-zinc-200">{topic}</strong>{matching ? `; ${matching} of these cover it.` : ". No released test covers it yet, so these overlap in part."}
          </>
        ) : null}
      </p>
      <ul className={TEST_LIST}>
        {tests.map((t) => (
          <TestRow key={t.id} test={t} graded={graded.has(t.id)} best={best[t.id]} />
        ))}
      </ul>
    </section>
  );
}
