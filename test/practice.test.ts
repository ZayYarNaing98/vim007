import assert from "node:assert/strict";
import { test } from "node:test";
import { readLessons } from "../scripts/lesson-data.ts";
import { activity, dailySolves, localDay } from "../src/engine/activity.ts";
import { checkGoal } from "../src/engine/goalChecker.ts";
import { bestKeys, dailySet, exerciseUrl, firstUnfinished, smartSet, speedRecord } from "../src/engine/practice.ts";
import { attemptScore, computeSkillProgress, rankFor } from "../src/engine/scoring.ts";
import { commands } from "../src/lessons/commands.ts";
import { golf, refactor } from "../src/practice/challenges.ts";
import type { Attempt } from "../src/storage/storage.ts";

const { lessons, totalExercises } = readLessons(process.cwd());
const items = lessons.flatMap((lesson) => lesson.exercises.map((exercise) => ({ lesson, exercise })));
const catalog = new Map(items.map((item) => [item.exercise.id, item]));
const today = new Date(2026, 2, 10, 12);
const attempt = (id: string, overrides: Partial<Attempt> = {}): Attempt => ({
  at: today.toISOString(), exerciseId: id, keystrokesUsed: 2, durationMs: 350, success: true, ...overrides,
});

test("blank lines are significant, trailing horizontal whitespace is not", () => {
  const { goal, initialCode, initialCursor } = catalog.get("global-commands-3")!.exercise;
  assert.equal(checkGoal(goal, initialCode, initialCursor, "normal"), false);
  assert.equal(checkGoal(goal, "one \ntwo\t\nthree ", initialCursor, "normal"), true);
  assert.equal(checkGoal(goal, "one\n two\nthree", initialCursor, "normal"), false);
});

test("edit challenges require actual changes and a return to Normal mode", () => {
  const ids = new Set(catalog.keys());
  assert.equal(ids.size, totalExercises);
  for (const e of [...golf, ...refactor]) {
    assert.ok(!ids.has(e.id));
    ids.add(e.id);
    assert.ok(e.parKeystrokes > 0 && e.hints?.length);
    assert.equal(checkGoal(e.goal, e.initialCode, e.initialCursor, "normal"), false);
    assert.equal(checkGoal(e.goal, e.goal.buffer!, e.initialCursor, "insert"), false);
    assert.equal(checkGoal(e.goal, e.goal.buffer!, e.initialCursor, "normal"), true);
  }
});

test("all cheat sheet links open a specific example, covering every lesson", () => {
  const covered = new Set();
  for (const [keys, , id] of commands) {
    const item = catalog.get(id);
    assert.ok(item, keys);
    covered.add(item.lesson.slug);
    assert.equal(exerciseUrl(item), `/lesson/${item.lesson.slug}?exercise=${id}`);
  }
  assert.equal(covered.size, lessons.length);
});

test("solving only the last exercise does not complete a lesson", () => {
  const lesson = lessons[1];
  const ids = lesson.exercises.map((e) => e.id);
  assert.equal(firstUnfinished(lesson, [ids.at(-1)!]), 0);
  assert.equal(firstUnfinished(lesson, ids.filter((_, i) => i !== 2)), 2);
  assert.equal(firstUnfinished(lesson, ids), -1);
});

test("daily picks are stable, diverse and change on the next local day", () => {
  const picks = dailySet(items, localDay(today));
  assert.deepEqual(dailySet(items, "2026-03-10"), picks);
  assert.equal(picks.length, 5);
  assert.equal(new Set(picks.map((item) => item.lesson.slug)).size, 5);
  assert.notDeepEqual(picks, dailySet(items, "2026-03-11"));
});

test("daily progress counts unique successful daily exercises since local midnight", () => {
  const at = new Date(2026, 2, 9, 23, 59).toISOString();
  const a = attempt("one", { source: "daily", at: new Date(2026, 2, 10, 0, 1).toISOString() });
  const history = [a, a, attempt("two"), attempt("three", { source: "daily", at }),
    attempt("four", { source: "daily", success: false })];
  assert.deepEqual([...dailySolves(history, localDay(today))], ["one"]);
});

test("smart practice starts guided and promotes retries and high key counts", () => {
  assert.deepEqual(smartSet(items, [], []), items.slice(0, 5));
  const history = [attempt("hmotions-2", { keystrokesUsed: 9 }), attempt("hmotions-5", { success: false })];
  const set = smartSet(items, history, computeSkillProgress(history, catalog, today.getTime()));
  assert.deepEqual(set.slice(0, 2).map((i) => i.exercise.id), ["hmotions-5", "hmotions-2"]);
  assert.ok(set.every((item) => item.lesson.category === "motions"));
});

test("smart practice moves on after a perfect set instead of replaying it", () => {
  const basics = lessons[0].exercises.map((e) => attempt(e.id, { keystrokesUsed: e.parKeystrokes }));
  const next = smartSet(items, basics, computeSkillProgress(basics, catalog, today.getTime()));
  assert.ok(next.every((item) => item.lesson !== lessons[0]));
});

test("skill scores decay and exclude non-curriculum challenges", () => {
  const missed = attempt("survival-1", { success: false });
  const history = [missed, attempt("survival-1"), attempt(golf[0].id)];
  assert.equal(attemptScore(missed, 2), 0);
  assert.equal(attemptScore(attempt("survival-1", { keystrokesUsed: 50 }), 2), 30);
  const skills = computeSkillProgress(history, catalog, today.getTime() + 2 * 86400000);
  assert.deepEqual(skills.map((s) => [s.category, s.proficiency]), [["basics", 46]]);
  assert.deepEqual([2, 3, 5, 6].map((n) => rankFor(2, n)), ["S", "A", "B", "C"]);
});

test("streaks span calendar changes, count typing, and ignore failed resets", () => {
  const solved = [7, 8, 8].map((day) => attempt("one", { at: new Date(2026, 2, day, 23).toISOString() }));
  const typing = [{ drill: "row", at: new Date(2026, 2, 9, 1).toISOString(), wpm: 30, accuracy: 95, durationMs: 500 }];
  const result = activity([...solved, attempt("a", { success: false })], typing, today);
  assert.equal(result.current, 3);
  assert.equal(result.longest, 3);
  assert.deepEqual(result.cells.slice(-4).map((c) => c.count), [1, 2, 1, 0]);
  assert.equal(activity(solved, typing, new Date(2026, 2, 11)).current, 0);
  assert.equal(activity([], [], today).current, 0);
});

test("personal records ignore misses and separate timed runs", () => {
  const record = (runId: string) => attempt("one", { source: "speed", runId });
  const history = [record("A"), record("A"), record("B"), attempt("two"),
    attempt("one", { success: false, keystrokesUsed: 1, runId: "A", source: "speed" })];
  assert.equal(speedRecord(history), 2);
  assert.equal(bestKeys(history, "one"), 2);
  assert.equal(bestKeys(history, "unplayed"), undefined);
});
