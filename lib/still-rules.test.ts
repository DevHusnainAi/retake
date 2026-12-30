import assert from "node:assert/strict";
import { test } from "node:test";
import { stillTime } from "./still-rules.ts";

const steps = (...times: number[]) => times.map((t, i) => ({ id: `${i}`, label: "", t }));

test("the still is taken inside the last step, near its end", () => {
  assert.equal(stillTime(steps(1, 5), 10), 9);
  assert.equal(stillTime([], 10), 8);
});

test("a last step at or past the end still gives a time inside the video", () => {
  assert.equal(stillTime(steps(10), 10), 10);
  assert.equal(stillTime(steps(11), 10), 10);
});
