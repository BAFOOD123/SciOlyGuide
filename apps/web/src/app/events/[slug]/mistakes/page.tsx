import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { catalogFor } from "@sciolyguide/qbank/banks";
import { requireUser } from "@/lib/auth";
import { eventBySlug } from "@/lib/events";
import { getBookmarkIds, getMistakeIds } from "@/lib/qbank-server";
import { PracticeApp } from "@/components/practice/PracticeApp";

type Props = { params: Promise<{ slug: string }> };

export const metadata: Metadata = { title: "Review mistakes" };

export default async function EventMistakes({ params }: Props) {
  const { slug } = await params;
  const e = eventBySlug(slug);
  const catalog = catalogFor(slug);
  if (!e || !catalog) notFound();
  const user = await requireUser();
  const [ids, marks] = await Promise.all([getMistakeIds(user.id, slug), getBookmarkIds(user.id, slug)]);
  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <nav className="text-sm text-zinc-500" aria-label="Breadcrumb">
        <Link href="/events" className="hover:underline">
          Events
        </Link>{" "}
        /{" "}
        <Link href={e.href} className="hover:underline">
          {e.name}
        </Link>{" "}
        / <span className="text-zinc-800 dark:text-zinc-200">Mistakes</span>
      </nav>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        Every question whose most recent answer was wrong. Get one right and it leaves this list.
      </p>
      <PracticeApp
        catalogs={[catalog]}
        preset={{ title: `${e.name}: review mistakes`, ids: ids.slice(0, 100), empty: "No mistakes to review — nice work." }}
        bookmarked={marks}
        backHref={e.href}
        backLabel={`Back to ${e.name}`}
      />
    </div>
  );
}
