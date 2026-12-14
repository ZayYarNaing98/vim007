import type { Exercise, Lesson } from "../lessons/types";
import type { Attempt, SkillProgress } from "../storage/storage";

export type Item = { lesson: Lesson; exercise: Exercise };

export function firstUnfinished(lesson: Lesson, completed: string[]) {
  return lesson.exercises.findIndex((e) => !completed.includes(e.id));
}

export function exerciseUrl({ lesson, exercise }: Item) {
  return `/lesson/${lesson.slug}?exercise=${encodeURIComponent(exercise.id)}`;
}

export function shuffled<T>(items: T[], random = Math.random) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// A seeded shuffle keeps the same five picks across reloads and devices.
// Mix the introductory lessons with later topics, one task per lesson.
export function dailySet(items: Item[], day: string) {
  let seed = Number(day.replaceAll("-", ""));
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  const choices = shuffled(items.filter(({ exercise }) => !exercise.practice), random);
  const unique = new Map(choices.map((item) => [item.lesson.slug, item]));
  const pool = [...unique.values()];
  return [
    ...pool.filter(({ lesson }) => lesson.order <= 10).slice(0, 2),
    ...pool.filter(({ lesson }) => lesson.order > 10).slice(0, 3),
  ];
}

export function smartSet(items: Item[], attempts: Attempt[], skills: SkillProgress[]) {
  const last = new Map(attempts.map((a) => [a.exerciseId, a]));
  const proficiency = new Map(skills.map((s) => [s.category, s.proficiency]));
  const priority = ({ lesson, exercise }: Item) => {
    const score = proficiency.get(lesson.category);
    if (score === undefined) return 5;
    const previous = last.get(exercise.id);
    const weakness = 100 - score;
    if (!previous) return weakness + 10;
    if (!previous.success) return weakness + 200;
    const excess = previous.keystrokesUsed / exercise.parKeystrokes - 1;
    return weakness + Math.min(80, Math.max(0, excess) * 60);
  };
  // Prefer older attempts for ties. With no history, retain the guided lesson order.
  const lastTime = (item: Item) => last.get(item.exercise.id)?.at ?? "";
  return items.slice().sort((a, b) =>
    priority(b) - priority(a) || lastTime(a).localeCompare(lastTime(b))
  ).slice(0, 5);
}

export function bestKeys(attempts: Attempt[], id: string) {
  let best: number | undefined;
  for (const a of attempts) {
    if (a.exerciseId === id && a.success && (best === undefined || a.keystrokesUsed < best)) {
      best = a.keystrokesUsed;
    }
  }
  return best;
}

export function speedRecord(attempts: Attempt[]) {
  const runs = new Map<string, number>();
  for (const { source, runId, success } of attempts) {
    if (source === "speed" && runId && success) {
      runs.set(runId, (runs.get(runId) ?? 0) + 1);
    }
  }
  return Math.max(0, ...runs.values());
}
