import { dayNumber } from "@sciolyguide/qbank";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function tone(n: number): string {
  if (!n) return "bg-zinc-200/70 dark:bg-zinc-800";
  if (n < 10) return "bg-brand-200 dark:bg-brand-900";
  if (n < 25) return "bg-brand-400 dark:bg-brand-700";
  if (n < 50) return "bg-brand-600 dark:bg-brand-500";
  return "bg-brand-800 dark:bg-brand-300";
}

/** GitHub-style grid of questions answered per day (weeks run left → right, Sunday on top). */
export function ActivityHeatmap({ days, weeks = 20, now = Date.now() }: { days: Record<number, number>; weeks?: number; now?: number }) {
  const today = dayNumber(now);
  const dow = new Date(now).getDay();
  const start = today - dow - (weeks - 1) * 7;
  const cols: { day: number; n: number }[][] = [];
  for (let w = 0; w < weeks; w++) {
    const col = [];
    for (let d = 0; d < 7; d++) {
      const day = start + w * 7 + d;
      col.push({ day, n: day > today ? -1 : (days[day] ?? 0) });
    }
    cols.push(col);
  }
  const total = Object.entries(days)
    .filter(([d]) => Number(d) >= start)
    .reduce((s, [, n]) => s + n, 0);
  const activeDays = Object.entries(days).filter(([d, n]) => Number(d) >= start && n > 0).length;
  const dateOf = (day: number) => new Date(day * 86_400_000 + 12 * 3_600_000);

  return (
    <div>
      <div className="overflow-x-auto pb-1">
        <div className="inline-flex flex-col gap-1">
          <div className="flex gap-[3px] pl-0 text-[10px] text-zinc-500" aria-hidden>
            {cols.map((c, i) => {
              const d = dateOf(c[0]!.day);
              const first = i === 0 || dateOf(cols[i - 1]![0]!.day).getMonth() !== d.getMonth();
              return (
                <span key={i} className="w-3 overflow-visible whitespace-nowrap">
                  {first ? MONTHS[d.getMonth()] : ""}
                </span>
              );
            })}
          </div>
          <div className="flex gap-[3px]" role="img" aria-label={`${total} questions answered on ${activeDays} days in the last ${weeks} weeks`}>
            {cols.map((c, i) => (
              <div key={i} className="flex flex-col gap-[3px]">
                {c.map((cell) =>
                  cell.n < 0 ? (
                    <span key={cell.day} className="size-3" />
                  ) : (
                    <span
                      key={cell.day}
                      className={`size-3 rounded-[3px] ${tone(cell.n)} ${cell.day === today ? "ring-1 ring-brand-500 ring-offset-1 dark:ring-offset-zinc-900" : ""}`}
                      title={`${dateOf(cell.day).toLocaleDateString(undefined, { month: "short", day: "numeric" })}: ${cell.n} answered`}
                    />
                  ),
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500">
        <span>
          {total} answered · {activeDays} active day{activeDays === 1 ? "" : "s"}
        </span>
        <span className="flex items-center gap-1" aria-hidden>
          Less
          {[0, 5, 15, 30, 60].map((n) => (
            <span key={n} className={`size-2.5 rounded-[2px] ${tone(n)}`} />
          ))}
          More
        </span>
      </div>
    </div>
  );
}
