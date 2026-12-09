"use client";

import { useEffect, useRef, useState } from "react";
import type { LogSpec } from "./specs.ts";

type Row = Record<string, string>;

function load(key: string): Row[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed as Row[];
  } catch {
    /* ignore private-mode / blocked storage */
  }
  return [];
}

function save(key: string, rows: Row[]) {
  try {
    localStorage.setItem(key, JSON.stringify(rows));
  } catch {
    /* ignore */
  }
}

export function TrialLog({ spec }: { spec: LogSpec }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const first = useRef(true);

  // Load once on mount (client only).
  useEffect(() => {
    setRows(load(spec.storageKey));
    setHydrated(true);
  }, [spec.storageKey]);

  // Persist after hydration.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (hydrated) save(spec.storageKey, rows);
  }, [rows, hydrated, spec.storageKey]);

  function addRow() {
    setRows((prev) => [...prev, Object.fromEntries(spec.columns.map((c) => [c.key, ""]))]);
  }
  function setCell(i: number, key: string, value: string) {
    setRows((prev) => prev.map((r, j) => (j === i ? { ...r, [key]: value } : r)));
  }
  function removeRow(i: number) {
    setRows((prev) => prev.filter((_, j) => j !== i));
  }
  function clearAll() {
    if (rows.length && !confirm("Clear all logged trials? This cannot be undone.")) return;
    setRows([]);
  }

  function exportCsv() {
    const head = spec.columns.map((c) => c.label);
    const esc = (s: string) => `"${String(s ?? "").replace(/"/g, '""')}"`;
    const lines = [head.map(esc).join(",")];
    for (const r of rows) lines.push(spec.columns.map((c) => esc(r[c.key] ?? "")).join(","));
    const blob = new Blob([lines.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${spec.storageKey.replace(/\./g, "-")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="card p-5">
      <p className="mb-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{spec.blurb}</p>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-left dark:border-slate-700">
              <th className="w-10 py-2 pr-2 text-xs font-semibold text-slate-400">#</th>
              {spec.columns.map((c) => (
                <th key={c.key} className="py-2 pr-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {c.label}
                </th>
              ))}
              <th className="w-10" />
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={spec.columns.length + 2} className="py-6 text-center text-sm text-slate-400">
                  No trials yet. Add your first row below.
                </td>
              </tr>
            ) : (
              rows.map((r, i) => (
                <tr key={i} className="border-b border-slate-100 dark:border-slate-800">
                  <td className="py-1 pr-2 text-xs text-slate-400">{i + 1}</td>
                  {spec.columns.map((c) => (
                    <td key={c.key} className="py-1 pr-2">
                      <input
                        className="input !px-2 !py-1 text-sm"
                        style={c.wide ? { minWidth: "10rem" } : { minWidth: "5rem" }}
                        value={r[c.key] ?? ""}
                        onChange={(e) => setCell(i, c.key, e.target.value)}
                        aria-label={`${c.label}, row ${i + 1}`}
                      />
                    </td>
                  ))}
                  <td className="py-1 text-right">
                    <button
                      type="button"
                      onClick={() => removeRow(i)}
                      className="rounded-md px-2 py-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                      aria-label={`Delete row ${i + 1}`}
                    >
                      ✕
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-primary text-sm" onClick={addRow}>
          + Add trial
        </button>
        <button type="button" className="btn btn-secondary text-sm" onClick={exportCsv} disabled={rows.length === 0}>
          Export CSV
        </button>
        <button type="button" className="btn btn-ghost text-sm" onClick={clearAll} disabled={rows.length === 0}>
          Clear
        </button>
        <span className="ml-auto text-xs text-slate-400">
          {rows.length} trial{rows.length === 1 ? "" : "s"} · saved in this browser
        </span>
      </div>
    </div>
  );
}
