import assert from "node:assert/strict";
import { test } from "node:test";
import { colorsOf, groupMarks, keysOf } from "./people.ts";

test("marks that would cover each other become one, and the rest stay apart", () => {
  const at = (...times: (number | null)[]) => groupMarks(times.map((time) => ({ time })), 1).map((g) => g.length);
  assert.deepEqual(at(0, 0.5, 0.9, 1, 5), [3, 1, 1]);
  assert.deepEqual(at(null, 2), [1]);
  assert.deepEqual(at(), []);
});

test("the first six people have six colors, and a new one changes nobody's", () => {
  const people = ["a", "b", "c", "d", "e", "f"].map((name, createdAt) => ({ name, createdAt }));
  const before = colorsOf(people);
  assert.equal(new Set(before.values()).size, 6);
  const after = colorsOf([{ name: "g", createdAt: 9 }, ...people]);
  for (const [name, hue] of before) assert.equal(after.get(name), hue);
});

test("the key of a comment stays when the server has saved it, and two alike have two keys", () => {
  const one = { name: "Ann", time: 3, text: "👍", createdAt: 1 };
  assert.deepEqual(keysOf([one]), keysOf([{ ...one, createdAt: 2, id: "x" } as typeof one]));
  assert.equal(new Set(keysOf([one, one])).size, 2);
});
