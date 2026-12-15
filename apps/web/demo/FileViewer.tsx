/**
 * Demo stand-in for the app's test reader: the static demo has no server to
 * pass files through and no PDF.js worker, so it embeds the publisher's own
 * viewer (Google Drive preview) instead.
 */
import { useState } from "react";
import { KIND_LABEL, type OfficialFile } from "@/lib/official-tests-shared";

export function FileViewer({ files, className = "", empty }: { files: OfficialFile[]; className?: string; empty?: React.ReactNode }) {
  const shown = files.filter((f) => f.embed);
  const [i, setI] = useState(0);
  const f = shown[Math.min(i, shown.length - 1)];
  if (!f) return <div className={`rounded-2xl bg-zinc-100 p-6 text-sm text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400 ${className}`}>{empty ?? "No files to show."}</div>;
  return (
    <div className={`flex min-h-0 flex-col overflow-hidden rounded-2xl bg-zinc-100 dark:bg-zinc-900 ${className}`}>
      {shown.length > 1 && (
        <div className="flex gap-0.5 overflow-x-auto border-b border-black/[0.06] p-1.5 dark:border-white/[0.08]" role="tablist" aria-label="Test files">
          {shown.map((x, k) => (
            <button key={x.url} role="tab" aria-selected={x === f} onClick={() => setI(k)} title={x.name} className={`shrink-0 rounded-md px-3 py-1 text-[13px] font-medium ${x === f ? "bg-white shadow-sm dark:bg-zinc-600" : "text-zinc-600 dark:text-zinc-300"}`}>
              {KIND_LABEL[x.kind]}
            </button>
          ))}
        </div>
      )}
      <iframe key={f.url} src={f.embed} title={f.name} className="min-h-0 w-full flex-1 bg-white" allow="fullscreen" referrerPolicy="no-referrer" />
    </div>
  );
}
