import Link from "next/link";
import { KIND_LABEL, RELEVANCE_LABEL, SOURCE_LABEL, hasKey, seasonLabel, type FileKind, type OfficialTest, type Relevance } from "@/lib/official-tests-shared";

const REL_STYLE: Record<Relevance, string> = {
  season: "bg-brand-100 text-brand-800 dark:bg-brand-900/60 dark:text-brand-200",
  topics: "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200",
  overlap: "bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-200",
  recent: "bg-sky-50 text-sky-800 dark:bg-sky-950/40 dark:text-sky-200",
  older: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400",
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

/** One test in a list: links to its page, where it can be taken on a timer. */
export function TestRow({ test, eventName, graded, best }: { test: OfficialTest; eventName?: string; graded?: boolean; best?: { score: number; max: number } }) {
  const files = fileSummary(test);
  return (
    <li>
      <Link href={`/tests/${test.id}`} className="card group flex flex-wrap items-center gap-x-4 gap-y-1.5 p-3.5 transition hover:border-brand-400 hover:shadow sm:flex-nowrap">
        <span className="w-16 shrink-0 text-sm tabular-nums text-zinc-500" title={`Season ${test.season}`}>
          {seasonLabel(test.season)}
        </span>
        <span className="min-w-0 flex-1 basis-56">
          <span className="block font-medium leading-snug group-hover:text-brand-700 dark:group-hover:text-brand-300">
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
          {graded && <span className="chip bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-200">Auto-graded</span>}
          <RelevanceChip r={test.relevance} />
          {hasKey(test) ? <span className="chip bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">Key</span> : null}
        </span>
      </Link>
    </li>
  );
}
