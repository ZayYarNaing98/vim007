import type { Attempt, TypingResult } from "../storage/storage";

export function localDay(date: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// Use calendar arithmetic so a 23- or 25-hour day still counts once.
function shift(date: Date, days: number) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

export function activity(attempts: Attempt[], typing: TypingResult[], today: Date) {
  const counts = new Map<string, number>();
  for (const result of [...attempts.filter((a) => a.success), ...typing]) {
    const day = localDay(new Date(result.at));
    counts.set(day, (counts.get(day) ?? 0) + 1);
  }
  const days = [...counts.keys()].sort();
  let longest = 0;
  let run = 0;
  let previous = "";
  for (const day of days) {
    run = previous === localDay(shift(new Date(day + "T12:00:00"), -1)) ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = day;
  }
  const current = previous === localDay(today) || previous === localDay(shift(today, -1)) ? run : 0;
  const weeks = 18;
  const start = (weeks - 1) * 7 + (today.getDay() + 6) % 7;
  const cells = Array.from({ length: start + 1 }, (_, i) => {
    const date = shift(today, i - start);
    const day = localDay(date);
    return { day, count: counts.get(day) ?? 0, date };
  });
  return { cells, current, longest, weeks };
}

export function dailySolves(attempts: Attempt[], day: string) {
  return new Set(attempts
    .filter((a) => a.source === "daily" && a.success && localDay(new Date(a.at)) === day)
    .map((a) => a.exerciseId));
}
