import type { Metadata } from "next";
import { present } from "@sciolyguide/qbank";
import { allCatalogs, questionById } from "@sciolyguide/qbank/banks";
import { requireUser } from "@/lib/auth";
import { getBookmarkIds } from "@/lib/qbank-server";
import { SavedList } from "@/components/practice/SavedList";

export const metadata: Metadata = { title: "Bookmarks" };

export default async function Bookmarks() {
  const user = await requireUser();
  const ids = await getBookmarkIds(user.id);
  const items = ids.flatMap((id, i) => {
    const q = questionById(id);
    return q ? [present(q, "mixed", i + 1)] : [];
  });
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="space-y-1">
        <h1 className="text-3xl font-semibold tracking-tight">Bookmarks</h1>
        <p className="text-zinc-600 dark:text-zinc-400">Questions you starred (press B on any question). Hide the answers to quiz yourself, or practice them as a set.</p>
      </header>
      <SavedList
        title="Bookmarked questions"
        items={items}
        catalogs={allCatalogs()}
        bookmarked={ids}
        removable
        emptyText="No bookmarks yet. Tap ☆ Save on any question (or press B) to keep it here."
      />
    </div>
  );
}
