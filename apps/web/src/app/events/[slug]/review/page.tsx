import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { catalogFor } from "@sciolyguide/qbank/banks";
import { requireUser } from "@/lib/auth";
import { eventBySlug } from "@/lib/events";
import { getBookmarkIds, getReviewIds } from "@/lib/qbank-server";
import { PracticeApp } from "@/components/practice/PracticeApp";

type Props = { params: Promise<{ slug: string }> };

export const metadata: Metadata = { title: "Spaced review" };

export default async function EventReview({ params }: Props) {
  const { slug } = await params;
  const e = eventBySlug(slug);
  const catalog = catalogFor(slug);
  if (!e || !catalog) notFound();
  const user = await requireUser();
  const [ids, marks] = await Promise.all([getReviewIds(user.id, slug), getBookmarkIds(user.id, slug)]);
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
        / <span className="text-zinc-800 dark:text-zinc-200">Spaced review</span>
      </nav>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        Questions come back on a schedule: right away after a miss, then 1, 3, 7, 16 and 35 days after each correct answer. Spacing reviews out like this beats cramming for long-term memory.
      </p>
      <PracticeApp
        catalogs={[catalog]}
        preset={{ title: `${e.name}: spaced review`, ids: ids.slice(0, 50), empty: "Nothing is due right now. Practice some questions and they will come back here when it is time." }}
        bookmarked={marks}
        backHref={e.href}
        backLabel={`Back to ${e.name}`}
      />
    </div>
  );
}
