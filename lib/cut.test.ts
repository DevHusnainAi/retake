import assert from "node:assert/strict";
import { test } from "node:test";
import { moveEnd, realCut, stepsIn } from "./cut.ts";

const whole = { from: 0, to: 10 };
const at = (...times: (number | null)[]) => times.map((t, i) => ({ id: String(i), label: "", t }));

test("an end stops at the edge of the video, and a second before the other end", () => {
  assert.deepEqual(moveEnd(whole, "from", 3, [], 10), { from: 3, to: 10 });
  assert.deepEqual(moveEnd(whole, "from", -4, [], 10), whole);
  assert.deepEqual(moveEnd(whole, "from", 9.8, [], 10), { from: 9, to: 10 });
  assert.deepEqual(moveEnd({ from: 4, to: 10 }, "to", 1, [], 10), { from: 4, to: 5 });
  assert.deepEqual(moveEnd(whole, "to", 99, [], 10), whole);
});

test("no step is cut off, and one that is not marked yet does not count", () => {
  assert.equal(moveEnd(whole, "from", 5, at(2, 6, null), 10).from, 2);
  assert.equal(moveEnd(whole, "to", 5, at(2, 6, null), 10).to, 6);
});

test("the steps move with the start, and a whole video is not a cut", () => {
  assert.deepEqual(stepsIn(at(2, 6, null), { from: 1.5, to: 8 }).map(({ t }) => t), [0.5, 4.5, null]);
  assert.equal(realCut(whole, 10), undefined);
  assert.deepEqual(realCut({ from: 0, to: 9 }, 10), { from: 0, to: 9 });
});
