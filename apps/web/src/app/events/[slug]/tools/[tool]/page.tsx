import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { eventBySlug } from "@/lib/events";
import { drillFor } from "@/lib/event-tools";
import { PowderLab } from "@/components/drills/PowderLab";
import { OutbreakDrill } from "@/components/drills/OutbreakDrill";
import { GeneticsDrill } from "@/components/drills/GeneticsDrill";
import { ResistorDrill } from "@/components/drills/ResistorDrill";

type Props = { params: Promise<{ slug: string; tool: string }> };

const DRILL_UI: Record<string, (p: { seed: number }) => React.ReactNode> = {
  powders: (p) => <PowderLab {...p} />,
  outbreak: (p) => <OutbreakDrill {...p} />,
  genetics: (p) => <GeneticsDrill {...p} />,
  resistors: (p) => <ResistorDrill {...p} />,
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, tool } = await params;
  return { title: drillFor(slug, tool)?.title ?? "Event tool" };
}

export default async function EventTool({ params }: Props) {
  const { slug, tool } = await params;
  const e = eventBySlug(slug);
  const drill = drillFor(slug, tool);
  const ui = DRILL_UI[tool];
  if (!e || !drill || !ui) notFound();
  await requireUser();
  // A fresh starting problem per visit (the page is rendered per request).
  const seed = (Math.random() * 2 ** 31) >>> 0 || 1;
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <nav className="text-sm text-zinc-500" aria-label="Breadcrumb">
        <Link href="/events" className="hover:underline">
          Events
        </Link>{" "}
        /{" "}
        <Link href={e.href} className="hover:underline">
          {e.name}
        </Link>{" "}
        / <span className="text-zinc-800 dark:text-zinc-200">{drill.title}</span>
      </nav>
      <header className="space-y-2">
        <p className="eyebrow">{e.name} · study tool</p>
        <h1 className="text-3xl font-semibold tracking-tight">{drill.title}</h1>
        <p className="max-w-3xl text-zinc-600 dark:text-zinc-400">{drill.method}</p>
      </header>
      {ui({ seed })}
    </div>
  );
}
