"use client";

import { useCallback, useEffect, useState } from "react";

/** Running tally for a drill, kept in this browser only. */
export function useDrillScore(key: string) {
  const storageKey = `sog-drill-${key}`;
  const [score, setScore] = useState({ right: 0, total: 0, streak: 0 });
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- read once from browser storage after hydration
      if (raw) setScore({ streak: 0, ...JSON.parse(raw) });
    } catch {}
  }, [storageKey]);
  const record = useCallback(
    (correct: boolean) =>
      setScore((s) => {
        const next = { right: s.right + (correct ? 1 : 0), total: s.total + 1, streak: correct ? s.streak + 1 : 0 };
        try {
          localStorage.setItem(storageKey, JSON.stringify(next));
        } catch {}
        return next;
      }),
    [storageKey],
  );
  return { ...score, record };
}

export function ScoreLine({ right, total, streak }: { right: number; total: number; streak: number }) {
  if (!total) return null;
  return (
    <p className="text-[13px] tabular-nums text-zinc-500">
      {right} of {total} right{streak > 1 ? ` · ${streak} in a row` : ""}
    </p>
  );
}

/** Green/red verdict line used under each drill. */
export function Verdict({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <p className={`flex items-center gap-1.5 font-semibold ${ok ? "text-emerald-700 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}`}>
      <span aria-hidden>{ok ? "✓" : "✗"}</span>
      {children}
    </p>
  );
}

export const newSeed = () => (Math.random() * 2 ** 31) >>> 0 || 1;
