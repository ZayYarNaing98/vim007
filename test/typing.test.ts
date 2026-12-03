import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { hardestKeys, isFinished, pause, startSession, typeChar, typingStats } from "../src/engine/typing.ts";

const drills: { slug: string; items: string[]; count: number }[] = JSON.parse(
  readFileSync(new URL("../src/typing/drills.json", import.meta.url), "utf8")
);

test("measures speed in five-character words, from the first key to the last", () => {
  let s = startSession("hello world");
  [..."hello world"].forEach((c, i) => (s = typeChar(s, c, 5000 + i * 600)));
  assert.ok(isFinished(s));
  // 11 characters in 6 seconds, and the clock has stopped.
  assert.deepEqual(typingStats(s, 99_999), { elapsedMs: 6000, wpm: 22, accuracy: 100 });
});

test("a wrong key counts and the cursor waits for the right one", () => {
  let s = startSession("ab");
  s = typeChar(s, "x", 0);
  s = typeChar(s, "y", 10);
  assert.equal(s.pos, 0);
  assert.equal(s.wrong, true);
  s = typeChar(s, "a", 20);
  s = typeChar(s, "b", 30);
  assert.equal(typingStats(s, 30).accuracy, 50);
  assert.deepEqual(s.missedAt, [0]);
  assert.deepEqual(hardestKeys(s), ["a"]);
});

test("pauses do not count as typing time", () => {
  let s = typeChar(startSession("abc"), "a", 0);
  s = pause(s, 1000);
  s = typeChar(s, "b", 60_000);
  s = typeChar(s, "c", 61_000);
  assert.equal(typingStats(s, 61_000).elapsedMs, 2000);
});

test("Enter skips the indentation of the next line", () => {
  let s = startSession("{\n    a");
  for (const c of "{\na") s = typeChar(s, c, 1);
  assert.ok(isFinished(s));
  assert.equal(s.correct, 3);
});

test("drills can be typed on a US keyboard and have enough items", () => {
  assert.equal(new Set(drills.map((d) => d.slug)).size, drills.length);
  for (const d of drills) {
    assert.ok(d.items.length > d.count, d.slug);
    assert.equal(new Set(d.items).size, d.items.length, `${d.slug} repeats an item`);
    for (const item of d.items) assert.match(item, /^[!-~](?:[ -~\n]*[!-~])?$/, `${d.slug}: ${item}`);
  }
  const home = drills.find((d) => d.slug === "home-row")!;
  for (const word of home.items) assert.match(word, /^[asdfghjkl]+$/);
});
