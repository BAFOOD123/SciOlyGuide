import type { Metadata } from "next";
import { present } from "@sciolyguide/qbank";
import { allCatalogs, questionById } from "@sciolyguide/qbank/banks";
import { requireUser } from "@/lib/auth";
import { getBookmarkIds, getMistakeIds } from "@/lib/qbank-server";
import { SavedList } from "@/components/practice/SavedList";

export const metadata: Metadata = { title: "Mistakes" };

export default async function Review() {
  const user = await requireUser();
  const [ids, marks] = await Promise.all([getMistakeIds(user.id), getBookmarkIds(user.id)]);
  const items = ids.slice(0, 300).flatMap((id, i) => {
    const q = questionById(id);
    return q ? [present(q, "mixed", i + 1)] : [];
  });
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="space-y-1">
        <h1 className="text-3xl font-semibold tracking-tight">Mistakes to re-learn</h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          Every question whose latest answer was wrong, newest first. Answer one correctly and it drops off the list.
        </p>
      </header>
      <SavedList title="Mistakes review" items={items} catalogs={allCatalogs()} bookmarked={marks} emptyText="No mistakes to review. Questions you miss will collect here." />
    </div>
  );
}
