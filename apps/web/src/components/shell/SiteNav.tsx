"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ThemeSwitch } from "./theme";

export const NAV = [
  { href: "/dashboard", label: "Home", match: ["/dashboard"] },
  { href: "/practice", label: "Practice", match: ["/practice", "/review", "/bookmarks"] },
  { href: "/tests", label: "Tests", match: ["/tests"] },
  { href: "/events", label: "Events", match: ["/events", "/codebusters", "/rocks-and-minerals", "/anatomy-physiology"] },
  { href: "/teams", label: "Teams", match: ["/teams"] },
] as const;

export function isActive(path: string, match: readonly string[]): boolean {
  return match.some((m) => path === m || path.startsWith(`${m}/`));
}

export function SiteNav({ isAdmin = false }: { isAdmin?: boolean }) {
  const path = usePathname() ?? "";
  const items = isAdmin ? [...NAV, { href: "/admin", label: "Admin", match: ["/admin"] }] : NAV;
  return (
    <nav className="flex min-w-0 items-center gap-0.5 text-sm" aria-label="Main">
      {items.map((n) => {
        const on = isActive(path, n.match);
        return (
          <Link
            key={n.href}
            href={n.href}
            aria-current={on ? "page" : undefined}
            className={`rounded-full px-3 py-1.5 text-[13px] whitespace-nowrap transition-colors ${on ? "font-medium text-zinc-900 dark:text-white" : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"}`}
          >
            {n.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Avatar button with account links, theme and sign out. */
export function UserMenu({ name, isAdmin = false, signOut }: { name: string; isAdmin?: boolean; signOut: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);
  const initial = name.trim().charAt(0).toUpperCase() || "?";
  const item = "flex w-full items-center rounded-md px-3 py-1.5 text-left text-sm hover:bg-brand-600 hover:text-white dark:hover:bg-brand-600";
  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Account menu for ${name}`}
        className="grid size-8 place-items-center rounded-full bg-zinc-200 text-[13px] font-semibold text-zinc-700 transition-colors hover:bg-zinc-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 dark:bg-zinc-700 dark:text-zinc-100 dark:hover:bg-zinc-600"
      >
        {initial}
      </button>
      {open && (
        <div role="menu" className="material absolute right-0 top-10 z-50 w-60 rounded-xl border border-black/[0.08] p-1.5 shadow-[0_10px_30px_rgba(0,0,0,0.12)] dark:border-white/[0.1]">
          <div className="px-3 pb-2 pt-1.5">
            <div className="text-xs text-zinc-500">Signed in as</div>
            <div className="truncate font-semibold">{name}</div>
          </div>
          <div className="border-t border-black/[0.08] pt-1 dark:border-white/[0.1]">
            {[
              ...(isAdmin ? [["/admin", "Admin dashboard"]] : []),
              ["/bookmarks", "Bookmarks"],
              ["/review", "Mistakes to re-learn"],
              ["/teams", "Teams"],
              ["/settings", "Settings"],
            ].map(([href, label]) => (
              <Link key={href} href={href!} role="menuitem" className={item} onClick={() => setOpen(false)}>
                {label}
              </Link>
            ))}
          </div>
          <div className="flex items-center justify-between gap-2 border-t border-black/[0.08] px-3 py-2 dark:border-white/[0.1]">
            <span className="text-xs text-zinc-500">Theme</span>
            <ThemeSwitch compact />
          </div>
          <form action={signOut} className="border-t border-black/[0.08] pt-1 dark:border-white/[0.1]">
            <button role="menuitem" className={item}>
              Sign out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
