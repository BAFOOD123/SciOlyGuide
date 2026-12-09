"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV, isActive } from "./SiteNav";

const ICONS: Record<string, string> = {
  "/dashboard": "M3 11.5 12 4l9 7.5M5 10v10h5v-6h4v6h5V10",
  "/practice": "M9 11l3 3 8-8M20 12v7a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h11",
  "/tests": "M7 3h7l5 5v13H7zM14 3v5h5M10 12h6M10 16h6",
  "/events": "M4 5h7v7H4zM13 5h7v7h-7zM4 14h7v6H4zM13 14h7v6h-7z",
  "/teams": "M16 19v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M9 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm13 9v-1a4 4 0 0 0-3-3.9M16 4.1a3 3 0 0 1 0 5.8",
};

/** Bottom tab bar on phones (the header keeps only logo, search and account). */
export function MobileTabs() {
  const path = usePathname() ?? "";
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 border-t border-zinc-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden dark:border-zinc-800 dark:bg-zinc-950/95">
      <div className="grid grid-cols-5">
        {NAV.map((n) => {
          const on = isActive(path, n.match);
          return (
            <Link
              key={n.href}
              href={n.href}
              aria-current={on ? "page" : undefined}
              className={`flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${on ? "text-brand-700 dark:text-brand-300" : "text-zinc-500"}`}
            >
              <svg aria-hidden viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                <path d={ICONS[n.href]} />
              </svg>
              {n.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
