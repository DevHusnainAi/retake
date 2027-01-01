import assert from "node:assert/strict";
import { test } from "node:test";
import { LIMIT, noRoom, storageText, usedText } from "./storage-rules.ts";

const MB = 1024 * 1024;

test("a recording fits up to the limit and not a byte more", () => {
  assert.equal(noRoom(LIMIT - 5, 5, true), null);
  assert.match(noRoom(LIMIT - 5, 6, true)!, /^You have no room left: 250 of 250 MB used, and this recording needs 1 MB\. Delete/);
  assert.match(noRoom(LIMIT, 12 * MB, false)!, /^Whoever made this video has no room left.*needs 12 MB\. Ask them/);
});

test("the lines in the settings", () => {
  assert.deepEqual(storageText({ used: 38 * MB, videos: 1 }), ["38 MB of 250 MB", "About 5 more videos like yours."]);
  assert.deepEqual(storageText({ used: 130 * MB, videos: 1 }), ["130 MB of 250 MB", "Almost full."]);
  assert.equal(storageText({ used: 125 * MB, videos: 1 })[1], "About 1 more video like yours.");
  assert.equal(storageText({ used: 0, videos: 0 })[1], "");
  assert.equal(storageText({ used: LIMIT, videos: 9 })[1], "No room for another video.");
});

test("the words when a recording does not fit", () => {
  assert.equal(usedText(0), "0 of 250 MB used");
  assert.equal(usedText(119.2 * MB), "120 of 250 MB used");
});
