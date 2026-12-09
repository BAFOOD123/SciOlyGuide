import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { DIV_C_EVENTS } from "@/lib/events";
import { filterFromParams, filterTests, officialTestCounts, officialTests, SYNCED_ON } from "@/lib/official-tests";
import { gradedTestIds } from "@/lib/official-keys";
import { bestByTest, loadOfficialAttempts } from "@/lib/official-server";
import { TestLibrary } from "@/components/official/TestLibrary";

export const metadata: Metadata = { title: "Official tests" };

const PAGE_SIZE = 40;

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function TestsPage({ searchParams }: Props) {
  const user = await requireUser();
  const [sp, attempts] = await Promise.all([searchParams, loadOfficialAttempts(user.id)]);
  const { filter, page } = filterFromParams(sp);
  const graded = gradedTestIds();
  const all = officialTests();
  const matches = filterTests(all, filter, new Set(graded));
  const counts = officialTestCounts();
  const events = DIV_C_EVENTS.filter((e) => counts[e.slug]).map((e) => ({ slug: e.slug, name: e.name, count: counts[e.slug] ?? 0 }));
  const seasons = [...new Set(all.map((t) => t.season))].sort((a, b) => b - a);
  const p = Math.min(page, Math.max(1, Math.ceil(matches.length / PAGE_SIZE)));
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="space-y-2">
        <p className="text-sm font-medium text-brand-700 dark:text-brand-300">Division C · real tournament tests</p>
        <h1 className="text-3xl font-bold tracking-tight">Official tests</h1>
        <p className="max-w-2xl text-zinc-600 dark:text-zinc-400">
          {all.length.toLocaleString()} full-length tests from invitationals and tournaments, most with the official key. Sit one on a timer with the packet on screen, then score it
          {graded.length ? " (or let the app grade it on a digital answer sheet)" : ""} and track your scores.
        </p>
      </header>
      <TestLibrary
        rows={matches.slice((p - 1) * PAGE_SIZE, p * PAGE_SIZE)}
        total={matches.length}
        filter={filter}
        page={p}
        pageSize={PAGE_SIZE}
        events={events}
        seasons={seasons}
        graded={graded}
        best={bestByTest(attempts)}
        syncedOn={SYNCED_ON}
      />
    </div>
  );
}
