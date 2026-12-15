import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { catalogFor } from "@sciolyguide/qbank/banks";
import { requireUser } from "@/lib/auth";
import { eventBySlug } from "@/lib/events";
import { getBookmarkIds, getSettings } from "@/lib/qbank-server";
import { setupFromParams } from "@/lib/practice-params";
import { PracticeApp } from "@/components/practice/PracticeApp";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const e = eventBySlug((await params).slug);
  return { title: e ? `Practice ${e.name}` : "Practice" };
}

export default async function EventPractice({ params, searchParams }: Props) {
  const { slug } = await params;
  const e = eventBySlug(slug);
  const catalog = catalogFor(slug);
  if (!e || !catalog) notFound();
  const user = await requireUser();
  const [sp, marks, settings] = await Promise.all([searchParams, getBookmarkIds(user.id, slug), getSettings(user.id)]);
  const initial = setupFromParams(sp, slug);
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
        / <span className="text-zinc-800 dark:text-zinc-200">Practice</span>
      </nav>
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{e.name} practice</h1>
      <PracticeApp
        catalogs={[catalog]}
        initial={{ level: settings.level, ...initial }}
        bookmarked={marks}
        backHref={e.href}
        backLabel={`Back to ${e.name}`}
      />
    </div>
  );
}
