import assert from "node:assert/strict";
import { test } from "node:test";
import { dayAt, SET_SKY, setSky, skyAt } from "./sky.ts";

test("each hour has its sky and its greeting", () => {
  const at = (hour: number) => [skyAt(hour * 60), dayAt(hour * 60)];
  assert.deepEqual(at(0), ["night", "night"]);
  assert.deepEqual([21 * 60 + 59, 22 * 60, 4 * 60 + 59, 5 * 60].map(dayAt), ["evening", "night", "night", "morning"]);
  assert.deepEqual(at(5), ["dawn", "morning"]);
  assert.deepEqual(at(9), ["noon", "morning"]);
  assert.deepEqual(at(12), ["noon", "afternoon"]);
  assert.deepEqual(at(17), ["dusk", "afternoon"]);
  assert.deepEqual(at(18), ["dusk", "evening"]);
  assert.deepEqual(at(20.5), ["night", "evening"]);
});

test("the script in the page does the same as the clock of an open page", () => {
  const page = (run: () => void) => {
    const dataset: Record<string, string> = {};
    Object.assign(globalThis, { document: { documentElement: { dataset } } });
    run();
    return dataset;
  };
  const written = page(() => new Function(SET_SKY)());
  assert.deepEqual(Object.keys(written), ["sky", "day"]);
  assert.deepEqual(written, page(setSky));
});
