"use client";

import Link from "next/link";
import { useRef } from "react";
import { filterToQuery, SOURCE_LABEL, type OfficialTest, type TestFilter } from "@/lib/official-tests-shared";
import { TEST_LIST, TestRow } from "./TestRow";

export interface LibraryEvent {
  slug: string;
  name: string;
  count: number;
}

/**
 * The official test library: filters, results and pages. The app renders the
 * filtered page on the server (a plain GET form); the demo passes `onFilter`
 * and filters in the browser.
 */
export function TestLibrary({
  rows,
  total,
  filter,
  page,
  pageSize,
  events,
  seasons,
  graded,
  best,
  syncedOn,
  onFilter,
}: {
  rows: OfficialTest[];
  total: number;
  filter: TestFilter;
  page: number;
  pageSize: number;
  events: LibraryEvent[];
  seasons: number[];
  graded: string[];
  best: Record<string, { score: number; max: number }>;
  syncedOn: string;
  onFilter?: (f: TestFilter) => void;
}) {
  const form = useRef<HTMLFormElement>(null);
  const gradedSet = new Set(graded);
  const names = new Map(events.map((e) => [e.slug, e.name]));
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const all = events.reduce((s, e) => s + e.count, 0);

  const read = (): TestFilter => {
    const d = new FormData(form.current!);
    const s = (k: string) => String(d.get(k) ?? "").trim() || undefined;
    const season = Number(s("season"));
    const source = s("source");
    return {
      event: s("event"),
      q: s("q"),
      season: season || undefined,
      match: d.get("match") === "1",
      key: d.get("key") === "1",
      graded: d.get("graded") === "1",
      external: d.get("external") === "1",
      source: source === "set" || source === "wiki" || source === "tx" ? source : undefined,
    };
  };
  const submit = () => {
    if (onFilter) onFilter(read());
    else form.current?.requestSubmit();
  };
  const sel = "input h-10 py-0 pr-8";
  const check = "flex cursor-pointer items-center gap-2 rounded-full border border-zinc-300 px-3 py-1.5 text-sm has-[:checked]:border-brand-500 has-[:checked]:bg-brand-50 has-[:checked]:text-brand-800 dark:border-zinc-700 dark:has-[:checked]:bg-brand-950/50 dark:has-[:checked]:text-brand-200";

  return (
    <div className="space-y-5">
      <form
        ref={form}
        method="get"
        action="/tests"
        onSubmit={(e) => {
          if (onFilter) {
            e.preventDefault();
            onFilter(read());
          }
        }}
        className="card space-y-3 p-4"
        role="search"
        aria-label="Filter tests"
      >
        <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto]">
          <label className="block">
            <span className="sr-only">Search tournaments</span>
            <input name="q" defaultValue={filter.q} placeholder="Search tournaments, e.g. MIT, Princeton, UT" className="input h-10 w-full" />
          </label>
          <label className="block">
            <span className="sr-only">Event</span>
            <select name="event" defaultValue={filter.event ?? ""} onChange={submit} className={`${sel} w-full sm:w-56`}>
              <option value="">All events ({all})</option>
              {events.map((e) => (
                <option key={e.slug} value={e.slug}>
                  {e.name} ({e.count})
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="sr-only">Season</span>
            <select name="season" defaultValue={filter.season ?? ""} onChange={submit} className={`${sel} w-full sm:w-36`}>
              <option value="">All seasons</option>
              {seasons.map((y) => (
                <option key={y} value={y}>
                  {y - 1}–{String(y).slice(2)}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className={check}>
            <input type="checkbox" name="match" value="1" defaultChecked={filter.match} onChange={submit} className="accent-brand-600" />
            Fits 2027 rules
          </label>
          <label className={check}>
            <input type="checkbox" name="key" value="1" defaultChecked={filter.key} onChange={submit} className="accent-brand-600" />
            Has answer key
          </label>
          {graded.length > 0 && (
            <label className={check}>
              <input type="checkbox" name="graded" value="1" defaultChecked={filter.graded} onChange={submit} className="accent-brand-600" />
              Auto-graded answer sheet
            </label>
          )}
          <label className={check} title="Listed on the Scioly.org Test Exchange only: a Scioly.org sign-in is needed to download them, so they open there">
            <input type="checkbox" name="external" value="1" defaultChecked={filter.external} onChange={submit} className="accent-brand-600" />
            Include Test Exchange listings
          </label>
          <select name="source" defaultValue={filter.source ?? ""} onChange={submit} className="input h-9 w-auto py-0 pr-8 text-sm" aria-label="Source">
            <option value="">All sources</option>
            <option value="set">{SOURCE_LABEL.set}s</option>
            <option value="wiki">{SOURCE_LABEL.wiki}</option>
            <option value="tx">{SOURCE_LABEL.tx}</option>
          </select>
          <button type="submit" className="btn btn-primary ml-auto h-9">
            Search
          </button>
        </div>
      </form>

      <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm text-zinc-500">
        <p aria-live="polite">
          {total.toLocaleString()} {total === 1 ? "test" : "tests"}
          {pages > 1 ? ` · page ${page} of ${pages}` : ""}
        </p>
        {(filter.event || filter.q || filter.season || filter.match || filter.key || filter.graded || filter.source || filter.external) && (
          <Link href="/tests" className="font-medium text-brand-700 hover:underline dark:text-brand-300" onClick={onFilter ? (e) => (e.preventDefault(), onFilter({})) : undefined}>
            Clear filters
          </Link>
        )}
      </div>

      {rows.length ? (
        <ul className={TEST_LIST}>
          {rows.map((t) => (
            <TestRow key={t.id} test={t} eventName={filter.event ? undefined : names.get(t.event)} graded={gradedSet.has(t.id)} best={best[t.id]} />
          ))}
        </ul>
      ) : (
        <p className="card p-6 text-sm text-zinc-500">No tests match. Try fewer filters.</p>
      )}

      {pages > 1 && (
        <nav className="flex items-center justify-center gap-2" aria-label="Pages">
          {page > 1 && (
            <Link className="btn btn-secondary" href={`/tests${filterToQuery(filter, page - 1)}`}>
              ← Previous
            </Link>
          )}
          <span className="px-2 text-sm text-zinc-500">
            {page} / {pages}
          </span>
          {page < pages && (
            <Link className="btn btn-secondary" href={`/tests${filterToQuery(filter, page + 1)}`}>
              Next
            </Link>
          )}
        </nav>
      )}

      <p className="border-t border-zinc-200 pt-4 text-xs leading-relaxed text-zinc-500 dark:border-zinc-800">
        Indexed from tournament-released full sets and the archive on the{" "}
        <a className="underline" href="https://scioly.org/wiki/index.php/Test_Exchange_Archive" target="_blank" rel="noreferrer">
          Scioly.org Test Exchange
        </a>{" "}
        and from{" "}
        <a className="underline" href="https://scioly.org/tests" target="_blank" rel="noreferrer">
          scioly.org/tests
        </a>{" "}
        (those need a free Scioly.org sign-in, so they&apos;re hidden unless you include them). Everything else opens right here in the app&apos;s reader. Tests belong to their
        writers and tournaments, and are shown unchanged for practice, as the tournaments ask. Last synced {syncedOn}.
      </p>
    </div>
  );
}
