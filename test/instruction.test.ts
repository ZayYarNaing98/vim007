import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { splitCode } from "../src/engine/instruction.ts";

test("reads single and double backticks as code", () => {
  assert.deepEqual(splitCode("Press `i` now"), ["Press ", "i", " now"]);
  assert.deepEqual(splitCode("`i'` and `` i` `` work"), ["", "i'", " and ", "i`", " work"]);
  assert.deepEqual(splitCode("`` ` `` then `` d`a ``."), ["", "`", " then ", "d`a", "."]);
});

test("no lesson text turns a whole sentence into code", () => {
  const dir = new URL("../src/lessons/", import.meta.url);
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".json"))) {
    const lesson = JSON.parse(readFileSync(new URL(file, dir), "utf8"));
    const texts: string[] = [
      lesson.intro,
      ...lesson.exercises.flatMap((e: { instruction: string; hints?: string[] }) => [e.instruction, ...(e.hints ?? [])]),
    ];
    for (const text of texts) {
      splitCode(text).forEach((part, i) => {
        if (i % 2 === 1) assert.ok(part.length <= 45, `${file}: ${part}`);
        else assert.ok(!part.includes("`"), `${file}: stray backtick in "${part}"`);
      });
    }
  }
});
