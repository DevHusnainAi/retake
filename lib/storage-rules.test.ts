import assert from "node:assert/strict";
import { test } from "node:test";
import { LIMIT, noRoom, usedText } from "./storage-rules.ts";

const MB = 1024 * 1024;

test("a recording fits up to the limit and not a byte more", () => {
  assert.equal(noRoom(LIMIT - 5, 5, true), null);
  assert.match(noRoom(LIMIT - 5, 6, true)!, /^You have no room left: 250 of 250 MB used, and this recording needs 1 MB\. Delete/);
  assert.match(noRoom(LIMIT, 12 * MB, false)!, /^Whoever made this video has no room left.*needs 12 MB\. Ask them/);
});

test("the line in the settings", () => {
  assert.equal(usedText(0), "0 of 250 MB used");
  assert.equal(usedText(119.2 * MB), "120 of 250 MB used");
});
