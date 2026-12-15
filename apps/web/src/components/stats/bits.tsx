/** Small presentational pieces shared by the team stats and admin pages. */

export function pct(correct: number, answered: number): number | null {
  return answered ? Math.round((correct / answered) * 100) : null;
}

export function ago(ms: number | null, now = Date.now()): string {
  if (!ms) return "Never";
  const mins = Math.floor((now - ms) / 60_000);
  if (mins < 2) return "Just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "Yesterday";
  if (days < 30) return `${days} days ago`;
  return new Date(ms).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

/** Accuracy colour: red under 50, amber under 75, green from 75. */
export function accTone(p: number | null): string {
  if (p == null) return "text-zinc-400";
  if (p >= 75) return "text-emerald-700 dark:text-emerald-400";
  if (p >= 50) return "text-amber-700 dark:text-amber-400";
  return "text-red-700 dark:text-red-400";
}

export function Stat({ label, value, sub, tone }: { label: string; value: React.ReactNode; sub?: React.ReactNode; tone?: string }) {
  return (
    <div className="card p-4">
      <p className="text-xs font-medium text-zinc-500">{label}</p>
      <p className={`mt-1 text-2xl font-bold tabular-nums tracking-tight ${tone ?? ""}`}>{value}</p>
      {sub != null && <p className="mt-0.5 text-xs text-zinc-500">{sub}</p>}
    </div>
  );
}

/** Tiny bar chart of daily counts (oldest first). */
export function Sparkline({ values, label, className = "h-6 w-[84px]" }: { values: number[]; label: string; className?: string }) {
  const max = Math.max(1, ...values);
  const w = 6;
  return (
    <svg viewBox={`0 0 ${values.length * w} 24`} className={className} role="img" aria-label={label} preserveAspectRatio="none">
      {values.map((v, i) => {
        const h = v ? Math.max(3, (v / max) * 24) : 1.5;
        return <rect key={i} x={i * w + 0.75} y={24 - h} width={w - 1.5} height={h} rx={1.2} className={v ? "fill-brand-500" : "fill-zinc-200 dark:fill-zinc-700"} />;
      })}
    </svg>
  );
}

/** Labelled daily bar chart with day ticks, for team / site activity. */
export function DailyBars({ values, endDay, height = 120, label }: { values: number[]; endDay: number; height?: number; label: string }) {
  const max = Math.max(1, ...values);
  const day = (i: number) => new Date((endDay - (values.length - 1 - i)) * 86_400_000);
  return (
    <figure>
      <div className="flex items-end gap-1" style={{ height }} role="img" aria-label={label}>
        {values.map((v, i) => (
          <div key={i} className="group relative flex h-full flex-1 flex-col justify-end">
            <div
              className={`w-full rounded-t-md transition-all ${v ? "bg-brand-500 group-hover:bg-brand-600" : "bg-zinc-200 dark:bg-zinc-800"}`}
              style={{ height: v ? `${Math.max(4, (v / max) * 100)}%` : 3 }}
            />
            <span className="pointer-events-none absolute -top-7 left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-zinc-900 px-1.5 py-0.5 text-[11px] font-medium text-white group-hover:block dark:bg-zinc-100 dark:text-zinc-900">
              {v} · {day(i).toLocaleDateString(undefined, { month: "short", day: "numeric", timeZone: "UTC" })}
            </span>
          </div>
        ))}
      </div>
      <figcaption className="mt-1.5 flex justify-between text-[11px] text-zinc-500">
        <span>{day(0).toLocaleDateString(undefined, { month: "short", day: "numeric", timeZone: "UTC" })}</span>
        <span>Today</span>
      </figcaption>
    </figure>
  );
}

/** Horizontal accuracy meter. */
export function Meter({ value, className = "" }: { value: number | null; className?: string }) {
  const v = value ?? 0;
  const color = value == null ? "bg-zinc-300" : v >= 75 ? "bg-emerald-500" : v >= 50 ? "bg-amber-500" : "bg-red-500";
  return (
    <div className={`h-1.5 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800 ${className}`}>
      <div className={`h-full rounded-full ${color} transition-[width] duration-500`} style={{ width: `${v}%` }} />
    </div>
  );
}

export function Avatar({ name, className = "size-8 text-sm" }: { name: string; className?: string }) {
  const hue = [...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
  return (
    <span
      aria-hidden
      className={`grid shrink-0 place-items-center rounded-full font-semibold text-white ${className}`}
      style={{ background: `oklch(0.58 0.14 ${hue})` }}
    >
      {name.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );
}

/**
 * Rows to CSV text. Every cell is quoted, and text a spreadsheet would run as a
 * formula (names are user-chosen) is prefixed with an apostrophe.
 */
export function toCsv(rows: (string | number | null)[][]): string {
  const cell = (c: string | number | null) => {
    let s = String(c ?? "");
    if (typeof c === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return `"${s.replace(/"/g, '""')}"`;
  };
  return rows.map((r) => r.map(cell).join(",")).join("\n");
}

/** Download rows as a CSV file. */
export function downloadCsv(filename: string, rows: (string | number | null)[][]) {
  const url = URL.createObjectURL(new Blob([toCsv(rows)], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
