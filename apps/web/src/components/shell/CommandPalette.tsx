"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { rankItems, searchItems } from "@/lib/search-items";

/** ⌘K / Ctrl+K / "/" jump-to-anything dialog. */
export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const results = useMemo(() => (open ? rankItems(searchItems(), q) : []), [open, q]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && (e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName));
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      } else if (e.key === "/" && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        setOpen(true);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("sog:search", onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("sog:search", onOpen);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setQ("");
      setActive(0);
      requestAnimationFrame(() => input.current?.focus());
    }
  }, [open]);

  useEffect(() => setActive(0), [q]);

  useEffect(() => {
    list.current?.querySelector<HTMLElement>(`[data-i="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  if (!open) return null;

  const go = (i: number) => {
    list.current?.querySelector<HTMLAnchorElement>(`[data-i="${i}"]`)?.click();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-zinc-950/40 p-4 pt-[12vh] backdrop-blur-sm" onMouseDown={() => setOpen(false)}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search"
        className="card w-full max-w-lg overflow-hidden shadow-xl"
        onMouseDown={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === "Escape") setOpen(false);
          else if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive((a) => Math.min(results.length - 1, a + 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((a) => Math.max(0, a - 1));
          } else if (e.key === "Enter" && results.length) {
            e.preventDefault();
            go(active);
          }
        }}
      >
        <div className="flex items-center gap-2 border-b border-zinc-200 px-4 dark:border-zinc-800">
          <svg aria-hidden viewBox="0 0 24 24" className="size-4 shrink-0 text-zinc-400" fill="none" stroke="currentColor" strokeWidth={2}>
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" strokeLinecap="round" />
          </svg>
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search events, ciphers, tools…"
            className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-zinc-400"
            role="combobox"
            aria-expanded="true"
            aria-controls="sog-search-results"
            aria-activedescendant={results.length ? `sog-r-${active}` : undefined}
          />
          <kbd className="hidden rounded border border-zinc-300 px-1.5 text-[10px] text-zinc-500 sm:block dark:border-zinc-700">Esc</kbd>
        </div>
        <ul ref={list} id="sog-search-results" role="listbox" className="max-h-[50vh] overflow-y-auto p-1.5">
          {results.length === 0 && <li className="px-3 py-6 text-center text-sm text-zinc-500">Nothing matches “{q}”.</li>}
          {results.map((r, i) => (
            <li key={r.href + r.label} role="option" id={`sog-r-${i}`} aria-selected={i === active}>
              <Link
                href={r.href}
                data-i={i}
                onClick={() => setOpen(false)}
                onMouseMove={() => setActive(i)}
                className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm ${i === active ? "bg-brand-50 text-brand-900 dark:bg-brand-950/60 dark:text-brand-100" : ""}`}
              >
                <span className="w-16 shrink-0 text-[10px] font-semibold uppercase tracking-wide text-zinc-400">{r.group}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{r.label}</span>
                  <span className="block truncate text-xs text-zinc-500">{r.hint}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="flex gap-3 border-t border-zinc-200 px-4 py-2 text-[11px] text-zinc-500 dark:border-zinc-800">
          <span>↑↓ to move</span>
          <span>Enter to open</span>
          <span className="ml-auto">Ctrl K or / anywhere</span>
        </div>
      </div>
    </div>
  );
}

/** Header button that opens the palette. */
export function SearchButton() {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event("sog:search"))}
      className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-2.5 py-1.5 text-sm text-zinc-500 hover:border-zinc-300 hover:text-zinc-800 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:text-zinc-100"
      aria-label="Search (Ctrl K)"
    >
      <svg aria-hidden viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2}>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" strokeLinecap="round" />
      </svg>
      <span className="hidden lg:inline">Search</span>
      <kbd className="hidden rounded border border-zinc-300 px-1 text-[10px] lg:inline dark:border-zinc-600">Ctrl K</kbd>
    </button>
  );
}
