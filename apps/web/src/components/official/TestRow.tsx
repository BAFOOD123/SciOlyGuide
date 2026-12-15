import Link from "next/link";
import { KIND_LABEL, RELEVANCE_LABEL, SOURCE_LABEL, hasKey, seasonLabel, type FileKind, type OfficialTest, type Relevance } from "@/lib/official-tests-shared";

const REL_STYLE: Record<Relevance, string> = {
  season: "bg-brand-600 text-white",
  topics: "bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300",
  overlap: "bg-black/[0.05] text-zinc-700 dark:bg-white/[0.08] dark:text-zinc-300",
  recent: "bg-black/[0.05] text-zinc-700 dark:bg-white/[0.08] dark:text-zinc-300",
  older: "text-zinc-500 ring-1 ring-inset ring-black/[0.1] dark:text-zinc-400 dark:ring-white/[0.15]",
};

export function RelevanceChip({ r }: { r: Relevance }) {
  return <span className={`chip ${REL_STYLE[r]}`}>{RELEVANCE_LABEL[r]}</span>;
}

/** The kinds of file a test comes with, in a fixed order ("Test · Key · Answer sheet"). */
export function fileSummary(t: OfficialTest): string {
  const kinds = new Set<FileKind>(t.files.map((f) => f.kind));
  return (["test", "key", "sheet", "images"] as const)
    .filter((k) => kinds.has(k))
    .map((k) => KIND_LABEL[k])
    .join(" · ");
}

/** Grouped-list container for TestRow (one rounded group, hairlines between rows). */
export const TEST_LIST = "card divide-y divide-black/[0.06] overflow-hidden dark:divide-white/[0.07]";

/** One test in a list: links to its page, where it can be taken on a timer. */
export function TestRow({ test, eventName, graded, best }: { test: OfficialTest; eventName?: string; graded?: boolean; best?: { score: number; max: number } }) {
  const files = fileSummary(test);
  return (
    <li>
      <Link href={`/tests/${test.id}`} className="group flex flex-wrap items-center gap-x-4 gap-y-1.5 px-4 py-3 transition-colors hover:bg-zinc-50 sm:flex-nowrap dark:hover:bg-white/[0.04]">
        <span className="w-16 shrink-0 text-sm tabular-nums text-zinc-500" title={`Season ${test.season}`}>
          {seasonLabel(test.season)}
        </span>
        <span className="min-w-0 flex-1 basis-56">
          <span className="block font-medium leading-snug">
            {eventName ? `${eventName} · ` : ""}
            {test.tournament}
          </span>
          <span className="mt-0.5 block truncate text-xs text-zinc-500">
            {test.source === "tx" ? (test.author ? `by ${test.author} · ` : "") + SOURCE_LABEL.tx : `${files || "Files"} · ${SOURCE_LABEL[test.source]}`}
            {test.rating ? ` · ★ ${test.rating.toFixed(1)}` : ""}
          </span>
        </span>
        <span className="flex shrink-0 flex-wrap items-center gap-1.5 text-[11px]">
          {best && (
            <span className="chip bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900" title="Your best score">
              {Math.round((100 * best.score) / best.max)}%
            </span>
          )}
          {graded && <span className="chip bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300">Auto-graded</span>}
          <RelevanceChip r={test.relevance} />
          {hasKey(test) ? <span className="chip text-zinc-500 dark:text-zinc-400">Key</span> : null}
          <svg viewBox="0 0 8 14" className="ml-1 h-3 w-2 text-zinc-300 dark:text-zinc-600" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="m1.5 1.5 5 5.5-5 5.5" />
          </svg>
        </span>
      </Link>
    </li>
  );
}
