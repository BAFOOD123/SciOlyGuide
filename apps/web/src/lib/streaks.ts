/** Streaks from a set of day numbers (pure; shared by member stats and its tests). */
export function streaks(days: Set<number>, today: number): { streak: number; best: number } {
  let d = days.has(today) ? today : days.has(today - 1) ? today - 1 : null;
  let streak = 0;
  while (d !== null && days.has(d)) {
    streak++;
    d--;
  }
  const sorted = [...days].sort((a, b) => a - b);
  let best = 0;
  let run = 0;
  for (let i = 0; i < sorted.length; i++) {
    run = i > 0 && sorted[i] === sorted[i - 1]! + 1 ? run + 1 : 1;
    best = Math.max(best, run);
  }
  return { streak, best };
}
