import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import type { Lesson } from "../src/lessons/types.ts";

export function readLessons(root: string) {
  const dir = join(root, "src/lessons");
  const lessons = readdirSync(dir)
    .filter((f) => /^\d+-.*\.json$/.test(f))
    .map((f) => JSON.parse(readFileSync(join(dir, f), "utf8")) as Lesson)
    .sort((a, b) => a.order - b.order);
  return { lessons, totalExercises: lessons.reduce((n, l) => n + l.exercises.length, 0) };
}
