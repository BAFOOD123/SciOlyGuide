"use client";

import { useEffect, useState } from "react";

export type ThemePref = "light" | "system" | "dark";
const KEY = "sog-theme";

/** Runs before first paint (inlined in <head>) so the page never flashes the wrong theme. */
export const THEME_SCRIPT = `(function(){var d=document.documentElement,t;try{t=localStorage.getItem("${KEY}")}catch(e){}var m=window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches;d.dataset.theme=t==="dark"||(t!=="light"&&m)?"dark":"light";d.dataset.themePref=t==="dark"||t==="light"?t:"system"})()`;

function readPref(): ThemePref {
  try {
    const t = localStorage.getItem(KEY);
    return t === "light" || t === "dark" ? t : "system";
  } catch {
    return "system";
  }
}

function apply(pref: ThemePref) {
  const dark = pref === "dark" || (pref === "system" && window.matchMedia?.("(prefers-color-scheme: dark)").matches);
  const root = document.documentElement;
  root.dataset.theme = dark ? "dark" : "light";
  root.dataset.themePref = pref;
}

export function useTheme(): [ThemePref, (p: ThemePref) => void] {
  const [pref, setPref] = useState<ThemePref>("system");
  useEffect(() => {
    setPref(readPref());
    const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
    const onChange = () => {
      if (readPref() === "system") apply("system");
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) {
        const p = readPref();
        setPref(p);
        apply(p);
      }
    };
    mq?.addEventListener("change", onChange);
    window.addEventListener("storage", onStorage);
    return () => {
      mq?.removeEventListener("change", onChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);
  const set = (p: ThemePref) => {
    try {
      if (p === "system") localStorage.removeItem(KEY);
      else localStorage.setItem(KEY, p);
    } catch {
      /* private mode: still switch for this page */
    }
    setPref(p);
    apply(p);
  };
  return [pref, set];
}

const OPTIONS: { value: ThemePref; label: string; icon: string }[] = [
  { value: "light", label: "Light", icon: "M12 4V2m0 20v-2m8-8h2M2 12h2m13.66-5.66 1.41-1.41M4.93 19.07l1.41-1.41m0-11.32L4.93 4.93m14.14 14.14-1.41-1.41M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z" },
  { value: "system", label: "System", icon: "M4 5h16v11H4zM8 20h8m-4-4v4" },
  { value: "dark", label: "Dark", icon: "M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" },
];

/** Three-way segmented control: light / system / dark. */
export function ThemeSwitch({ compact = false }: { compact?: boolean }) {
  const [pref, set] = useTheme();
  return (
    <div role="radiogroup" aria-label="Theme" className="inline-flex rounded-xl border border-zinc-200 bg-zinc-100 p-0.5 dark:border-zinc-700 dark:bg-zinc-800">
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={pref === o.value}
          title={o.label}
          onClick={() => set(o.value)}
          className={`flex items-center gap-1.5 rounded-[10px] px-2.5 py-1 text-xs font-medium transition-colors ${
            pref === o.value
              ? "bg-white text-zinc-900 shadow-sm dark:bg-zinc-950 dark:text-zinc-100"
              : "text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-100"
          }`}
        >
          <svg aria-hidden viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <path d={o.icon} />
          </svg>
          <span className={compact ? "sr-only" : ""}>{o.label}</span>
        </button>
      ))}
    </div>
  );
}
