import assert from "node:assert/strict";
import { test } from "node:test";
import { pairSteps, toShared, toVideo } from "./sync.ts";

const take = (duration: number, ...times: number[]) => ({
  duration,
  steps: times.map((t, i) => ({ id: `${i}`, label: `S${i + 1}`, t })),
});
const shape = (...args: Parameters<typeof pairSteps>) =>
  pairSteps(...args).map((s) => [
    s.label, s.start, s.length, s.before.start, s.before.end, s.after.start, s.after.end,
  ]);

test("each segment lasts as long as its slower side", () => {
  assert.deepEqual(shape(take(10, 1, 4), take(9, 2, 3)), [
    ["Start", 0, 2, 0, 1, 0, 2],
    ["S1", 2, 3, 1, 4, 2, 3],
    ["S2", 5, 6, 4, 10, 3, 9],
  ]);
});

test("a step at 0 on both sides leaves no empty first segment", () => {
  assert.deepEqual(shape(take(5, 0, 2), take(4, 0, 3)).map((s) => s[0]), ["S1", "S2"]);
  // With a step at 0 on one side only, that side waits for the other's lead-in.
  assert.deepEqual(shape(take(5, 0), take(4, 1))[0], ["Start", 0, 1, 0, 0, 0, 1]);
});

test("zero-length steps keep their place in the list", () => {
  const segments = pairSteps(take(5, 1, 1), take(5, 2, 2));
  assert.deepEqual(segments.map((s) => s.length), [2, 0, 4]);
  assert.deepEqual(segments.map((s) => s.step), [null, 0, 1]);
});

test("one step and no steps", () => {
  assert.equal(pairSteps(take(5, 1), take(3, 1)).length, 2);
  assert.deepEqual(shape(take(5), take(3)), [["Whole video", 0, 5, 0, 5, 0, 3]]);
});

test("a side with fewer steps waits at its end", () => {
  assert.deepEqual(shape(take(6, 0, 3), take(4, 0)), [
    ["S1", 0, 4, 0, 3, 0, 4],
    ["S2", 4, 3, 3, 6, 4, 4],
  ]);
});

test("steps out of order or past the end never make a negative segment", () => {
  for (const s of pairSteps(take(5, 4, 2, 9), take(5, 1, 2, 3))) {
    assert.ok(s.before.end >= s.before.start && s.before.end <= 5 && s.length >= 0);
  }
});

test("shared time converts to each video's time and back", () => {
  const segment = pairSteps(take(10, 1, 4), take(9, 2, 3))[1]; // shared 2 to 5
  assert.equal(toVideo(segment, "before", 4), 3);
  assert.equal(toShared(segment, "before", 3), 4);
  assert.equal(toVideo(segment, "after", 2.5), 2.5);
  assert.equal(toShared(segment, "after", 2.5), 2.5);
  // After is done with this step at 3, so it holds there while Before goes on.
  assert.equal(toVideo(segment, "after", 4), 3);
  assert.equal(toShared(segment, "after", 3), 3);
  assert.equal(toShared(segment, "after", 8), 3);
});
