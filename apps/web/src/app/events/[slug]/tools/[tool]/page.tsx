import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { eventBySlug } from "@/lib/events";
import { toolMeta } from "@/lib/event-tools";
import { hasTool, renderTool } from "@/components/tools/registry";

type Params = { params: Promise<{ slug: string; tool: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug, tool } = await params;
  const e = eventBySlug(slug);
  const meta = toolMeta(slug, tool);
  if (!e || !meta) return { title: "Tool" };
  return { title: `${meta.title} — ${e.name}` };
}

export default async function EventToolPage({ params }: Params) {
  const { slug, tool } = await params;
  const e = eventBySlug(slug);
  const meta = toolMeta(slug, tool);
  if (!e || !meta || !hasTool(slug, tool)) notFound();
  await requireUser();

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
        / <span className="text-zinc-800 dark:text-zinc-200">{meta.title}</span>
      </nav>

      <header className="space-y-1">
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-bold tracking-tight">{meta.title}</h1>
          {meta.badge ? (
            <span className="chip bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">{meta.badge}</span>
          ) : null}
        </div>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">{meta.description}</p>
      </header>

      {renderTool(slug, tool)}

      <p className="pt-2 text-xs text-zinc-400">
        A study aid for {e.name}. Always confirm scoring and constraints against the{" "}
        <a href={e.officialUrl} target="_blank" rel="noreferrer" className="underline hover:text-zinc-600">
          current official rules
        </a>
        .
      </p>
    </div>
  );
}
